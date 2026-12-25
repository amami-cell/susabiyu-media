"use client";
import { useMemo, useState } from "react";
import { GENDER_STORES, genderAgg, manPct, womanPct, coverage, total, usable, MONTHS_1_11, ALL_HOURS, type GAgg } from "@/lib/gender";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const BANDS = [
  { key: "lunch", lab: "ランチ (11-16時)", hours: new Set([11, 12, 13, 14, 15, 16]) },
  { key: "dinner", lab: "ディナー (17-22時)", hours: new Set([17, 18, 19, 20, 21, 22]) },
  { key: "late", lab: "深夜 (23-10時)", hours: new Set([23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) },
] as const;

function Split({ a }: { a: GAgg }) {
  const t = total(a); const mp = manPct(a), wp = womanPct(a);
  return (
    <span className="gd-split" role="img" aria-label={`男性${mp.toFixed(0)}% 女性${wp.toFixed(0)}%`}>
      {t > 0 ? <>
        <i className="gd-man" style={{ width: `${mp}%` }}>{mp >= 12 ? `男 ${mp.toFixed(0)}%` : ""}</i>
        <i className="gd-woman" style={{ width: `${wp}%` }}>{wp >= 12 ? `女 ${wp.toFixed(0)}%` : ""}</i>
      </> : <i className="gd-na" style={{ width: "100%" }}>データなし</i>}
    </span>
  );
}

export default function Gender() {
  const stores = GENDER_STORES;
  const [cd, setCd] = useState(stores[0]?.cd ?? "");
  const storeName = stores.find((s) => s.cd === cd)?.name ?? cd;

  const cur = useMemo(() => genderAgg(cd, "2026", MONTHS_1_11, ALL_HOURS), [cd]);
  const prev = useMemo(() => genderAgg(cd, "2025", MONTHS_1_11, ALL_HOURS), [cd]);
  const bands = useMemo(() => BANDS.map((b) => ({ ...b, cur: genderAgg(cd, "2026", MONTHS_1_11, b.hours), prev: genderAgg(cd, "2025", MONTHS_1_11, b.hours) })), [cd]);
  const prevUsable = usable(prev);
  const manShift = prevUsable ? manPct(cur) - manPct(prev) : null;

  const exportCsv = () => {
    const head = ["区分", "男性%", "女性%", "客数(客層入力)", `前年 男性%(${ABC_PREV_YEAR})`];
    const rows: (string | number)[][] = [["全体", manPct(cur).toFixed(1), womanPct(cur).toFixed(1), total(cur), prevUsable ? manPct(prev).toFixed(1) : ""]];
    for (const b of bands) rows.push([b.lab, manPct(b.cur).toFixed(1), womanPct(b.cur).toFixed(1), total(b.cur), usable(b.prev) ? manPct(b.prev).toFixed(1) : ""]);
    downloadCsv(`客層分析_${nm(storeName)}_${todayTag()}`, [head, ...rows]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客層分析（男女×時間帯）</h2>
        <span className="sp">FW実測（客層入力）。<b>男女比</b>を時間帯別に把握し、ターゲットに合わせた販促・メニュー・内装の判断に。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {stores.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
          <span className="muted" style={{ fontSize: 12 }}>客層入力のある{stores.length}店・2026年1〜11月（カバー率 {(coverage(cur) * 100).toFixed(0)}%）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>

        <div className="gd-overall">
          <div className="gd-ov-h">全体の男女比 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{storeName.replace(/[\s　]/g, " ")}・客層入力 {total(cur).toLocaleString()}人</span></div>
          <Split a={cur} />
          <div className="gd-ov-sub">
            男性 <b>{manPct(cur).toFixed(1)}%</b> / 女性 <b>{womanPct(cur).toFixed(1)}%</b>
            {manShift != null && <span style={{ marginLeft: 10 }}>前年比 男性<b className={manShift >= 0.5 ? "fc-up" : manShift <= -0.5 ? "fc-down" : ""}>{manShift >= 0 ? "+" : ""}{manShift.toFixed(1)}pt</b></span>}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>時間帯別の男女比</h3>
        <div className="gd-bands">
          {bands.map((b) => (
            <div key={b.key} className="gd-band">
              <div className="gd-band-h">{b.lab}<span className="muted">{total(b.cur) > 0 ? ` ${total(b.cur).toLocaleString()}人` : " データ少"}</span></div>
              <Split a={b.cur} />
              {usable(b.prev) && <div className="gd-band-yoy">前年 男性{manPct(b.prev).toFixed(0)}%→<b className={manPct(b.cur) - manPct(b.prev) >= 0.5 ? "fc-up" : manPct(b.cur) - manPct(b.prev) <= -0.5 ? "fc-down" : ""}>{manPct(b.cur).toFixed(0)}%</b></div>}
            </div>
          ))}
        </div>
        <div className="abc-note">※ FWの客層入力（男/女）実測。男女比＝男÷(男+女)。カバー率＝客層入力÷客数（入力漏れがあると下がる）。時間帯：ランチ11-16／ディナー17-22／深夜23-10時。前年比はカバー率が十分な場合のみ表示。客層入力のない店・時間帯は非表示。</div>
      </div>
    </div>
  );
}

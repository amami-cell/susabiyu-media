"use client";
import { useMemo, useState } from "react";
import { buildGrossRank } from "@/lib/grossRank";
import { storeYoy } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const yen = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e8) return `¥${(v / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `¥${Math.round(v / 1e4).toLocaleString()}万`;
  return `¥${Math.round(v).toLocaleString()}`;
};
const pct = (v: number, d = 1) => (v * 100).toFixed(d) + "%";

export default function GrossRank() {
  const [iniOnly, setIniOnly] = useState(true);
  const { rows, total, maxGp, top5, top10, pareto80 } = useMemo(() => buildGrossRank(iniOnly), [iniOnly]);
  const yoy = useMemo(() => Object.fromEntries(rows.map((r) => [r.cd, storeYoy(r.name)])), [rows]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["順位", "店舗", "粗利額", "全社シェア%", "累計シェア%", "粗利率%", "税抜売上", `前年同期粗利(${ABC_PREV_YEAR})`, "粗利前年比%"];
    const body = rows.map((r) => {
      const y = yoy[r.cd];
      return [r.rank, nm(r.name), Math.round(r.gp), (r.share * 100).toFixed(2), (r.cumShare * 100).toFixed(1), (100 - r.costRate).toFixed(1), Math.round(r.sales),
        y?.prevGp != null ? Math.round(y.prevGp) : "", y?.gpYoY != null ? y.gpYoY.toFixed(0) : ""];
    });
    downloadCsv(`粗利貢献額ランキング_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>粗利貢献額ランキング</h2>
        <span className="sp">FW実測。各店の<b>粗利額（絶対額）</b>で全社利益への貢献を可視化。累計シェアで集中度（パレート）を把握。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {rows.length}店（売上3千万以上の稼働店）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">対象計 粗利額</span><span className="hd-t-big">{yen(total)}</span><span className="hd-t-sub">税抜・年初来</span></div>
          <div className="hd-tile"><span className="hd-t-lab">上位5店シェア</span><span className="hd-t-big">{pct(top5, 0)}</span><span className="hd-t-sub">上位10店 {pct(top10, 0)}</span></div>
          <div className="hd-tile"><span className="hd-t-lab">粗利80%到達</span><span className="hd-t-big">{pareto80}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">上位{pareto80}店で全社粗利の8割</span></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>粗利額ランキング <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>貢献額の大きい順・累計シェア付き</span></h3>
        <div className="gr-list">
          {rows.map((r) => (
            <div key={r.cd} className="gr-item">
              <span className="gr-rank">{r.rank}</span>
              <button className="gr-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>{nm(r.name)}</button>
              <div className="gr-bar" role="img" aria-label={`粗利額 ${yen(r.gp)}・全社シェア ${pct(r.share)}`}>
                <span className="gr-bar-fill" style={{ width: `${Math.max(1, (r.gp / maxGp) * 100)}%` }} />
              </div>
              <span className="gr-gp">{yen(r.gp)}</span>
              <span className="gr-share">{pct(r.share)}</span>
              <span className="gr-cum" title="累計シェア">累計{pct(r.cumShare, 0)}</span>
              <span className="gr-cr">粗利率{(100 - r.costRate).toFixed(0)}%</span>
              {yoy[r.cd]?.gpYoY != null
                ? <span className={`gr-yoy ${yoyCls(yoy[r.cd]!.gpYoY!)}`} title={`粗利 前年同期比（${ABC_PREV_YEAR}年比）${yoy[r.cd]!.partial ? `／前年は${yoy[r.cd]!.months}ヶ月のみ・共通月で比較` : "・1〜11月"}`}>前年{yoy[r.cd]!.gpYoY!.toFixed(0)}%{yoy[r.cd]!.partial ? "*" : ""}</span>
                : <span className="gr-yoy muted" title="前年データなし">前年—</span>}
            </div>
          ))}
        </div>
        <div className="abc-note">※ 粗利額＝税抜売上×粗利率(1−原価率)。全社シェア＝対象計に占める割合。累計シェア＝上位からの累積。<b>前年○%</b>＝粗利の前年同期比（{ABC_PREV_YEAR}年比・部門別ABC／丼込み、イニシエート店のみ）。<b>*</b>＝前年が期中開業等で月数が揃わないため共通月のみで比較。少数の主力店に粗利が集中する構造（パレート）を確認できます。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

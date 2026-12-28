"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildNetReserve, type NrRow } from "@/lib/netReserve";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

const LV: Record<NrRow["level"], { t: string; c: string }> = {
  high: { t: "活用", c: "roi-pill-good" }, mid: { t: "中", c: "roi-pill-warn" }, low: { t: "低", c: "roi-pill-stop" }, none: { t: "未活用", c: "roi-pill-stop" },
};

export default function NetReserve() {
  const r = useMemo(() => buildNetReserve(), []);
  const [iniOnly, setIniOnly] = useState(true);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };
  const rows = iniOnly ? r.rows.filter((x) => x.ini) : r.rows;
  const { q, setQ, sort, toggle, view } = useTableSort(rows, {
    name: (x) => x.name, kakeN: (x) => x.kakeN, kakeS: (x) => x.kakeS, allS: (x) => x.allS,
    netShare: (x) => x.netShare ?? -1, perGroup: (x) => x.perGroup ?? -1,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "ネット予約組数", "客数", "会計額", "会計全体", "構成比%", "1組あたり", "活用度"];
    const body = rows.map((x) => [x.name, x.kakeN, x.kakeK, Math.round(x.kakeS), Math.round(x.allS), x.netShare != null ? x.netShare.toFixed(2) : "", x.perGroup != null ? Math.round(x.perGroup) : "", LV[x.level].t]);
    downloadCsv(`ネット予約活用度_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>ネット予約・モバイル活用度</h2>
        <span className="sp">FWレシートの<b>ネット予約/決済（HPG等）</b>の組数・金額を全社集計。会計全体に対する<b>構成比</b>でランキングし、未活用・低活用店＝ネット集客の強化余地を提示。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Ticket" size={15} />ネット予約サマリー</span>
          <label className="roi-toggle" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシのみ
          </label>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.kakeN)}</div><div className="roi-sum-k">ネット予約 組数 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.kakeS)}</div><div className="roi-sum-k">ネット予約 会計額 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.medianShare.toFixed(2)}%</div><div className="roi-sum-k">構成比 中央値</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.totals.noneCount}</div><div className="roi-sum-k">未活用店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ ネット予約/決済＝FWレシートの「掛け（ネット予約・事前決済）」区分の組数・会計額（HPG等の予約経由を含む）。構成比＝ネット予約会計÷会計全体。活用度＝構成比5%以上=活用／2%以上=中／未満=低／組数0=未活用。ネット予約は無断キャンセル減・客単価安定の面でも有効。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📱</span>ネット予約 活用度ランキング（構成比 高い順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="ネット予約活用度（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="予約組数" k="kakeN" sort={sort} toggle={toggle} />
                <ThSort label="会計額" k="kakeS" sort={sort} toggle={toggle} />
                <ThSort label="会計全体" k="allS" sort={sort} toggle={toggle} />
                <ThSort label="構成比" k="netShare" sort={sort} toggle={toggle} />
                <ThSort label="1組あたり" k="perGroup" sort={sort} toggle={toggle} />
                <th>活用度</th>
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button>{!x.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}</td>
                  <td className="num muted">{num(x.kakeN)}</td>
                  <td className="num">{man(x.kakeS)}</td>
                  <td className="num muted">{man(x.allS)}</td>
                  <td className="num roi-final">{x.netShare != null ? x.netShare.toFixed(2) + "%" : "—"}</td>
                  <td className="num muted">{x.perGroup != null ? yen(x.perGroup) : "—"}</td>
                  <td><span className={"roi-pill " + LV[x.level].c}>{LV[x.level].t}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 「未活用」「低」の店＝HPG等のネット予約枠・Web導線の整備余地。1組あたり会計が高い店はネット予約が宴会・コース送客に効いている可能性。店名クリックで店舗カルテへ。</div>
      </div>
    </div>
  );
}

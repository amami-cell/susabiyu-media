"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildSeasonCurve, SC_MONTHS, type MonthPt } from "@/lib/seasonCurve";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const mLabel = (m: number) => m + "月";

// 指数→背景色（高=緑、低=赤）。gap（弱月＆限定なし）は枠線で強調。
function cellStyle(p: MonthPt): React.CSSProperties {
  if (p.idx == null) return { background: "var(--surface2)", color: "var(--faint)" };
  const idx = p.idx;
  let bg = "var(--surface2)", color = "var(--fg)";
  if (idx >= 110) { bg = "var(--ok-bg)"; color = "var(--ok)"; }
  else if (idx < 85) { bg = "var(--crit-bg)"; color = "var(--crit)"; }
  else if (idx < 95) { bg = "var(--warn-bg)"; color = "var(--warn)"; }
  const st: React.CSSProperties = { background: bg, color, fontWeight: idx >= 110 || idx < 90 ? 800 : 500 };
  if (p.gap) { st.outline = "2px solid var(--crit)"; st.outlineOffset = "-2px"; }
  return st;
}

export default function SeasonCurve() {
  const r = useMemo(() => buildSeasonCurve(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "limitedmenu"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", ...SC_MONTHS.map(mLabel), "ピーク月", "谷月", "弱月", "限定ギャップ月"];
    const body = r.rows.map((x) => [x.name, ...x.months.map((m) => (m.idx != null ? Math.round(m.idx) : "")), x.peakMonth ? mLabel(x.peakMonth) : "", x.troughMonth ? mLabel(x.troughMonth) : "", x.weakMonths.map(mLabel).join("・"), x.gapMonths.map(mLabel).join("・")]);
    downloadCsv(`季節需要カーブ_${todayTag()}`, [head, ...body]);
  };

  const compMax = Math.max(1, ...r.company.map((c) => c.uriage));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>季節需要カーブ（弱月検出）</h2>
        <span className="sp">ABC実績の月別売上を店別に<b>指数化</b>（店平均=100）し、構造的に弱い月を検出。<b>限定/フェアの出現月</b>と突き合わせ、弱月に販促投入が無い<b>空白月</b>を抽出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Activity" size={15} />全社 季節カーブ（{SC_MONTHS[0]}〜{SC_MONTHS[SC_MONTHS.length - 1]}月）</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 120, padding: "6px 2px" }}>
          {r.company.map((c) => (
            <div key={c.month} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ fontSize: 10, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>{c.idx != null ? Math.round(c.idx) : "—"}</div>
              <div style={{ width: "100%", maxWidth: 46, height: `${(c.uriage / compMax) * 78}px`, background: c.idx != null && c.idx < 95 ? "var(--warn)" : "var(--blue)", borderRadius: "4px 4px 0 0" }} />
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>{c.month}</div>
            </div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 6, borderTop: "none", paddingTop: 0 }}>
          ※ 全社合算の月別売上。指数＝各月売上÷月平均×100。<span style={{ color: "var(--warn)" }}>橙</span>＝全社でも弱い月（95未満）。店別の弱月・空白月は下表。限定投入のギャップがある店 <b>{r.totalGapStores}</b>店。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🗓️</span>店別 季節パターン・弱月／限定ギャップ</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店別 季節パターン（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                {SC_MONTHS.map((m) => <th key={m} style={{ minWidth: 34 }}>{m}</th>)}
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>限定ギャップ月</th>
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd ?? x.name}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  {x.months.map((m) => (
                    <td key={m.month} className="num" style={{ ...cellStyle(m), fontSize: 11, padding: "6px 4px" }} title={`${m.month}月 指数${m.idx != null ? Math.round(m.idx) : "—"}${m.gap ? "・限定なし" : m.hasLimited ? "・限定あり" : ""}`}>
                      {m.idx != null ? Math.round(m.idx) : "—"}
                    </td>
                  ))}
                  <td style={{ textAlign: "left" }}>
                    {x.gapMonths.length === 0 ? <span className="muted" style={{ fontSize: 11 }}>—</span>
                      : <span style={{ color: "var(--crit)", fontWeight: 700, fontSize: 11.5 }}>{x.gapMonths.map(mLabel).join("・")}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 数値＝月別売上指数（店平均=100）。<span style={{ color: "var(--ok)" }}>緑</span>=110以上／<span style={{ color: "var(--warn)" }}>橙</span>=95未満／<span style={{ color: "var(--crit)" }}>赤</span>=85未満。<b style={{ outline: "2px solid var(--crit)", outlineOffset: -2, padding: "0 3px" }}>赤枠</b>＝弱月（90未満）かつ限定/フェアの投入なし＝販促の空白。店名クリックで期間限定・フェアの全社効果へ。</div>
      </div>
    </div>
  );
}

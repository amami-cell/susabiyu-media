"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildWeekdayUplift, WU_DOW } from "@/lib/weekdayUplift";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function WeekdayUplift() {
  const r = useMemo(() => buildWeekdayUplift(true), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "heatmap"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name,
    upKyaku: (x) => x.upKyaku,
    upSales: (x) => x.upSales,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", ...WU_DOW.map((d) => d + "(客数)"), "最弱曜日", "最弱比率", "追加客数", "底上げ売上"];
    const body = r.rows.map((x) => [x.name, ...x.days.map((d) => Math.round(d.kyaku)), x.worst, (x.worstRatio * 100).toFixed(0) + "%", Math.round(x.upKyaku), Math.round(x.upSales)]);
    downloadCsv(`曜日別底上げ機会_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>曜日別 底上げ機会（全社）</h2>
        <span className="sp">各店の曜日別客数を<b>店平均</b>と比較し、弱い曜日（平均比85%未満）を店平均並みに引き上げた場合の<b>客数・売上の底上げ余地</b>を金額化。平日クーポン・予約導線の優先先を提示。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="CalendarClock" size={15} />底上げ余地サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.upSales)}</div><div className="roi-sum-k">底上げ売上 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">+{num(r.totals.upKyaku)}</div><div className="roi-sum-k">追加客数 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.totals.stores}</div><div className="roi-sum-k">弱曜日のある店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 弱い曜日＝その曜日の客数が店平均の85%未満。底上げ余地＝（店平均−弱曜日客数）×客単価（弱い曜日を平均並みに回復した場合）。期間の曜日別客数合計ベース。土日が弱い店は週末集客、平日が弱い店は平日クーポン・宴会/予約導線が打ち所です。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📅</span>店別 曜日プロファイルと底上げ余地（大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="曜日別 底上げ機会（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                {WU_DOW.map((d) => <th key={d} style={{ minWidth: 40 }}>{d}</th>)}
                <th>最弱<small>曜日</small></th>
                <ThSort label="追加客数" k="upKyaku" sort={sort} toggle={toggle} />
                <ThSort label="底上げ売上" k="upSales" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  {x.days.map((d) => (
                    <td key={d.d} className="num" style={{ fontSize: 11, padding: "6px 4px", color: d.weak ? "var(--crit)" : d.ratio >= 1.1 ? "var(--ok)" : "var(--fg)", fontWeight: d.weak || d.ratio >= 1.1 ? 700 : 400, background: d.weak ? "var(--crit-bg)" : undefined }} title={`${d.d}曜 平均比${(d.ratio * 100).toFixed(0)}%`}>
                      {(d.ratio * 100).toFixed(0)}
                    </td>
                  ))}
                  <td className="num" style={{ color: "var(--crit)", fontWeight: 700 }}>{x.worst}<span className="muted" style={{ fontSize: 10 }}> {(x.worstRatio * 100).toFixed(0)}%</span></td>
                  <td className="num">+{num(x.upKyaku)}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>+{man(x.upSales)}</td>
                </tr>
              ))}
              {r.rows.length === 0 && <tr><td colSpan={11} className="muted" style={{ padding: 16, textAlign: "center" }}>弱い曜日のある店舗がありません。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 曜日セルの数値＝その曜日の客数の店平均比（%）。<span style={{ color: "var(--crit)" }}>赤</span>=85%未満（弱い曜日）／<span style={{ color: "var(--ok)" }}>緑</span>=110%以上（強い曜日）。店名クリックで稼働ヒートマップへ。曜日の客数回復はシフト最適化の示唆と合わせて検討を。</div>
      </div>
    </div>
  );
}

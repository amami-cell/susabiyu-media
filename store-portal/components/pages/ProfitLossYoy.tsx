"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildProfitLossYoy } from "@/lib/profitLossYoy";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => (n < 0 ? "▲" : "") + Math.round(Math.abs(n) / 1e4).toLocaleString() + "万";
const yoyCol = (v: number | null) => (v == null ? "var(--muted)" : v >= 100 ? "var(--ok)" : "var(--crit)");
const ptCol = (v: number, goodUp: boolean) => (v === 0 ? "var(--fg)" : (v > 0) === goodUp ? "var(--ok)" : "var(--crit)");
const ptStr = (v: number) => (v > 0 ? "+" : "") + v + "pt";

export default function ProfitLossYoy() {
  const r = useMemo(() => buildProfitLossYoy(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name,
    salesYoy: (s) => s.salesYoy ?? 0,
    flRate26: (s) => s.flRate26,
    flPt: (s) => s.flPt,
    opRate26: (s) => s.opRate26,
    opPt: (s) => s.opPt,
    opProfit26: (s) => s.opProfit26,
    opYoy: (s) => s.opYoy ?? 0,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "売上26", "売上前年比%", "FL率26%", "FL前年差pt", "利益率26%", "利益率前年差pt", "店舗利益26", "利益前年比%"];
    const body = r.stores.map((s) => [s.name, s.sales26, s.salesYoy ?? "", s.flRate26, s.flPt, s.opRate26, s.opPt, s.opProfit26, s.opYoy ?? ""]);
    downloadCsv(`前年比PL_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>前年比P&L（店舗利益の前年比）</h2>
        <span className="sp">
          店舗別損益を<b>2026年 vs 2025年（1〜11月・税抜）</b>で比較。原価率の前年比だけでなく、<b>FL比率・店舗利益・利益率</b>がどう変化したかを店舗別に。
          利益を伸ばした店／落とした店が分かります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 店舗利益 前年比（{t.stores}店・1〜11月）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: yoyCol(t.opYoy), lineHeight: 1.1 }}>{t.opYoy}%</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>2026 {oku(t.op26)} ← 2025 {oku(t.op25)}</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: yoyCol(t.salesYoy) }}>{t.salesYoy}%</div><div className="roi-sum-k">売上前年比</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: yoyCol(t.opYoy) }}>{t.opYoy}%</div><div className="roi-sum-k">店舗利益前年比</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: ptCol(t.flPt, false) }}>{ptStr(t.flPt)}</div><div className="roi-sum-k">FL比率 前年差<br /><span className="muted">{t.flRate25}→{t.flRate26}%</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v"><span style={{ color: "var(--ok)" }}>{r.improved}</span><span style={{ fontSize: 14, color: "var(--muted)" }}> / {r.worsened}</span></div><div className="roi-sum-k">利益率 改善 / 悪化店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 2026・2025とも原価・人件費が入力されている店のみ対象。利益率前年差（pt）がマイナス＝利益率が落ちた店。FL比率はマイナス（下がった）が良。利益は本部費・償却控除前の店舗段階。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📉</span>店舗別 前年比（利益率 悪化 上位）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別前年比（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="売上前年比" k="salesYoy" sort={sort} toggle={toggle} /><ThSort label="FL率26" k="flRate26" sort={sort} toggle={toggle} /><ThSort label="FL前年差" k="flPt" sort={sort} toggle={toggle} /><ThSort label="利益率26" k="opRate26" sort={sort} toggle={toggle} /><ThSort label="利益率前年差" k="opPt" sort={sort} toggle={toggle} /><ThSort label="店舗利益26" k="opProfit26" sort={sort} toggle={toggle} /><ThSort label="利益前年比" k="opYoy" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num" style={{ color: yoyCol(s.salesYoy) }}>{s.salesYoy ?? "–"}%</td>
                  <td className="num muted">{s.flRate26}%</td>
                  <td className="num" style={{ color: ptCol(s.flPt, false) }}>{ptStr(s.flPt)}</td>
                  <td className="num roi-final">{s.opRate26}%</td>
                  <td className="num" style={{ color: ptCol(s.opPt, true) }}>{ptStr(s.opPt)}</td>
                  <td className="num muted">{man(s.opProfit26)}</td>
                  <td className="num" style={{ color: yoyCol(s.opYoy) }}>{s.opYoy ?? "–"}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 利益率前年差がマイナス（赤）＝前年より利益率が落ちた店。売上前年比・FL前年差と見比べ、売上減が原因か／コスト（原価・人件費）悪化が原因かを切り分けられます。</div>
      </div>
    </div>
  );
}

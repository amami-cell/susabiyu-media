"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildFlDecomp } from "@/lib/flDecomp";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const pt = (v: number) => (v > 0 ? "+" : "") + v + "pt";
const CAUSE: Record<string, string> = { "原価": "var(--warn)", "人件費": "var(--blue)", "両方": "var(--crit)", "改善": "var(--ok)" };

export default function FlDecomp() {
  const r = useMemo(() => buildFlDecomp(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, flRate26: (s) => s.flRate26, flPt: (s) => s.flPt,
    costPt: (s) => s.costPt, laborPt: (s) => s.laborPt, cause: (s) => s.cause,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "FL率26%", "FL前年差pt", "原価差pt", "人件費差pt", "主因"];
    const body = r.stores.map((s) => [s.name, s.flRate26, s.flPt, s.costPt, s.laborPt, s.cause]);
    downloadCsv(`FL悪化要因分解_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>FL悪化 要因分解</h2>
        <span className="sp">
          各店のFL比率の前年差を<b>原価率の差</b>と<b>人件費率の差</b>に分解し、悪化の<b>主因（原価か人件費か）</b>を判定（前年共通月で比較）。
          「どちらを直せばFLが戻るか」が分かります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 平均FL比率 前年差（{t.stores}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: t.flPt <= 0 ? "var(--ok)" : "var(--crit)", lineHeight: 1.1 }}>{pt(t.flPt)}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>うち 原価 {pt(t.costPt)} ／ 人件費 {pt(t.laborPt)}</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.costPt <= 0 ? "var(--ok)" : "var(--warn)" }}>{pt(t.costPt)}</div><div className="roi-sum-k">原価率 前年差</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.laborPt <= 0 ? "var(--ok)" : "var(--blue)" }}>{pt(t.laborPt)}</div><div className="roi-sum-k">人件費率 前年差</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{t.costCause}</div><div className="roi-sum-k">原価起因の店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{t.laborCause}</div><div className="roi-sum-k">人件費起因の店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ FL比率前年差＝原価率前年差＋人件費率前年差。プラス（赤）＝FL悪化＝利益を圧迫。主因が原価なら「原価率ベンチマーク・メニュー改定」、人件費なら「人件費・FL・時間帯別人件費」で深掘りできます。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🔎</span>店舗別 FL要因分解（悪化が大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="FL要因分解（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="FL率26" k="flRate26" sort={sort} toggle={toggle} /><ThSort label="FL前年差" k="flPt" sort={sort} toggle={toggle} /><ThSort label="原価差" k="costPt" sort={sort} toggle={toggle} /><ThSort label="人件費差" k="laborPt" sort={sort} toggle={toggle} /><ThSort label="主因" k="cause" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num muted">{s.flRate26}%</td>
                  <td className="num roi-final" style={{ color: s.flPt <= 0 ? "var(--ok)" : "var(--crit)" }}>{pt(s.flPt)}</td>
                  <td className="num" style={{ color: s.costPt <= 0 ? "var(--ok)" : "var(--warn)" }}>{pt(s.costPt)}</td>
                  <td className="num" style={{ color: s.laborPt <= 0 ? "var(--ok)" : "var(--blue)" }}>{pt(s.laborPt)}</td>
                  <td className="num"><span className="roi-pill" style={{ color: CAUSE[s.cause], borderColor: CAUSE[s.cause] }}>{s.cause}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 原価差・人件費差ともプラス＝両方悪化（赤）。主因＝悪化幅の大きい方。原価起因は仕入・レシピ・ロス、人件費起因は人時・シフトの見直しが効きます。</div>
      </div>
    </div>
  );
}

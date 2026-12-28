"use client";
import { useMemo, useState } from "react";
import { buildMonthlyReport, type MrRow } from "@/lib/monthlyReport";
import { buildAutoInsights, type Tier } from "@/lib/autoInsights";
import { buildKpiTree } from "@/lib/kpiTree";
import { ABC_PERIOD } from "@/lib/abcReal";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e8) return `¥${(v / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `¥${Math.round(v / 1e4).toLocaleString()}万`;
  return `¥${Math.round(v).toLocaleString()}`;
};
const sgn = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "±") + yen(Math.abs(v));
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const INS_COLS: { tier: Tier; lab: string; cls: string; n: number }[] = [
  { tier: "crit", lab: "要対応", cls: "crit", n: 4 },
  { tier: "warn", lab: "注意", cls: "warn", n: 5 },
  { tier: "opp", lab: "機会", cls: "opp", n: 5 },
];

export default function MonthlyReport({ embedded }: { embedded?: boolean } = {}) {
  const [iniOnly, setIniOnly] = useState(true);
  const r = useMemo(() => buildMonthlyReport(iniOnly), [iniOnly]);
  const ins = useMemo(() => buildAutoInsights(), []);
  const kt = useMemo(() => buildKpiTree({ activeOnly: true, iniOnly: true }), []);
  const today = new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
  const bigName = Math.abs(kt.totals.kFactor) >= Math.abs(kt.totals.tFactor) ? "客数" : "客単価";

  const exportCsv = () => {
    const head = ["順位", "店舗", "税抜売上", "粗利", "原価率%", `売上前年比%(${ABC_PREV_YEAR})`, "弱点曜日", "薄い時間帯", "推奨打ち手"];
    const body = r.rows.map((x, i) => [i + 1, nm(x.name), Math.round(x.sales), Math.round(x.gp), x.costRate.toFixed(1), x.salesYoY != null ? x.salesYoY.toFixed(0) : "", x.worstJp ? x.worstJp + "曜" : "", x.thinBandLab ?? "", x.action]);
    downloadCsv(`月次経営レポート_${iniOnly ? "ini" : "全店"}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      {!embedded && <div className="page-head no-print">
        <h2>月次経営レポート</h2>
        <span className="sp">全社・店別の当月サマリーを1枚に。店長会議・本部報告用に<b>印刷／PDF</b>できます。</span>
      </div>}

      {!embedded && <div className="card no-print" style={{ padding: "10px 14px" }}>
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, margin: 0 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {r.nStores}店</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷／PDF</button>
          </span>
        </div>
      </div>}

      {/* 印刷対象 */}
      <div className="card mrep">
        <div className="mrep-head">
          <div>
            <div className="mrep-title">月次経営レポート</div>
            <div className="mrep-sub">{ABC_PERIOD}・FW実測（税抜）／対象 {r.nStores}店{iniOnly ? "（イニシエート）" : "（全稼働店）"}</div>
          </div>
          <div className="mrep-date">作成日 {today}</div>
        </div>

        <div className="mrep-kpis">
          <div className="mrep-kpi"><span>総売上（税抜）</span><b>{yen(r.totalSales)}</b></div>
          <div className="mrep-kpi"><span>総粗利</span><b>{yen(r.totalGp)}</b></div>
          <div className="mrep-kpi"><span>加重平均 原価率</span><b>{r.wavgRate.toFixed(1)}%</b></div>
          <div className="mrep-kpi"><span>売上 前年比</span><b className={r.salesYoY != null ? yoyCls(r.salesYoY) : ""}>{r.salesYoY != null ? r.salesYoY.toFixed(0) + "%" : "—"}</b></div>
          <div className="mrep-kpi"><span>稼働店数</span><b>{r.nStores}店</b></div>
        </div>

        <div className="mrep-ins">
          <div className="mrep-ins-kpi">
            <span className="mrep-ins-kpi-h">売上前年差の分解（イニシ稼働店）</span>
            売上前年差 <b className={kt.totals.dS >= 0 ? "fc-up" : "fc-down"}>{sgn(kt.totals.dS)}</b>
            ＝ 客数要因 <b className={kt.totals.kFactor >= 0 ? "fc-up" : "fc-down"}>{sgn(kt.totals.kFactor)}</b>
            ＋ 客単価要因 <b className={kt.totals.tFactor >= 0 ? "fc-up" : "fc-down"}>{sgn(kt.totals.tFactor)}</b>
            （最大の変動＝{bigName}要因）
          </div>
          <div className="mrep-ins-cols">
            {INS_COLS.map((c) => {
              const list = ins.items.filter((i) => i.tier === c.tier).slice(0, c.n);
              return (
                <div key={c.tier} className={`mrep-ins-col ${c.cls}`}>
                  <h4>{c.lab}<span>{ins.counts[c.tier]}件</span></h4>
                  <ul>{list.length ? list.map((i) => <li key={i.id}>{i.title}</li>) : <li className="muted">該当なし</li>}</ul>
                </div>
              );
            })}
          </div>
        </div>

        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="店別サマリー表（横スクロール可）">
          <table className="abc-table mrep-table">
            <thead>
              <tr><th className="rowh">店舗</th><th>税抜売上</th><th>粗利</th><th>原価率</th><th>売上前年比</th><th>弱点</th><th>推奨打ち手</th></tr>
            </thead>
            <tbody>
              {r.rows.map((x: MrRow, i) => (
                <tr key={x.cd}>
                  <td className="rowh"><b>{i + 1}. <StoreName cd={x.cd} name={nm(x.name)} /></b></td>
                  <td>{yen(x.sales)}</td>
                  <td style={{ fontWeight: 700 }}>{yen(x.gp)}</td>
                  <td className={x.costRate >= r.medRate + 2 ? "fc-down" : ""}>{x.costRate.toFixed(1)}%</td>
                  <td className={x.salesYoY != null ? yoyCls(x.salesYoY) : "muted"} style={{ fontWeight: 700 }}>{x.salesYoY != null ? x.salesYoY.toFixed(0) + "%" + (x.yoyPartial ? "*" : "") : "—"}</td>
                  <td className="muted" style={{ fontSize: 11.5 }}>{x.worstJp ? `${x.worstJp}曜弱` : ""}{x.worstJp && x.thinBandLab ? "・" : ""}{x.thinBandLab ? `${x.thinBandLab}薄` : ""}{!x.worstJp && !x.thinBandLab ? "—" : ""}</td>
                  <td style={{ fontSize: 11.5 }}>{x.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="abc-note">※ {ABC_PERIOD}のFW実測（税抜）。前年比は部門別ABC（丼込み）ベース（イニシエート店のみ・*＝期中開業で共通月比較）。弱点＝曜日別1日平均が店平均比90%以下／客数の薄い時間帯。推奨打ち手は原価率・前年比・弱点から自動生成した目安です。経営要点＝モメンタム・原価・値引き・曜日・KPI分解・予算配分・シフト・プライスポイントを横断スキャンした自動抽出（イニシエート基準）。</div>
      </div>
    </div>
  );
}

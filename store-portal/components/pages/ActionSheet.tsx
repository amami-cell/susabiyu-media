"use client";
import { useMemo, useState } from "react";
import { AS_STORES, buildActionSheet } from "@/lib/actionSheet";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const jp = (n: number) => Math.abs(Math.round(n)).toLocaleString();
const yen = (v: number) => { const a = Math.abs(v); return (v < 0 ? "−" : "") + (a >= 1e8 ? "¥" + (a / 1e8).toFixed(2) + "億" : a >= 1e4 ? "¥" + Math.round(a / 1e4).toLocaleString() + "万" : "¥" + Math.round(a).toLocaleString()); };
const sgn = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "±") + yen(Math.abs(v));
const pctCls = (p: number | null) => (p == null ? "" : p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const TIER: Record<string, { lab: string; cls: string }> = { crit: { lab: "要対応", cls: "crit" }, warn: { lab: "注意", cls: "warn" }, opp: { lab: "機会", cls: "opp" }, good: { lab: "好調", cls: "ok" } };

export default function ActionSheet() {
  const [cd, setCd] = useState(AS_STORES[0]?.cd ?? "");
  const r = useMemo(() => buildActionSheet(cd), [cd]);
  const today = new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));

  const exportCsv = () => {
    if (!r) return;
    const head = ["項目", "値"];
    const gp = r.salesPretax * (1 - r.costRate / 100);
    const rows: (string | number)[][] = [
      ["店舗", nm(r.name)], ["税抜売上", Math.round(r.salesPretax)], ["粗利", Math.round(gp)], ["原価率%", r.costRate.toFixed(1)],
      ["売上前年比%", r.yoySales?.toFixed(0) ?? ""], ["客数前年比%", r.yoyKyaku?.toFixed(0) ?? ""], ["客単価", r.kyakutanka],
      ...(r.yoy ? [["客数要因", Math.round(r.yoy.kFactor)], ["客単価要因", Math.round(r.yoy.tFactor)]] : []),
      ...(r.budget ? [["現状媒体費", Math.round(r.budget.curMedia)], ["推奨媒体費", Math.round(r.budget.alloc)]] : []),
      ...r.insights.map((i) => [`指摘:${TIER[i.tier].lab}`, i.title]),
    ];
    downloadCsv(`アクションシート_${nm(r.name)}_${todayTag()}`, [head, ...rows]);
  };

  if (!r) return <div className="pg"><div className="card"><div className="placeholder">データがありません。</div></div></div>;
  const gp = r.salesPretax * (1 - r.costRate / 100);

  return (
    <div className="pg">
      <div className="page-head no-print">
        <h2>店舗別アクションシート</h2>
        <span className="sp">1店舗の当月サマリー・前年差分解・指摘・推奨媒体配分を1枚に集約。<b>店長面談／印刷（PDF）</b>用。</span>
      </div>

      <div className="card no-print" style={{ padding: "10px 14px" }}>
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, margin: 0, alignItems: "center" }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {AS_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <button className="exp-btn" onClick={() => open(cd)}><Icon name="Store" size={12} />店舗360°</button>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷／PDF</button>
          </span>
        </div>
      </div>

      <div className="card mrep as-sheet">
        <div className="mrep-head">
          <div>
            <div className="mrep-title">店舗別アクションシート</div>
            <div className="mrep-sub">{nm(r.name)}{r.ini ? "（イニシエート）" : ""}・FW実測（税抜）</div>
          </div>
          <div className="mrep-date">作成日 {today}</div>
        </div>

        <div className="as-kpis">
          <div className="as-kpi"><span>税抜売上</span><b>{yen(r.salesPretax)}</b></div>
          <div className="as-kpi"><span>粗利</span><b>{yen(gp)}</b></div>
          <div className="as-kpi"><span>原価率</span><b>{r.costRate.toFixed(1)}%</b></div>
          <div className="as-kpi"><span>客単価</span><b>¥{jp(r.kyakutanka)}</b></div>
          <div className="as-kpi"><span>売上前年比</span><b className={pctCls(r.yoySales)}>{r.yoySales != null ? r.yoySales.toFixed(0) + "%" : "—"}</b></div>
          <div className="as-kpi"><span>客数前年比</span><b className={pctCls(r.yoyKyaku)}>{r.yoyKyaku != null ? r.yoyKyaku.toFixed(0) + "%" : "—"}</b></div>
        </div>

        <div className="as-grid2">
          {r.yoy && (
            <div className="as-box">
              <div className="as-box-h">売上前年差の分解（税込・{ABC_PREV_YEAR}年比）</div>
              <div className="as-decomp">
                <span>前年差 <b className={r.yoy.dS >= 0 ? "fc-up" : "fc-down"}>{sgn(r.yoy.dS)}</b></span>
                <span>＝ 客数要因 <b className={r.yoy.kFactor >= 0 ? "fc-up" : "fc-down"}>{sgn(r.yoy.kFactor)}</b></span>
                <span>＋ 客単価要因 <b className={r.yoy.tFactor >= 0 ? "fc-up" : "fc-down"}>{sgn(r.yoy.tFactor)}</b></span>
              </div>
              <div className="as-box-note">{Math.abs(r.yoy.kFactor) >= Math.abs(r.yoy.tFactor) ? "客数" : "客単価"}要因の影響が大きい。</div>
            </div>
          )}
          {r.budget && (
            <div className="as-box">
              <div className="as-box-h">推奨 媒体費配分（守り×攻め・バランス）</div>
              <div className="as-decomp">
                <span>現状 <b>{yen(r.budget.curMedia)}</b></span>
                <span>→ 推奨 <b>{yen(r.budget.alloc)}</b></span>
                <span className={r.budget.delta > 0 ? "fc-up" : r.budget.delta < 0 ? "fc-down" : ""}>（{sgn(r.budget.delta)}{r.budget.deltaPct != null ? `・${r.budget.deltaPct >= 0 ? "+" : ""}${r.budget.deltaPct.toFixed(0)}%` : ""}）</span>
              </div>
              {r.budget.tags.length > 0 && <div className="as-box-note">根拠：{r.budget.tags.join("・")}</div>}
            </div>
          )}
        </div>

        <div className="as-ins-h">この店の指摘・打ち手（自動抽出・{r.insights.length}件）</div>
        {r.insights.length ? (
          <ul className="as-ins">
            {r.insights.map((i) => (
              <li key={i.id} className={`as-ins-item ${TIER[i.tier].cls}`}>
                <span className={`as-ins-badge ${TIER[i.tier].cls}`}>{TIER[i.tier].lab}</span>
                <span className="as-ins-kind">{i.kind}</span>
                <span className="as-ins-title">{i.title}</span>
                <span className="as-ins-detail">{i.detail}</span>
              </li>
            ))}
          </ul>
        ) : <div className="as-box-note" style={{ padding: "6px 0" }}>特段の指摘なし（主要指標は良好）。</div>}

        <div className="abc-note">※ FW実測（税抜）。粗利＝税抜売上×(1−原価率)。前年差分解は税込ベース（客数要因＝(今年客数−前年客数)×前年客単価、客単価要因＝(今年客単価−前年客単価)×今年客数、和＝前年差）。指摘は各分析（モメンタム・原価・値引き・曜日・KPI分解・予算配分・シフト・プライスポイント）の横断抽出。推奨媒体費はバランス配分の目安で実配布ROIの予測ではありません。</div>
      </div>
    </div>
  );
}

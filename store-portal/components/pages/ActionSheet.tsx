"use client";
import { useMemo, useState } from "react";
import { AS_STORES, buildActionSheet, type ActionSheet as Sheet } from "@/lib/actionSheet";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const jp = (n: number) => Math.abs(Math.round(n)).toLocaleString();
const yen = (v: number) => { const a = Math.abs(v); return (v < 0 ? "−" : "") + (a >= 1e8 ? "¥" + (a / 1e8).toFixed(2) + "億" : a >= 1e4 ? "¥" + Math.round(a / 1e4).toLocaleString() + "万" : "¥" + Math.round(a).toLocaleString()); };
const sgn = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "±") + yen(Math.abs(v));
const pctCls = (p: number | null) => (p == null ? "" : p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const TIER: Record<string, { lab: string; cls: string }> = { crit: { lab: "要対応", cls: "crit" }, warn: { lab: "注意", cls: "warn" }, opp: { lab: "機会", cls: "opp" }, good: { lab: "好調", cls: "ok" } };

function SheetBody({ r, today, compact }: { r: Sheet; today: string; compact?: boolean }) {
  const gp = r.salesPretax * (1 - r.costRate / 100);
  const insights = compact ? r.insights.slice(0, 5) : r.insights;
  return (
    <>
      <div className="mrep-head">
        <div>
          <div className="mrep-title">{compact ? nm(r.name) : "店舗別アクションシート"}</div>
          <div className="mrep-sub">{compact ? "FW実測（税抜）" : `${nm(r.name)}${r.ini ? "（イニシエート）" : ""}・FW実測（税抜）`}</div>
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

      <div className="as-ins-h">この店の指摘・打ち手（自動抽出・{r.insights.length}件{compact && r.insights.length > 5 ? "／上位5件表示" : ""}）</div>
      {insights.length ? (
        <ul className="as-ins">
          {insights.map((i) => (
            <li key={i.id} className={`as-ins-item ${TIER[i.tier].cls}`}>
              <span className={`as-ins-badge ${TIER[i.tier].cls}`}>{TIER[i.tier].lab}</span>
              <span className="as-ins-kind">{i.kind}</span>
              <span className="as-ins-title">{i.title}</span>
              <span className="as-ins-detail">{i.detail}</span>
            </li>
          ))}
        </ul>
      ) : <div className="as-box-note" style={{ padding: "6px 0" }}>特段の指摘なし（主要指標は良好）。</div>}

      {!compact && <div className="abc-note">※ FW実測（税抜）。粗利＝税抜売上×(1−原価率)。前年差分解は税込ベース（客数要因＝(今年客数−前年客数)×前年客単価、客単価要因＝(今年客単価−前年客単価)×今年客数、和＝前年差）。指摘は各分析（モメンタム・原価・値引き・曜日・KPI分解・予算配分・シフト・プライスポイント）の横断抽出。推奨媒体費はバランス配分の目安で実配布ROIの予測ではありません。</div>}
    </>
  );
}

export default function ActionSheet({ embedded, defaultMode }: { embedded?: boolean; defaultMode?: "single" | "all" | "compare" } = {}) {
  const [mode, setMode] = useState<"single" | "all" | "compare">(defaultMode ?? "single");
  const [cd, setCd] = useState(AS_STORES[0]?.cd ?? "");
  const [cdB, setCdB] = useState(AS_STORES[1]?.cd ?? AS_STORES[0]?.cd ?? "");
  const r = useMemo(() => buildActionSheet(cd), [cd]);
  const rB = useMemo(() => buildActionSheet(cdB), [cdB]);
  const all = useMemo(() => (mode === "all" ? AS_STORES.map((s) => buildActionSheet(s.cd)).filter((x): x is Sheet => !!x) : []), [mode]);
  const today = new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));

  const exportCsv = () => {
    if (mode === "all") {
      const head = ["店舗", "税抜売上", "粗利", "原価率%", "売上前年比%", "客数前年比%", "客数要因", "客単価要因", "現状媒体費", "推奨媒体費", "指摘件数"];
      const body = all.map((x) => [nm(x.name), Math.round(x.salesPretax), Math.round(x.salesPretax * (1 - x.costRate / 100)), x.costRate.toFixed(1), x.yoySales?.toFixed(0) ?? "", x.yoyKyaku?.toFixed(0) ?? "", x.yoy ? Math.round(x.yoy.kFactor) : "", x.yoy ? Math.round(x.yoy.tFactor) : "", x.budget ? Math.round(x.budget.curMedia) : "", x.budget ? Math.round(x.budget.alloc) : "", x.insights.length]);
      downloadCsv(`アクションシート_全店_${todayTag()}`, [head, ...body]);
      return;
    }
    if (!r) return;
    const gp = r.salesPretax * (1 - r.costRate / 100);
    const rows: (string | number)[][] = [
      ["店舗", nm(r.name)], ["税抜売上", Math.round(r.salesPretax)], ["粗利", Math.round(gp)], ["原価率%", r.costRate.toFixed(1)],
      ["売上前年比%", r.yoySales?.toFixed(0) ?? ""], ["客数前年比%", r.yoyKyaku?.toFixed(0) ?? ""], ["客単価", r.kyakutanka],
      ...(r.yoy ? [["客数要因", Math.round(r.yoy.kFactor)], ["客単価要因", Math.round(r.yoy.tFactor)]] : []),
      ...(r.budget ? [["現状媒体費", Math.round(r.budget.curMedia)], ["推奨媒体費", Math.round(r.budget.alloc)]] : []),
      ...r.insights.map((i) => [`指摘:${TIER[i.tier].lab}`, i.title]),
    ];
    downloadCsv(`アクションシート_${nm(r.name)}_${todayTag()}`, [["項目", "値"], ...rows]);
  };

  return (
    <div className="pg">
      {!embedded && <div className="page-head no-print">
        <h2>店舗別アクションシート</h2>
        <span className="sp">1店舗の当月サマリー・前年差分解・指摘・推奨媒体配分を1枚に集約。<b>店長面談／印刷（PDF）</b>用。全店一括印刷も可。</span>
      </div>}

      {!embedded && <div className="card no-print" style={{ padding: "10px 14px" }}>
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, margin: 0, alignItems: "center" }}>
          <span className="hm-seg" role="group" aria-label="表示モード">
            <button className={mode === "single" ? "on" : ""} onClick={() => setMode("single")}>単店</button>
            <button className={mode === "compare" ? "on" : ""} onClick={() => setMode("compare")}>2店比較</button>
            <button className={mode === "all" ? "on" : ""} onClick={() => setMode("all")}>全店（印刷用）</button>
          </span>
          {mode === "single" && <>
            <label className="abc-field"><span>店舗</span>
              <select value={cd} onChange={(e) => setCd(e.target.value)}>
                {AS_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
              </select>
            </label>
            <button className="exp-btn" onClick={() => open(cd)}><Icon name="Store" size={12} />店舗360°</button>
          </>}
          {mode === "compare" && <>
            <label className="abc-field"><span>店舗A</span>
              <select value={cd} onChange={(e) => setCd(e.target.value)}>
                {AS_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
              </select>
            </label>
            <label className="abc-field"><span>店舗B</span>
              <select value={cdB} onChange={(e) => setCdB(e.target.value)}>
                {AS_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
              </select>
            </label>
          </>}
          {mode === "all" && <span className="muted" style={{ fontSize: 12 }}>対象 {all.length}店（1店1ページ）</span>}
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷／PDF</button>
          </span>
        </div>
      </div>}

      {mode === "single" && (
        r ? <div className="card mrep as-sheet"><SheetBody r={r} today={today} /></div>
          : <div className="card"><div className="placeholder">データがありません。</div></div>
      )}
      {mode === "compare" && (
        <div className="as-compare">
          {[r, rB].map((x, i) => (
            <div key={i} className="card mrep as-sheet">
              {x ? <SheetBody r={x} today={today} compact /> : <div className="placeholder">データがありません。</div>}
            </div>
          ))}
        </div>
      )}
      {mode === "all" && (
        <div className="as-all">
          {all.map((x) => <div key={x.cd} className="card mrep as-sheet as-all-item"><SheetBody r={x} today={today} compact /></div>)}
        </div>
      )}
    </div>
  );
}

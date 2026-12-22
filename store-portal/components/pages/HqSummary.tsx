"use client";
import { useMemo } from "react";
import { groupForecast, FC_MONTH } from "@/lib/forecast";
import { buildUnifiedAlerts, SIG_META, type SigKind } from "@/lib/unifiedAlert";
import { buildGrossRank } from "@/lib/grossRank";
import { buildAutoInsights } from "@/lib/autoInsights";
import { Icon } from "../Icon";

const AI_TIER: Record<string, { lab: string; cls: string }> = { crit: { lab: "要対応", cls: "ai-crit" }, warn: { lab: "注意", cls: "ai-warn" }, opp: { lab: "機会", cls: "ai-opp" }, good: { lab: "好調", cls: "ai-good" } };

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e8) return `¥${(v / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `¥${Math.round(v / 1e4).toLocaleString()}万`;
  return `¥${Math.round(v).toLocaleString()}`;
};
const go = (k: string) => { if (location.hash.slice(1) !== k) location.hash = k; };

// シグナル → 詳細ページ
const SIG_PAGE: Record<SigKind, string> = {
  loss: "profitmap", drop: "trendalert", landing: "forecast", yoy: "spenddriver",
  cost: "costbench", upsell: "hodaicontrib", sku: "skubench",
};
const SIG_ORDER: SigKind[] = ["loss", "drop", "landing", "yoy", "cost", "upsell", "sku"];

export default function HqSummary() {
  const gf = useMemo(() => groupForecast(), []);
  const ua = useMemo(() => buildUnifiedAlerts(true), []);
  const gr = useMemo(() => buildGrossRank(true), []);
  const ins = useMemo(() => buildAutoInsights(), []);
  const openStore = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));
  const top = ua.rows.slice(0, 6);
  const grTop = gr.rows.slice(0, 5);
  const [fy, fm] = FC_MONTH.split("-");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>本部販促サマリー</h2>
        <span className="sp">各分析の要点を1画面に集約。全社の着地・粗利・要対策店を俯瞰し、各詳細へ。</span>
      </div>

      {/* ヒーローKPI */}
      <div className="card">
        <div className="hd-sum hq-hero">
          <button className="hd-tile hq-kpi" onClick={() => go("forecast")}>
            <span className="hd-t-lab">当月着地見込み（{Number(fy)}年{Number(fm)}月）</span>
            <span className="hd-t-big">{yen(gf.fcNetWd)}</span>
            <span className="hd-t-sub">前年比 <b className={(gf.yoyPct ?? 100) >= 100 ? "fc-up" : "fc-down"}>{gf.yoyPct != null ? gf.yoyPct.toFixed(1) + "%" : "—"}</b>・{gf.asOf}日時点</span>
          </button>
          <button className="hd-tile hq-kpi" onClick={() => go("grossrank")}>
            <span className="hd-t-lab">粗利額（年初来・対象計）</span>
            <span className="hd-t-big">{yen(gr.total)}</span>
            <span className="hd-t-sub">上位5店で{(gr.top5 * 100).toFixed(0)}%・80%到達{gr.pareto80}店</span>
          </button>
          <button className="hd-tile hq-kpi crit" onClick={() => go("unifiedalert")}>
            <span className="hd-t-lab">要対策店</span>
            <span className="hd-t-big">{ua.rows.length}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span>
            <span className="hd-t-sub">うち高優先 <b className="fc-down">{ua.highN}店</b></span>
          </button>
          <button className="hd-tile hq-kpi" onClick={() => go("trendalert")}>
            <span className="hd-t-lab">月次急落 / 着地割れ</span>
            <span className="hd-t-big">{ua.counts.drop}<em style={{ fontSize: 14, fontWeight: 600 }}> / </em>{ua.counts.landing}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span>
            <span className="hd-t-sub">先行指標。早期対応で挽回</span>
          </button>
        </div>
      </div>

      {/* 今週の最重要トップ5（自動インサイト） */}
      {ins.top.length > 0 && (
        <div className="card ai-top">
          <div className="ai-top-h"><Icon name="Flag" size={15} />今週の最重要トップ5
            <button className="exp-btn" style={{ marginLeft: "auto" }} onClick={() => go("autoinsights")}>自動インサイトを開く<Icon name="ChevronRight" size={13} /></button>
          </div>
          <ol className="ai-top-list">
            {ins.top.map((i, idx) => (
              <li key={i.id} className={`ai-top-item ${AI_TIER[i.tier].cls}`}>
                <span className="ai-top-rank">{idx + 1}</span>
                <div className="ai-top-body">
                  <div className="ai-top-line">
                    <span className="ai-top-badge">{AI_TIER[i.tier].lab}</span>
                    <span className="ai-top-kind">{i.kind}</span>
                    <span className="ai-top-title">{i.title}</span>
                  </div>
                  <div className="ai-top-detail">{i.detail}</div>
                </div>
                <div className="ai-top-acts">
                  {i.cd && <button className="ai-link" onClick={() => openStore(i.cd!)} aria-label={`${i.store ?? ""} の店舗360°を開く`}><Icon name="Maximize2" size={12} />360°</button>}
                  {i.page && <button className="ai-link" onClick={() => go(i.page!)}><Icon name="ArrowLeft" size={12} style={{ transform: "rotate(135deg)" }} />詳細</button>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* 要対策トップ店 */}
      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>要対策トップ店 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>要注意スコア上位</span></h3>
          <button className="exp-btn" onClick={() => go("unifiedalert")}>統合アラートを開く<Icon name="ChevronRight" size={13} /></button>
        </div>
        <div className="hd-list">
          {top.map((r) => (
            <div key={r.cd} className={`hq-row ua-item ${r.priority === "高" ? "ua-p-hi" : r.priority === "中" ? "ua-p-mid" : "ua-p-lo"}`}>
              <div className="ua-top">
                <span className={`ua-pri ${r.priority === "高" ? "ua-p-hi" : r.priority === "中" ? "ua-p-mid" : "ua-p-lo"}`}>{r.priority}</span>
                <button className="ua-nm" onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: r.cd }))}>{nm(r.name)}</button>
                <span className="ua-score">{r.score}</span>
              </div>
              <div className="ua-chips">
                {r.signals.slice(0, 4).map((s, i) => <span key={i} className={`ua-chip ${s.cls}`}>{s.label}<em>{s.detail}</em></span>)}
              </div>
            </div>
          ))}
          {!top.length && <div className="muted" style={{ fontSize: 13 }}>要対策の店舗はありません。</div>}
        </div>
      </div>

      {/* シグナル別サマリー */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>シグナル別 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>クリックで各詳細ページへ</span></h3>
        <div className="hq-sig">
          {SIG_ORDER.map((k) => (
            <button key={k} className={`hq-sig-card ${SIG_META[k].cls}`} onClick={() => go(SIG_PAGE[k])}>
              <span className="hq-sig-n">{ua.counts[k]}</span>
              <span className="hq-sig-l">{SIG_META[k].label}</span>
              <span className="hq-sig-g">{SIG_META[k].group === "problem" ? "問題" : "改善余地"}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 粗利トップ貢献 */}
      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>粗利トップ貢献 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>全社利益の主力店</span></h3>
          <button className="exp-btn" onClick={() => go("grossrank")}>粗利貢献額を開く<Icon name="ChevronRight" size={13} /></button>
        </div>
        <div className="gr-list">
          {grTop.map((r) => (
            <div key={r.cd} className="gr-item">
              <span className="gr-rank">{r.rank}</span>
              <button className="gr-nm" onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: r.cd }))}>{nm(r.name)}</button>
              <div className="gr-bar"><span className="gr-bar-fill" style={{ width: `${Math.max(1, (r.gp / gr.maxGp) * 100)}%` }} /></div>
              <span className="gr-gp">{yen(r.gp)}</span>
              <span className="gr-share">{(r.share * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* 着地見込み詳細 */}
      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>全社 着地見込み <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{gf.asOf}日時点</span></h3>
          <button className="exp-btn" onClick={() => go("forecast")}>着地予測を開く<Icon name="ChevronRight" size={13} /></button>
        </div>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">当月累計（{gf.asOf}日）</span><span className="hd-t-big">{yen(gf.curNet)}</span><span className="hd-t-sub">税抜・純売上</span></div>
          <div className="hd-tile"><span className="hd-t-lab">着地見込み</span><span className="hd-t-big">{yen(gf.fcNetWd)}</span><span className="hd-t-sub">曜日補正法</span></div>
          <div className="hd-tile"><span className="hd-t-lab">前年同月</span><span className="hd-t-big">{yen(gf.prevFullNet)}</span><span className="hd-t-sub">前年比 <b className={(gf.yoyPct ?? 100) >= 100 ? "fc-up" : "fc-down"}>{gf.yoyPct != null ? gf.yoyPct.toFixed(1) + "%" : "—"}</b></span></div>
        </div>
      </div>
    </div>
  );
}

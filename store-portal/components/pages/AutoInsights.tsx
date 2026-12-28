"use client";
import { useMemo, useState } from "react";
import { buildAutoInsights, type Tier, type Insight } from "@/lib/autoInsights";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const TIER: Record<Tier, { lab: string; cls: string }> = {
  crit: { lab: "要対応", cls: "ai-crit" }, warn: { lab: "注意", cls: "ai-warn" },
  opp: { lab: "機会", cls: "ai-opp" }, good: { lab: "好調", cls: "ai-good" },
};
const TIER_ORDER: Tier[] = ["crit", "warn", "opp", "good"];

export default function AutoInsights() {
  const { items, counts, top } = useMemo(() => buildAutoInsights(), []);
  const [filter, setFilter] = useState<Tier | "all">("all");
  const shown = filter === "all" ? items : items.filter((i) => i.tier === filter);
  const open = (i: Insight) => { if (i.cd) window.dispatchEvent(new CustomEvent("spotlight:store", { detail: i.cd })); };
  const goPage = (i: Insight) => { if (i.page) location.hash = i.page; };

  const exportCsv = () => {
    const head = ["区分", "種別", "店舗", "要点", "詳細"];
    const body = items.map((i) => [TIER[i.tier].lab, i.kind, i.store ?? "", i.title, i.detail]);
    downloadCsv(`自動インサイト_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>自動インサイト（今週の要点）</h2>
        <span className="sp">各分析を横断スキャンし、<b>失速・前年割れ・原価悪化・値引き過多・弱い曜日・好調</b>に加え、<b>KPI分解・予算配分・シフト・価格帯の機会</b>を自動で抽出。本部の初動に。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
      </div>

      {top.length > 0 && (
        <div className="card ai-top">
          <div className="ai-top-h"><Icon name="Flag" size={15} />今週の最重要トップ5</div>
          <ol className="ai-top-list">
            {top.map((i, idx) => (
              <li key={i.id} className={`ai-top-item ${TIER[i.tier].cls}`}>
                <span className="ai-top-rank">{idx + 1}</span>
                <div className="ai-top-body">
                  <div className="ai-top-line">
                    <span className="ai-top-badge">{TIER[i.tier].lab}</span>
                    <span className="ai-top-kind">{i.kind}</span>
                    <span className="ai-top-title">{i.title}</span>
                  </div>
                  <div className="ai-top-detail">{i.detail}</div>
                </div>
                <div className="ai-top-acts">
                  {i.cd && <button className="ai-link" onClick={() => open(i)} aria-label={`${i.store ?? ""} の店舗360°を開く`}><Icon name="Maximize2" size={12} />360°</button>}
                  {i.page && <button className="ai-link" onClick={() => goPage(i)}><Icon name="ArrowLeft" size={12} style={{ transform: "rotate(135deg)" }} />詳細</button>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="card">
        <div className="ai-filters">
          <button className={`ai-fil${filter === "all" ? " on" : ""}`} onClick={() => setFilter("all")}>全て <b>{items.length}</b></button>
          {TIER_ORDER.map((t) => (
            <button key={t} className={`ai-fil ${TIER[t].cls}${filter === t ? " on" : ""}`} onClick={() => setFilter(filter === t ? "all" : t)}>
              <i className="ai-dot" />{TIER[t].lab} <b>{counts[t]}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="ai-grid">
        {shown.map((i) => (
          <div key={i.id} className={`card ai-card ${TIER[i.tier].cls}`}>
            <div className="ai-head">
              <span className="ai-badge">{i.kind}</span>
              <span className="ai-title">{i.title}</span>
            </div>
            <div className="ai-detail">{i.detail}</div>
            <div className="ai-actions">
              {i.cd && <button className="ai-link" onClick={() => open(i)}><Icon name="Maximize2" size={12} />店舗360°</button>}
              {i.page && <button className="ai-link" onClick={() => goPage(i)}><Icon name="ArrowLeft" size={12} style={{ transform: "rotate(135deg)" }} />詳細ページ</button>}
            </div>
          </div>
        ))}
        {!shown.length && <div className="card"><div className="muted" style={{ fontSize: 13 }}>該当するインサイトはありません。</div></div>}
      </div>

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ モメンタム（前年比×直近トレンド）・原価率ベンチマーク・値引き分析・稼働ヒートマップ・KPI分解ツリー・販促予算配分・シフト最適化・プライスポイントを横断して自動生成。<b>要対応</b>＝失速など最優先、<b>注意</b>＝前年割れ・原価/値引き・弱い曜日・KPI主因、<b>機会</b>＝予算再配分・人員最適化・空白価格帯など攻めの打ち手、<b>好調</b>＝加速店。各カードから店舗360°・詳細ページへ。あくまで機械的な抽出のため、最終判断は現場状況を踏まえて行ってください。</div>
      </div>
    </div>
  );
}

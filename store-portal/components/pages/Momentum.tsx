"use client";
import { useMemo } from "react";
import { buildMomentum, MO_INFO, MO_ORDER, type MoClass, type MoRow } from "@/lib/momentum";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const trCls = (p: number) => (p >= 0.5 ? "fc-up" : p <= -0.5 ? "fc-down" : "");

export default function Momentum() {
  const { rows, counts } = useMemo(() => buildMomentum(), []);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "分類", `売上前年比%(${ABC_PREV_YEAR})`, "直近トレンド%(9-11 vs 6-8月)", "スコア"];
    const body = rows.map((r) => [nm(r.name), MO_INFO[r.cls].label, r.salesYoY != null ? r.salesYoY.toFixed(0) : "", r.trendPct.toFixed(1), r.score.toFixed(1)]);
    downloadCsv(`モメンタムボード_${todayTag()}`, [head, ...body]);
  };

  const Chip = ({ r }: { r: MoRow }) => (
    <button className="mo-item" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>
      <span className="mo-nm">{r.ini ? "◆ " : ""}{nm(r.name)}</span>
      <span className="mo-metrics">
        <span className="mo-m" title={`売上 前年同期比（${ABC_PREV_YEAR}年比）`}>前年<b className={r.salesYoY != null ? yoyCls(r.salesYoY) : "muted"}>{r.salesYoY != null ? r.salesYoY.toFixed(0) + "%" : "—"}</b></span>
        <span className="mo-m" title="直近3ヶ月(9〜11月) vs 前3ヶ月(6〜8月)の売上変化">直近<b className={trCls(r.trendPct)}>{r.trendPct >= 0 ? "+" : ""}{r.trendPct.toFixed(1)}%</b></span>
      </span>
    </button>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>モメンタム・ボード</h2>
        <span className="sp">イニシエート{rows.length}店を<b>前年比（通期）×直近トレンド（直近3ヶ月 vs 前3ヶ月）</b>で4象限に分類。本部の注力先を明確化。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
      </div>

      <div className="card">
        <div className="mo-counts">
          {MO_ORDER.map((k) => (
            <div key={k} className={`mo-cnt ${MO_INFO[k].cls}`}>
              <span className="mo-cnt-lab">{MO_INFO[k].label}</span>
              <span className="mo-cnt-n">{counts[k]}<em>店</em></span>
            </div>
          ))}
        </div>
      </div>

      {MO_ORDER.map((k) => {
        const list = rows.filter((r) => r.cls === k);
        if (!list.length) return null;
        return (
          <div key={k} className={`card mo-sec ${MO_INFO[k].cls}`}>
            <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="mo-sec-dot" />{MO_INFO[k].label}<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{list.length}店</span>
            </h3>
            <div className="mo-note">{MO_INFO[k].note}</div>
            <div className="mo-list">{list.map((r) => <Chip key={r.cd} r={r} />)}</div>
          </div>
        );
      })}

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 前年比＝部門別ABC（丼込み）の通期売上前年同期比。直近トレンド＝直近3ヶ月(9〜11月)平均 ÷ 前3ヶ月(6〜8月)平均。<b>加速</b>＝前年↑×直近↑、<b>失速</b>＝前年↓×直近↓（最優先）、<b>回復</b>＝前年割れだが直近改善、<b>鈍化</b>＝前年良も直近失速。クリックで店舗360°。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import {
  BG_PERIOD, BG_STORES, BG_CAT_ORDER, BG_CAT_LAB, BG_CAT_COLOR,
  getStore, getAll, storeRanking, yen, oku, fmtYm, num,
  type CatKey, type BMonth,
} from "@/lib/budget";

const rateColor = (r: number) => r >= 100 ? "#00b894" : r >= 95 ? "#f2a600" : "#f47230";

export default function Budget() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => cd === "all" ? getAll() : getStore(cd), [cd]);
  const ranking = useMemo(() => storeRanking(), []);
  const [hover, setHover] = useState<number | null>(null);

  if (!view) return <div className="pg"><div className="card" style={{ padding: 20 }}>データがありません。</div></div>;

  const months = view.months as BMonth[];
  const budMonths = months.filter((m) => m.budget > 0);
  const latest = budMonths[budMonths.length - 1];
  const catSales = view.catSales;
  const catTotal = Object.values(catSales).reduce((s, v) => s + (v || 0), 0);

  // チャート寸法
  const W = 840, H = 240, PADL = 46, PADB = 30, PADT = 12;
  const plotW = W - PADL - 10, plotH = H - PADB - PADT;
  const gw = plotW / Math.max(1, months.length);
  const maxV = Math.max(1, ...months.map((m) => Math.max(m.budget, m.sales)));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>予算対比</h2>
        <span className="sp">{BG_PERIOD} · 予算／実績／達成率／前年比 · 月次</span>
      </div>

      {latest && (
        <InsightBar>
          {cd === "all" ? "全社" : "この店舗"}の最新月（{fmtYm(latest.ym)}）は達成率 <b>{latest.rate}%</b>・前年比 <b>{num(latest.preRate)}%</b>。
          {latest.rate >= 100 ? "予算を達成しています。" : `予算に対し ${yen(Math.abs(latest.sales - latest.budget))} 不足。`}
        </InsightBar>
      )}

      {/* ツールバー */}
      <div className="card" style={{ padding: "12px 14px", marginBottom: 14, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11, color: "var(--ink2,#5b6472)" }}>
          店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 240 }}>
            <option value="all">全社（合算）</option>
            {BG_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)", paddingBottom: 6 }}>
          <Icon name="Info" size={13} /> 達成率＝実績÷予算／前年比＝実績÷前年
        </div>
      </div>

      {/* KPI */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10, marginBottom: 14 }}>
        <Kpi label="期間 達成率" value={view.rate.toFixed(1) + "%"} color={rateColor(view.rate)} sub={`予算${oku(view.totBudget)} / 実績${oku(view.totSales)}`} />
        {latest && <Kpi label={`直近 ${fmtYm(latest.ym)} 達成率`} value={num(latest.rate).toFixed(1) + "%"} color={rateColor(num(latest.rate))} sub={`差額 ${(latest.sales - latest.budget >= 0 ? "+" : "") + yen(latest.sales - latest.budget)}`} />}
        {latest && <Kpi label={`直近 ${fmtYm(latest.ym)} 前年比`} value={num(latest.preRate).toFixed(1) + "%"} color={num(latest.preRate) >= 100 ? "#257de0" : "#f47230"} sub={`実績 ${yen(latest.sales)}`} />}
        <Kpi label="実績 月平均" value={oku(view.totSales / Math.max(1, budMonths.length))} color="#257de0" sub={`${budMonths.length}ヶ月`} />
      </div>

      {/* 月別 予算vs実績 */}
      <div className="card" style={{ padding: "12px 14px", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6, flexWrap: "wrap" }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>月別 予算 vs 実績</div>
          <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--muted,#8a93a0)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#c6cddb" }} />予算</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#257de0" }} />実績(達成)</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "#f47230" }} />実績(未達)</span>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 680, display: "block" }} onMouseLeave={() => setHover(null)}>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = PADT + plotH * (1 - t);
              return <g key={t}>
                <line x1={PADL} y1={y} x2={W - 10} y2={y} stroke="var(--line,#e8ebf0)" strokeWidth={1} />
                <text x={PADL - 5} y={y + 3} textAnchor="end" fontSize={9} fill="var(--muted,#9aa3b0)">{oku(maxV * t)}</text>
              </g>;
            })}
            {months.map((m, idx) => {
              const x0 = PADL + idx * gw;
              const bwB = gw * 0.34, bwS = gw * 0.34, gap = gw * 0.06;
              const hB = m.budget ? (m.budget / maxV) * plotH : 0;
              const hS = (m.sales / maxV) * plotH;
              const rate = m.budget ? (m.sales / m.budget) * 100 : 0;
              const sColor = !m.budget ? "#9aa3b0" : rate >= 100 ? "#257de0" : "#f47230";
              const cx = x0 + gw / 2;
              return (
                <g key={m.ym} onMouseEnter={() => setHover(idx)}>
                  {m.budget > 0 && <rect x={cx - bwB - gap / 2} y={PADT + plotH - hB} width={bwB} height={hB} fill="#c6cddb" rx={1} />}
                  <rect x={cx + gap / 2} y={PADT + plotH - hS} width={bwS} height={hS} fill={sColor} rx={1} />
                  <rect x={x0} y={PADT} width={gw} height={plotH} fill="transparent" />
                  {idx % 2 === 0 && <text x={cx} y={H - PADB + 12} textAnchor="middle" fontSize={8.5} fill={hover === idx ? "var(--ink,#1a2230)" : "var(--muted,#9aa3b0)"}>{fmtYm(m.ym)}</text>}
                </g>
              );
            })}
          </svg>
        </div>
        {hover !== null && months[hover] && (() => {
          const m = months[hover]; const rate = m.budget ? (m.sales / m.budget) * 100 : 0;
          return (
            <div style={{ marginTop: 8, padding: "8px 10px", background: "var(--surface2,#f5f7fa)", borderRadius: 8, fontSize: 12, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <b>{fmtYm(m.ym)}</b>
              <span>予算 {yen(m.budget)}</span>
              <span>実績 {yen(m.sales)}</span>
              {m.budget > 0 && <span>達成率 <b style={{ color: rateColor(rate) }}>{rate.toFixed(1)}%</b></span>}
              {m.budget > 0 && <span>差額 {(m.sales - m.budget >= 0 ? "+" : "") + yen(m.sales - m.budget)}</span>}
              {num(m.preRate) > 0 && <span>前年比 {num(m.preRate).toFixed(1)}%</span>}
            </div>
          );
        })()}
      </div>

      {/* 部門別(カテゴリ別)売上構成 */}
      {catTotal > 0 && (
        <div className="card" style={{ padding: "12px 14px", marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>部門別（カテゴリ別）売上構成</div>
          <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)", marginBottom: 10 }}>ABC(メニュー部門)由来・税抜。{cd === "all" ? "全社合算" : view && "nm" in view ? (view as { nm: string }).nm : ""}</div>
          <div style={{ display: "flex", height: 20, borderRadius: 5, overflow: "hidden", marginBottom: 10 }}>
            {BG_CAT_ORDER.filter((c) => catSales[c]).map((c) => {
              const pct = (catSales[c]! / catTotal) * 100;
              return <div key={c} title={`${BG_CAT_LAB[c]} ${pct.toFixed(1)}%`} style={{ width: pct + "%", background: BG_CAT_COLOR[c] }} />;
            })}
          </div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12 }}>
            {BG_CAT_ORDER.filter((c) => catSales[c]).map((c) => (
              <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: BG_CAT_COLOR[c] }} />
                {BG_CAT_LAB[c]} <b>{((catSales[c]! / catTotal) * 100).toFixed(1)}%</b>
                <span style={{ color: "var(--muted,#8a93a0)" }}>({yen(catSales[c]!)})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 店舗別 達成率ランキング */}
      <div className="card" style={{ padding: "12px 14px", marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>店舗別 期間達成率ランキング</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {ranking.map((r) => {
            const on = r.cd === cd;
            return (
              <div key={r.cd} onClick={() => setCd(r.cd)} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "2px 4px", borderRadius: 6, background: on ? "var(--surface2,#f5f7fa)" : undefined }}>
                <div style={{ width: 150, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: on ? 700 : 400 }}>{r.nm}</div>
                <div style={{ flex: 1, height: 16, background: "var(--surface2,#f0f2f6)", borderRadius: 4, position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.min(100, r.rate) + "%", background: rateColor(r.rate), opacity: 0.9 }} />
                  <div style={{ position: "absolute", left: "100%", top: 0, bottom: 0, width: 1, background: "var(--ink,#1a2230)", opacity: 0.22 }} />
                </div>
                <div style={{ width: 54, textAlign: "right", fontSize: 12, fontWeight: 700, color: rateColor(r.rate) }}>{r.rate.toFixed(1)}%</div>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)", marginTop: 8 }}>縦線＝予算(100%)。行クリックで店舗切替。達成率は予算のある月の合算。</div>
      </div>

      {/* 月別テーブル */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 14px", fontSize: 13, fontWeight: 700 }}>月別 明細</div>
        <div style={{ overflowX: "auto", maxHeight: "50vh" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface2,#f5f7fa)", position: "sticky", top: 0 }}>
                {["月", "予算", "実績", "達成率", "差額", "前年比"].map((h, i) => <th key={h} style={{ textAlign: i === 0 ? "left" : "right", padding: "8px 12px", whiteSpace: "nowrap" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map((m) => {
                const rate = m.budget ? (m.sales / m.budget) * 100 : 0;
                const diff = m.sales - m.budget;
                return (
                  <tr key={m.ym} style={{ borderTop: "1px solid var(--line,#eef1f5)" }}>
                    <td style={{ padding: "6px 12px", whiteSpace: "nowrap" }}>{fmtYm(m.ym)}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right" }}>{m.budget ? yen(m.budget) : "—"}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right", fontWeight: 700 }}>{yen(m.sales)}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right", fontWeight: 700, color: m.budget ? rateColor(rate) : "var(--muted,#9aa3b0)" }}>{m.budget ? rate.toFixed(1) + "%" : "—"}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right", color: m.budget ? (diff >= 0 ? "#00b894" : "#f47230") : "var(--muted,#9aa3b0)" }}>{m.budget ? (diff >= 0 ? "+" : "") + yen(diff) : "—"}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right", color: "var(--muted,#5b6472)" }}>{num(m.preRate) > 0 ? num(m.preRate).toFixed(1) + "%" : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) {
  return (
    <div className="card" style={{ padding: "12px 14px", borderTop: `4px solid ${color}` }}>
      <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)" }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color, margin: "2px 0" }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)" }}>{sub}</div>}
    </div>
  );
}

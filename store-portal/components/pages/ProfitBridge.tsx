"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildProfitBridge, type PbStep } from "@/lib/profitBridge";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (n < 0 ? "▲" : "") + Math.abs(Math.round(n / 1e4)).toLocaleString() + "万";
const oku = (n: number) => (n < 0 ? "▲" : "") + (Math.abs(n) / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const KIND_COLOR: Record<string, string> = { base: "var(--blue)", up: "var(--ok)", down: "var(--crit)", total: "var(--purple)" };

export default function ProfitBridge() {
  const r = useMemo(() => buildProfitBridge(), []);

  const exportCsv = () => {
    const head = ["要因", "金額"];
    const body = r.steps.map((s) => [s.label, s.value]);
    downloadCsv(`全社利益ブリッジ_${todayTag()}`, [head, ...body]);
  };

  // ウォーターフォールの各ステップの [start,end] を算出
  let cum = 0;
  const segs = r.steps.map((s: PbStep) => {
    let start: number, end: number;
    if (s.kind === "base") { start = 0; end = s.value; cum = s.value; }
    else if (s.kind === "total") { start = 0; end = s.value; }
    else { start = cum; end = cum + s.value; cum = end; }
    return { ...s, start, end };
  });
  const domMax = Math.max(0, ...segs.map((s) => Math.max(s.start, s.end)));
  const domMin = Math.min(0, ...segs.map((s) => Math.min(s.start, s.end)));
  const span = domMax - domMin || 1;
  const pct = (v: number) => ((v - domMin) / span) * 100;

  const deltaProfit = r.profit26 - r.profit25;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社 利益ブリッジ（前年→今年）</h2>
        <span className="sp">
          前年→今年の<b>営業利益増減</b>を要因分解するウォーターフォール。利益＝粗利−人件費−その他。
          粗利増減を<b>売上効果</b>と<b>粗利率(原価)効果</b>に厳密分解。{r.storeCount}店・{r.monthsNote}。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{oku(r.profit25)}</div><div className="roi-sum-k">前年 営業利益</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--purple)" }}>{oku(r.profit26)}</div><div className="roi-sum-k">今年 営業利益</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: deltaProfit >= 0 ? "var(--ok)" : "var(--crit)" }}>{man(deltaProfit)}</div><div className="roi-sum-k">増減</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.gm25}% → {r.gm26}%</div><div className="roi-sum-k">粗利率（前→今）</div></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🌉</span>利益ブリッジ</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "6px 0" }}>
          {segs.map((s) => {
            const lo = Math.min(s.start, s.end), hi = Math.max(s.start, s.end);
            return (
              <div key={s.label} style={{ display: "grid", gridTemplateColumns: "160px 1fr 110px", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: s.kind === "base" || s.kind === "total" ? 700 : 400, color: s.kind === "base" || s.kind === "total" ? "var(--fg)" : "var(--muted)" }}>{s.label}</span>
                <span style={{ position: "relative", height: 22, background: "var(--surface2)", borderRadius: 4 }}>
                  {/* ゼロ基準線 */}
                  <span style={{ position: "absolute", left: `${pct(0)}%`, top: -2, bottom: -2, width: 1, background: "var(--muted)", opacity: 0.4 }} />
                  <span style={{ position: "absolute", left: `${pct(lo)}%`, width: `${((hi - lo) / span) * 100}%`, top: 3, bottom: 3, background: KIND_COLOR[s.kind], borderRadius: 3, minWidth: 2 }} />
                </span>
                <span className="num" style={{ fontWeight: 700, color: KIND_COLOR[s.kind], textAlign: "right" }}>{s.kind === "base" || s.kind === "total" ? oku(s.value) : (s.value >= 0 ? "+" : "") + man(s.value)}</span>
              </div>
            );
          })}
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          <span style={{ color: "var(--ok)" }}>緑＝利益を押し上げた要因</span>／<span style={{ color: "var(--crit)" }}>赤＝押し下げた要因</span>。
          売上効果＝Δ売上×前年粗利率、粗利率効果＝（今年粗利率−前年粗利率）×今年売上。原価率が悪化していれば粗利率効果がマイナスに出ます。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📊</span>利益増減 店舗別 TOP（増加・減少）</h3>
        <div className="grid2">
          <div className="sp-card">
            <div style={{ fontWeight: 700, color: "var(--ok)", marginBottom: 6 }}>利益を伸ばした店 TOP10</div>
            {r.movers.filter((m) => m.delta > 0).slice(0, 10).map((m) => (
              <div key={m.cd} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "2px 0" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}{m.ini ? <span className="roi-badge" style={{ marginLeft: 4 }}>ini</span> : null}</span>
                <span className="num" style={{ color: "var(--ok)", whiteSpace: "nowrap", marginLeft: 8 }}>+{man(m.delta)}</span>
              </div>
            ))}
          </div>
          <div className="sp-card">
            <div style={{ fontWeight: 700, color: "var(--crit)", marginBottom: 6 }}>利益を落とした店 TOP10</div>
            {r.movers.filter((m) => m.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 10).map((m) => (
              <div key={m.cd} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "2px 0" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}{m.ini ? <span className="roi-badge" style={{ marginLeft: 4 }}>ini</span> : null}</span>
                <span className="num" style={{ color: "var(--crit)", whiteSpace: "nowrap", marginLeft: 8 }}>{man(m.delta)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="roi-note">前年と共通の月で比較した営業利益の増減。減少店は「FL悪化 要因分解」「原価率 月次アラート」で深掘りを。</div>
      </div>
    </div>
  );
}

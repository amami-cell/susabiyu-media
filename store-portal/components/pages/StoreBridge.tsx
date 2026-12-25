"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildStoreBridge, type SbRow } from "@/lib/storeBridge";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Store360Button } from "../Store360";

const man = (n: number) => (n < 0 ? "▲" : "") + Math.abs(Math.round(n / 1e4)).toLocaleString() + "万";
const KIND_COLOR: Record<string, string> = { base: "var(--blue)", up: "var(--ok)", down: "var(--crit)", total: "var(--purple)" };

function Waterfall({ s }: { s: SbRow }) {
  const steps = [
    { label: "前年 営業利益", value: s.profit25, kind: "base" as const },
    { label: "売上増減効果", value: s.salesEffect, kind: s.salesEffect >= 0 ? ("up" as const) : ("down" as const) },
    { label: "粗利率(原価)効果", value: s.marginEffect, kind: s.marginEffect >= 0 ? ("up" as const) : ("down" as const) },
    { label: "人件費増減", value: s.laborEffect, kind: s.laborEffect >= 0 ? ("up" as const) : ("down" as const) },
    { label: "その他(販管費)増減", value: s.sgaEffect, kind: s.sgaEffect >= 0 ? ("up" as const) : ("down" as const) },
    { label: "今年 営業利益", value: s.profit26, kind: "total" as const },
  ];
  let cum = 0;
  const segs = steps.map((st) => {
    let start: number, end: number;
    if (st.kind === "base") { start = 0; end = st.value; cum = st.value; }
    else if (st.kind === "total") { start = 0; end = st.value; }
    else { start = cum; end = cum + st.value; cum = end; }
    return { ...st, start, end };
  });
  const domMax = Math.max(0, ...segs.map((x) => Math.max(x.start, x.end)));
  const domMin = Math.min(0, ...segs.map((x) => Math.min(x.start, x.end)));
  const span = domMax - domMin || 1;
  const pct = (v: number) => ((v - domMin) / span) * 100;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "6px 0" }}>
      {segs.map((st) => {
        const lo = Math.min(st.start, st.end), hi = Math.max(st.start, st.end);
        const isTot = st.kind === "base" || st.kind === "total";
        return (
          <div key={st.label} style={{ display: "grid", gridTemplateColumns: "160px 1fr 100px", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: isTot ? 700 : 400, color: isTot ? "var(--fg)" : "var(--muted)" }}>{st.label}</span>
            <span style={{ position: "relative", height: 22, background: "var(--surface2)", borderRadius: 4 }}>
              <span style={{ position: "absolute", left: `${pct(0)}%`, top: -2, bottom: -2, width: 1, background: "var(--muted)", opacity: 0.4 }} />
              <span style={{ position: "absolute", left: `${pct(lo)}%`, width: `${((hi - lo) / span) * 100}%`, top: 3, bottom: 3, background: KIND_COLOR[st.kind], borderRadius: 3, minWidth: 2 }} />
            </span>
            <span className="num" style={{ fontWeight: 700, color: KIND_COLOR[st.kind], textAlign: "right" }}>{isTot ? man(st.value) : (st.value >= 0 ? "+" : "") + man(st.value)}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function StoreBridge() {
  const r = useMemo(() => buildStoreBridge(), []);
  const [selCd, setSelCd] = useState<string>(r.rows[0]?.cd || "");
  const sel = r.rows.find((x) => x.cd === selCd) || r.rows[0];

  const exportCsv = () => {
    const head = ["店舗", "イニ", "前年利益", "今年利益", "増減", "売上効果", "粗利率効果", "人件費効果", "販管費効果"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.profit25, s.profit26, s.delta, s.salesEffect, s.marginEffect, s.laborEffect, s.sgaEffect]);
    downloadCsv(`店舗別利益ブリッジ_${todayTag()}`, [head, ...body]);
  };

  if (!sel) return <div className="pg"><div className="card"><div className="roi-note">対象データがありません。</div></div></div>;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗別 利益ブリッジ</h2>
        <span className="sp">
          全社ブリッジの店舗版。店を選ぶと、その店の<b>前年→今年 営業利益</b>を売上効果／粗利率(原価)効果／人件費／販管費に厳密分解。
          前年と共通の月で比較（{r.rows.length}店）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>店舗：</span>
          <span className="abc-field">
            <select value={selCd} onChange={(e) => setSelCd(e.target.value)} aria-label="店舗を選択">
              {r.rows.map((s) => (
                <option key={s.cd} value={s.cd}>{s.name}（{s.delta >= 0 ? "+" : ""}{man(s.delta)}）</option>
              ))}
            </select>
          </span>
          <Store360Button cd={selCd} />
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{man(sel.profit25)}</div><div className="roi-sum-k">前年 営業利益</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--purple)" }}>{man(sel.profit26)}</div><div className="roi-sum-k">今年 営業利益</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sel.delta >= 0 ? "var(--ok)" : "var(--crit)" }}>{sel.delta >= 0 ? "+" : ""}{man(sel.delta)}</div><div className="roi-sum-k">増減</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{sel.gm25}% → {sel.gm26}%</div><div className="roi-sum-k">粗利率（前→今）</div></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🌉</span>{sel.name} の利益ブリッジ</h3>
        <Waterfall s={sel} />
        <div className="roi-note" style={{ marginTop: 10 }}>
          <span style={{ color: "var(--ok)" }}>緑＝押し上げ</span>／<span style={{ color: "var(--crit)" }}>赤＝押し下げ</span>。
          売上効果＝Δ売上×前年粗利率、粗利率効果＝（今年粗利率−前年粗利率）×今年売上。最大の赤がこの店の最優先テーマです。
        </div>
      </div>
    </div>
  );
}

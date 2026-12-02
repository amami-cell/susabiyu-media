"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import {
  DA_PERIOD, DA_NOTE, DA_STORES, daView, daYms, fmtYm, yen,
  type DAMonth,
} from "@/lib/drinkattach";

const TEAL = "#00b894", BLUE = "#257de0", AMBER = "#f2a600";

// 1〜2系列の月次ラインチャート（ホバー十字線・凡例）
function MultiLine({ yms, series, fmt, h = 180 }: { yms: string[]; series: { name: string; vals: number[]; color: string }[]; fmt: (n: number) => string; h?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = h, padL = 46, padR = 12, padT = 12, padB = 24;
  const all = series.flatMap((s) => s.vals);
  const n = yms.length;
  const max = Math.max(1, ...all), min = Math.min(...all, max);
  const lo = Math.max(0, min - (max - min) * 0.2), hi = max + (max - min) * 0.12 || max * 1.1;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo || 1));
  const ticks = [lo, lo + (hi - lo) / 2, hi];
  return (
    <div>
      {series.length > 1 && (
        <div className="legend" style={{ marginBottom: 6 }}>
          {series.map((s) => <span className="lg" key={s.name}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 640, display: "block" }}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            let best = 0, bd = Infinity;
            for (let i = 0; i < n; i++) { const d = Math.abs(x(i) - px); if (d < bd) { bd = d; best = i; } }
            setHover(best);
          }}>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--line,#e3e7ee)" strokeWidth={1} />
              <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize={10} fill="var(--muted,#8a93a0)">{fmt(t)}</text>
            </g>
          ))}
          {series.map((s) => (
            <g key={s.name}>
              <polyline points={s.vals.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {s.vals.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 3.5 : 2} fill={s.color} />)}
            </g>
          ))}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="var(--muted,#8a93a0)" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />}
          {yms.map((ym, i) => (i % Math.ceil(n / 12) === 0 || i === n - 1) && (
            <text key={ym} x={x(i)} y={H - 7} textAnchor="middle" fontSize={9.5} fill="var(--muted,#8a93a0)">{fmtYm(ym)}</text>
          ))}
        </svg>
      </div>
      {hover != null && (
        <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink2,#5b6472)", display: "flex", gap: 14, flexWrap: "wrap" }}>
          <b>{fmtYm(yms[hover])}</b>
          {series.map((s) => <span key={s.name}>{s.name} <b style={{ color: s.color }}>{fmt(s.vals[hover])}</b></span>)}
        </div>
      )}
    </div>
  );
}

export default function DrinkAttach() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => daView(cd), [cd]);
  const yms = useMemo(() => daYms(view.months), [view]);
  const rows = yms.map((ym) => view.months[ym] as DAMonth);
  const last = rows[rows.length - 1], prev = rows[rows.length - 2];
  const d = (a?: number, b?: number) => (a == null || b == null) ? 0 : +(a - b).toFixed(2);
  const pct = (n: number) => n.toFixed(1) + "%";

  const kpis = [
    { k: "ドリンク比率（直近）", v: last ? pct(last.drinkRatio) : "—", d: d(last?.drinkRatio, prev?.drinkRatio), f: (n: number) => n.toFixed(1) + "pt", c: TEAL, ic: "Wine" },
    { k: "飲料計（＋飲み放題）", v: last ? pct(last.bevRatio) : "—", d: d(last?.bevRatio, prev?.bevRatio), f: (n: number) => n.toFixed(1) + "pt", c: BLUE, ic: "GlassWater" },
    { k: "一人当たり杯数", v: last ? last.cups.toFixed(2) : "—", d: d(last?.cups, prev?.cups), f: (n: number) => n.toFixed(2), c: AMBER, ic: "Beer", s: "杯/人" },
    { k: "ドリンク売上（実額）", v: last ? yen(last.drinkSales) : "—", d: d(last?.drinkSales, prev?.drinkSales), f: (n: number) => yen(Math.abs(n)), c: "#6d8", ic: "Landmark" },
  ];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>ドリンク・アタッチ率</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{DA_PERIOD}・ドリンク構成比と一人当たり杯数</span>
      </div>

      {last && (
        <InsightBar>
          {cd === "all" ? "全社" : "この店舗"}の直近 ドリンク比率は <b>{pct(last.drinkRatio)}</b>、一人当たり <b>{last.cups.toFixed(2)}杯</b>。
          ドリンクは粗利率が高く、1杯の底上げが利益に直結します。
        </InsightBar>
      )}

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 220 }}>
            <option value="all">全社（合算）</option>
            {DA_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name="Info" size={13} />{DA_NOTE}</span>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div className="kpi" key={k.k} style={{ borderTop: `3px solid ${k.c}` }}>
            <div className="k"><Icon name={k.ic} size={13} />{k.k}</div>
            <div className="v" style={{ color: k.c }}>{k.v}<span style={{ fontSize: 12, fontWeight: 400, color: "var(--muted,#8a93a0)" }}>{k.s ? " " + k.s : ""}</span></div>
            {!!prev && <div className="d" style={{ color: k.d >= 0 ? "var(--ok,#15803d)" : "var(--crit,#b91c1c)" }}>前月比 {k.d >= 0 ? "▲" : "▼"} {k.f(Math.abs(k.d))}</div>}
          </div>
        ))}
      </div>

      <div className="card">
        <h3><Icon name="Wine" size={15} />ドリンク売上比率 月次推移（{view.nm}）</h3>
        <MultiLine yms={yms} fmt={(n) => n.toFixed(1) + "%"}
          series={[
            { name: "ドリンク比率", vals: rows.map((r) => r?.drinkRatio ?? 0), color: TEAL },
            { name: "飲料計（＋飲み放題）", vals: rows.map((r) => r?.bevRatio ?? 0), color: BLUE },
          ]} />
      </div>

      <div className="card">
        <h3><Icon name="Beer" size={15} />一人当たり杯数 月次推移</h3>
        <MultiLine yms={yms} fmt={(n) => n.toFixed(2) + " 杯"}
          series={[{ name: "一人当たり杯数", vals: rows.map((r) => r?.cups ?? 0), color: AMBER }]} />
      </div>

      <div className="card">
        <h3><Icon name="TableProperties" size={15} />月次明細</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 520 }}>
            <thead><tr><th>月</th><th style={{ textAlign: "right" }}>ドリンク比率</th><th style={{ textAlign: "right" }}>飲料計</th><th style={{ textAlign: "right" }}>一人杯数</th><th style={{ textAlign: "right" }}>ドリンク売上</th></tr></thead>
            <tbody>
              {yms.slice().reverse().map((ym) => { const r = view.months[ym]; return (
                <tr key={ym}>
                  <td style={{ fontWeight: 600 }}>{fmtYm(ym)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: TEAL }}>{r.drinkRatio.toFixed(1)}%</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.bevRatio.toFixed(1)}%</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.cups.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{yen(r.drinkSales)}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

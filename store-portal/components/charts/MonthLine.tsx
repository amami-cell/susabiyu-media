"use client";
import { useState } from "react";

export interface Series { name: string; vals: number[]; color: string }

// 月次ラインチャート（1〜3系列・ホバー十字線・凡例）。ダークトークン対応。
export default function MonthLine({ labels, series, fmt, h = 180, minZero = false }: {
  labels: string[]; series: Series[]; fmt: (n: number) => string; h?: number; minZero?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = h, padL = 50, padR = 12, padT = 12, padB = 24;
  const all = series.flatMap((s) => s.vals);
  const n = labels.length;
  const maxV = Math.max(1, ...all), minV = minZero ? 0 : Math.min(...all, maxV);
  const lo = minZero ? 0 : Math.max(0, minV - (maxV - minV) * 0.2), hi = maxV + (maxV - minV) * 0.12 || maxV * 1.1;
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
          {labels.map((lb, i) => (i % Math.ceil(n / 12) === 0 || i === n - 1) && (
            <text key={lb + i} x={x(i)} y={H - 7} textAnchor="middle" fontSize={9.5} fill="var(--muted,#8a93a0)">{lb}</text>
          ))}
        </svg>
      </div>
      {hover != null && (
        <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink2,#5b6472)", display: "flex", gap: 14, flexWrap: "wrap" }}>
          <b>{labels[hover]}</b>
          {series.map((s) => <span key={s.name}>{s.name} <b style={{ color: s.color }}>{fmt(s.vals[hover])}</b></span>)}
        </div>
      )}
    </div>
  );
}

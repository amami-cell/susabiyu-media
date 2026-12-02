"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { BM_PERIOD, BM_ROWS, BM_GROUP } from "@/lib/benchmark";

// 人単価(x) × 月商(y) 散布図。全社平均で4象限分割。
export default function Positioning() {
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = 460, padL = 60, padR = 20, padT = 16, padB = 40;
  const rows = BM_ROWS.filter((r) => r.ninTanka > 0 && r.getsusho > 0);
  const xs = rows.map((r) => r.ninTanka), ys = rows.map((r) => r.getsusho);
  const xMax = Math.max(...xs) * 1.08, xMin = Math.min(...xs) * 0.92;
  const yMax = Math.max(...ys) * 1.08, yMin = 0;
  const X = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * (W - padL - padR);
  const Y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);
  const avgX = BM_GROUP.ninTanka, avgY = useMemo(() => Math.round(ys.reduce((a, b) => a + b, 0) / ys.length), [ys]);
  const oku = (n: number) => n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万";
  const quad = (r: { ninTanka: number; getsusho: number }) =>
    r.ninTanka >= avgX ? (r.getsusho >= avgY ? "優等生（高単価×高集客）" : "単価型（高単価×低集客）")
      : (r.getsusho >= avgY ? "集客型（低単価×高集客）" : "要テコ入れ（低単価×低集客）");
  const qColor = (r: { ninTanka: number; getsusho: number }) =>
    r.ninTanka >= avgX ? (r.getsusho >= avgY ? "#00b894" : "#8a5cf6") : (r.getsusho >= avgY ? "#257de0" : "#f47230");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客単価ポジショニング</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{BM_PERIOD}・人単価×月商で全{rows.length}店を4象限マッピング</span>
      </div>
      <div className="card" style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icon name="Info" size={13} />破線=全社平均（客単価¥{avgX.toLocaleString()}／月商¥{oku(avgY)}）。右上=優等生、右下=単価型、左上=集客型、左下=要テコ入れ。
      </div>
      <div className="card">
        <div style={{ overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 640, display: "block" }} onMouseLeave={() => setHover(null)}>
            {/* 象限背景 */}
            <rect x={X(avgX)} y={padT} width={W - padR - X(avgX)} height={Y(avgY) - padT} fill="rgba(0,184,148,.06)" />
            <rect x={X(avgX)} y={Y(avgY)} width={W - padR - X(avgX)} height={H - padB - Y(avgY)} fill="rgba(138,92,246,.06)" />
            <rect x={padL} y={padT} width={X(avgX) - padL} height={Y(avgY) - padT} fill="rgba(37,125,224,.06)" />
            <rect x={padL} y={Y(avgY)} width={X(avgX) - padL} height={H - padB - Y(avgY)} fill="rgba(244,114,48,.06)" />
            {/* 平均線 */}
            <line x1={X(avgX)} x2={X(avgX)} y1={padT} y2={H - padB} stroke="var(--ink2,#5b6472)" strokeDasharray="4 3" opacity={0.5} />
            <line x1={padL} x2={W - padR} y1={Y(avgY)} y2={Y(avgY)} stroke="var(--ink2,#5b6472)" strokeDasharray="4 3" opacity={0.5} />
            {/* 軸 */}
            <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="var(--line,#e3e7ee)" />
            <line x1={padL} x2={padL} y1={padT} y2={H - padB} stroke="var(--line,#e3e7ee)" />
            {[0, 0.5, 1].map((t, i) => { const v = yMin + t * (yMax - yMin); return <text key={i} x={padL - 8} y={Y(v) + 4} textAnchor="end" fontSize={10} fill="var(--muted,#8a93a0)">¥{oku(v)}</text>; })}
            {[xMin, (xMin + xMax) / 2, xMax].map((v, i) => <text key={i} x={X(v)} y={H - padB + 16} textAnchor="middle" fontSize={10} fill="var(--muted,#8a93a0)">¥{Math.round(v).toLocaleString()}</text>)}
            <text x={(padL + W - padR) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--muted,#8a93a0)">客単価（人単価）→</text>
            {/* 点 */}
            {rows.map((r, i) => (
              <g key={r.cd} onMouseEnter={() => setHover(i)} style={{ cursor: "default" }}>
                <circle cx={X(r.ninTanka)} cy={Y(r.getsusho)} r={hover === i ? 8 : 6} fill={qColor(r)} fillOpacity={0.85} stroke="var(--surface,#fff)" strokeWidth={1.5} />
              </g>
            ))}
            {hover != null && (
              <g>
                <text x={X(rows[hover].ninTanka)} y={Y(rows[hover].getsusho) - 12} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink,#1a2230)">{rows[hover].nm}</text>
              </g>
            )}
          </svg>
        </div>
        {hover != null && (
          <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink2,#5b6472)" }}>
            <b>{rows[hover].nm}</b> ／ 客単価 <b>¥{rows[hover].ninTanka.toLocaleString()}</b> ／ 月商 <b>¥{oku(rows[hover].getsusho)}</b> ／ <span style={{ color: qColor(rows[hover]), fontWeight: 700 }}>{quad(rows[hover])}</span>
          </div>
        )}
      </div>
      <div className="card">
        <h3><Icon name="TableProperties" size={15} />象限分類</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 520 }}>
            <thead><tr><th>店舗</th><th style={{ textAlign: "right" }}>客単価</th><th style={{ textAlign: "right" }}>月商</th><th>分類</th></tr></thead>
            <tbody>
              {[...rows].sort((a, b) => b.getsusho - a.getsusho).map((r) => (
                <tr key={r.cd}>
                  <td style={{ fontWeight: 600 }}>{r.nm}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>¥{r.ninTanka.toLocaleString()}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>¥{oku(r.getsusho)}</td>
                  <td><span style={{ color: qColor(r), fontWeight: 600, fontSize: 12 }}>{quad(r)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

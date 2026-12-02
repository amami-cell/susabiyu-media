"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import {
  DT_PERIOD, DT_WD, DT_STORES, getView, matrix, openHours, maxVal, yen, hh,
  type DtMetric,
} from "@/lib/dowtime";

const METRICS: { key: DtMetric; label: string }[] = [
  { key: "kyaku", label: "客数" },
  { key: "uriage", label: "売上" },
];

// 青の逐次ランプ（薄→濃）
function cellBg(t: number) {
  // t: 0..1
  const a = 0.06 + t * 0.94;
  return `rgba(37,125,224,${a.toFixed(3)})`;
}
const cellFg = (t: number) => (t > 0.55 ? "#fff" : "var(--ink,#1a2230)");

export default function DowTime() {
  const [cd, setCd] = useStoreFilter();
  const [metric, setMetric] = useState<DtMetric>("kyaku");
  const view = useMemo(() => getView(cd), [cd]);
  const mat = useMemo(() => matrix(view, metric), [view, metric]);
  const hours = useMemo(() => openHours(mat), [mat]);
  const max = useMemo(() => maxVal(mat), [mat]);
  const [hover, setHover] = useState<{ w: number; h: number } | null>(null);

  // ピーク / 閑散（開店セルのみ）
  const { peak, quiet } = useMemo(() => {
    const cells: { w: number; h: number; v: number }[] = [];
    for (let w = 0; w < 7; w++) for (const h of hours) { const v = mat[w]?.[h] || 0; if (v > 0) cells.push({ w, h, v }); }
    const sorted = [...cells].sort((a, b) => b.v - a.v);
    return { peak: sorted.slice(0, 3), quiet: [...cells].sort((a, b) => a.v - b.v).slice(0, 3) };
  }, [mat, hours]);

  const fmt = (v: number) => metric === "uriage" ? yen(v) : v.toLocaleString();

  return (
    <div className="pg">
      <div className="page-head">
        <h2>曜日 × 時間帯クロス</h2>
        <span className="sp">{DT_PERIOD} · 曜日×時間の1日平均 · 来店パターン</span>
      </div>

      <div className="card" style={{ padding: "12px 14px", marginBottom: 14, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11, color: "var(--ink2,#5b6472)" }}>
          店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 240 }}>
            <option value="all">全社（合算）</option>
            {DT_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <div style={{ display: "flex", gap: 4, paddingBottom: 2 }}>
          {METRICS.map((m) => (
            <button key={m.key} onClick={() => setMetric(m.key)} style={{ fontSize: 12, padding: "6px 12px", borderRadius: 8, cursor: "pointer", border: `1px solid ${metric === m.key ? "#257de0" : "var(--line,#e3e7ee)"}`, background: metric === m.key ? "#257de01a" : "var(--surface,#fff)", color: metric === m.key ? "var(--ink,#1a2230)" : "var(--muted,#8a93a0)", fontWeight: metric === m.key ? 700 : 400 }}>{m.label}</button>
          ))}
        </div>
        <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)", paddingBottom: 6 }}>
          <Icon name="Info" size={13} /> 濃いほど{metric === "kyaku" ? "来店が多い" : "売上が大きい"}
        </div>
      </div>

      {/* ヒートマップ */}
      <div className="card" style={{ padding: "12px 14px", marginBottom: 14, overflowX: "auto" }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>来店ヒートマップ（{view.nm}・{metric === "kyaku" ? "平均客数" : "平均売上"}）</div>
        <div style={{ display: "inline-grid", gridTemplateColumns: `34px repeat(${hours.length}, minmax(26px, 1fr))`, gap: 2, minWidth: 560 }}>
          <div />
          {hours.map((h) => <div key={h} style={{ fontSize: 9, textAlign: "center", color: "var(--muted,#9aa3b0)", paddingBottom: 2 }}>{hh(h)}</div>)}
          {DT_WD.flatMap((wd, w) => [
            <div key={"l" + w} style={{ fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", color: w >= 5 ? (w === 5 ? "#257de0" : "#f47230") : "var(--ink,#1a2230)" }}>{wd}</div>,
            ...hours.map((h) => {
              const v = mat[w]?.[h] || 0;
              const t = v / max;
              const on = hover && hover.w === w && hover.h === h;
              return (
                <div key={w + "-" + h} onMouseEnter={() => setHover({ w, h })} onMouseLeave={() => setHover(null)}
                  title={`${wd} ${hh(h)}時 ${fmt(v)}`}
                  style={{ height: 26, borderRadius: 3, background: v ? cellBg(t) : "var(--surface2,#f1f3f7)", color: cellFg(t), fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", cursor: "default", outline: on ? "2px solid #1a2230" : "none", fontWeight: t > 0.7 ? 700 : 400 }}>
                  {v && t > 0.28 ? (metric === "uriage" ? Math.round(v / 1000) + "k" : v) : ""}
                </div>
              );
            }),
          ])}
        </div>
        {hover && (() => {
          const v = mat[hover.w]?.[hover.h] || 0;
          return <div style={{ marginTop: 10, fontSize: 12, color: "var(--ink2,#5b6472)" }}><b>{DT_WD[hover.w]}曜 {hh(hover.h)}時台</b> ／ {metric === "kyaku" ? "平均客数" : "平均売上"} <b>{fmt(v)}</b></div>;
        })()}
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--muted,#8a93a0)" }}>
          少
          <div style={{ display: "flex", gap: 2 }}>{[0.1, 0.3, 0.5, 0.7, 0.95].map((t) => <span key={t} style={{ width: 22, height: 10, borderRadius: 2, background: cellBg(t) }} />)}</div>
          多 ／ セル値は{metric === "uriage" ? "売上(千円)" : "客数"}
        </div>
      </div>

      {/* ピーク/閑散 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 12 }}>
        <div className="card" style={{ padding: "12px 14px", borderTop: "4px solid #257de0" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🔥 ピーク（繁忙マス）</div>
          {peak.map((c, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0", borderBottom: i < 2 ? "1px solid var(--line,#eef1f5)" : "none" }}>
              <span>{DT_WD[c.w]}曜 {hh(c.h)}時台</span><b>{fmt(c.v)}</b>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: "12px 14px", borderTop: "4px solid #f47230" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>💤 閑散（販促の狙い目）</div>
          {quiet.map((c, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0", borderBottom: i < 2 ? "1px solid var(--line,#eef1f5)" : "none" }}>
              <span>{DT_WD[c.w]}曜 {hh(c.h)}時台</span><b>{fmt(c.v)}</b>
            </div>
          ))}
          <div style={{ fontSize: 10.5, color: "var(--muted,#8a93a0)", marginTop: 6 }}>開店時間帯で来店が少ないマス。平日限定クーポン等の投入候補。</div>
        </div>
      </div>
    </div>
  );
}

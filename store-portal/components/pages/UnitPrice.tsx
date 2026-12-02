"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import {
  UP_PERIOD, UP_NOTE, UP_STORES, upView, upYms, fmtYm, yen, oku,
  type UPMonth,
} from "@/lib/unitprice";

const BLUE = "#257de0", GREEN = "#00b894", AMBER = "#f2a600";

// 月次ラインチャート（単系列・ホバー十字線）
function LineChart({ yms, vals, color, fmt, h = 170 }: { yms: string[]; vals: number[]; color: string; fmt: (n: number) => string; h?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = h, padL = 52, padR = 12, padT = 12, padB = 24;
  const n = vals.length;
  const max = Math.max(1, ...vals), min = Math.min(...vals, max * 0.7);
  const lo = Math.max(0, min - (max - min) * 0.15), hi = max + (max - min) * 0.12 || max * 1.1;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo || 1));
  const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const ticks = [lo, lo + (hi - lo) / 2, hi];
  return (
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
        <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {vals.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 4 : 2.5} fill={color} />)}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke={color} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
          </g>
        )}
        {yms.map((ym, i) => (i % Math.ceil(n / 12) === 0 || i === n - 1) && (
          <text key={ym} x={x(i)} y={H - 7} textAnchor="middle" fontSize={9.5} fill="var(--muted,#8a93a0)">{fmtYm(ym)}</text>
        ))}
      </svg>
      {hover != null && (
        <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink2,#5b6472)" }}>
          <b>{fmtYm(yms[hover])}</b> ／ <b style={{ color }}>{fmt(vals[hover])}</b>
        </div>
      )}
    </div>
  );
}

function MiniTrend({ title, yms, vals, color, fmt, unit }: { title: string; yms: string[]; vals: number[]; color: string; fmt: (n: number) => string; unit: string }) {
  const last = vals[vals.length - 1] ?? 0, prev = vals[vals.length - 2] ?? last;
  const d = last - prev;
  return (
    <div className="card" style={{ flex: 1, minWidth: 260 }}>
      <h3 style={{ marginBottom: 2 }}>{title}</h3>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 24, fontWeight: 800, color }}>{fmt(last)}</span>
        <span style={{ fontSize: 12, color: "var(--muted,#8a93a0)" }}>{unit}</span>
        {!!prev && <span style={{ fontSize: 11, fontWeight: 700, color: d >= 0 ? "var(--ok,#15803d)" : "var(--crit,#b91c1c)" }}>{d >= 0 ? "▲" : "▼"} {fmt(Math.abs(d))}</span>}
      </div>
      <LineChart yms={yms} vals={vals} color={color} fmt={fmt} h={120} />
    </div>
  );
}

export default function UnitPrice() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => upView(cd), [cd]);
  const yms = useMemo(() => upYms(view.months), [view]);
  const rows = yms.map((ym) => view.months[ym] as UPMonth);
  const last = rows[rows.length - 1], prev = rows[rows.length - 2];
  const delta = (a?: number, b?: number) => (a == null || b == null) ? 0 : a - b;
  const nin = yen; const num = (n: number) => n.toLocaleString();

  const kpis = [
    { k: "人単価（直近）", v: last ? nin(last.ninTanka) : "—", d: delta(last?.ninTanka, prev?.ninTanka), f: nin, c: BLUE, ic: "Coins" },
    { k: "一人当たり品数", v: last ? last.perItem.toFixed(2) : "—", d: delta(last?.perItem, prev?.perItem), f: (n: number) => n.toFixed(2), c: GREEN, ic: "Soup", s: "点/人" },
    { k: "一品単価", v: last ? nin(last.itemPrice) : "—", d: delta(last?.itemPrice, prev?.itemPrice), f: nin, c: AMBER, ic: "Tag" },
    { k: "月商（実績・税抜）", v: last ? "¥" + oku(last.sales) : "—", d: delta(last?.sales, prev?.sales), f: (n: number) => "¥" + oku(Math.abs(n)), c: "#6d8", ic: "Landmark" },
  ];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客単価トレンド＆分解</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{UP_PERIOD}・人単価=一人当たり品数×一品単価</span>
      </div>

      {last && (
        <InsightBar>
          {cd === "all" ? "全社" : "この店舗"}の直近 人単価は <b>{nin(last.ninTanka)}</b>
          {prev ? `（前月比 ${delta(last.ninTanka, prev.ninTanka) >= 0 ? "+" : "−"}${nin(Math.abs(delta(last.ninTanka, prev.ninTanka)))}）` : ""}。
          一人当たり <b>{last.perItem.toFixed(2)}点</b> × 一品 <b>{nin(last.itemPrice)}</b> の分解。品数と単価どちらで伸ばすかが施策の分かれ目です。
        </InsightBar>
      )}

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 220 }}>
            <option value="all">全社（合算）</option>
            {UP_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name="Info" size={13} />{UP_NOTE}</span>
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
        <h3><Icon name="Coins" size={15} />人単価 月次推移（{view.nm}）</h3>
        <LineChart yms={yms} vals={rows.map((r) => r?.ninTanka ?? 0)} color={BLUE} fmt={(n) => "¥" + Math.round(n).toLocaleString()} />
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <MiniTrend title="一人当たり品数" yms={yms} vals={rows.map((r) => r?.perItem ?? 0)} color={GREEN} fmt={(n) => n.toFixed(2)} unit="点/人" />
        <MiniTrend title="一品単価" yms={yms} vals={rows.map((r) => r?.itemPrice ?? 0)} color={AMBER} fmt={(n) => "¥" + Math.round(n).toLocaleString()} unit="円/点" />
      </div>

      <div className="card">
        <h3><Icon name="TableProperties" size={15} />月次明細</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 520 }}>
            <thead><tr><th>月</th><th style={{ textAlign: "right" }}>人単価</th><th style={{ textAlign: "right" }}>一人品数</th><th style={{ textAlign: "right" }}>一品単価</th><th style={{ textAlign: "right" }}>月商</th></tr></thead>
            <tbody>
              {yms.slice().reverse().map((ym) => { const r = view.months[ym]; return (
                <tr key={ym}>
                  <td style={{ fontWeight: 600 }}>{fmtYm(ym)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: BLUE }}>{yen(r.ninTanka)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.perItem.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{yen(r.itemPrice)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>¥{oku(r.sales)}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildGrossBridge } from "@/lib/grossBridge";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const sgn = (n: number) => (n >= 0 ? "+" : "−") + man(Math.abs(n));

export default function GrossBridge() {
  const r = useMemo(() => buildGrossBridge(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "kpitree"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (x) => x.name, kFactor: (x) => x.kFactor, tFactor: (x) => x.tFactor,
    cFactor: (x) => x.cFactor, delta: (x) => x.delta,
  }, { text: (x) => x.name });

  // ウォーターフォール段：前年粗利 → +客数 → +客単価 → +原価率 → 今年粗利
  const steps = [
    { label: `${r.prevYear}年 粗利`, type: "base" as const, value: r.grossPrev },
    { label: "客数要因", type: "delta" as const, value: r.kFactor },
    { label: "客単価要因", type: "delta" as const, value: r.tFactor },
    { label: "原価率要因", type: "delta" as const, value: r.cFactor },
    { label: "今年 粗利", type: "base" as const, value: r.grossCur },
  ];
  const maxV = Math.max(r.grossPrev, r.grossCur) * 1.05;
  const H = 240, W = 640, PT = 16, PB = 40, PL = 8, PR = 8;
  const ih = H - PT - PB;
  const bw = (W - PL - PR) / steps.length;
  const yOf = (v: number) => PT + ih - (v / maxV) * ih;
  let running = 0;
  const bars = steps.map((s, i) => {
    let top: number, bot: number, color: string;
    if (s.type === "base") { top = yOf(s.value); bot = yOf(0); running = s.value; color = "var(--blue)"; }
    else {
      const start = running; const end = running + s.value; running = end;
      top = yOf(Math.max(start, end)); bot = yOf(Math.min(start, end));
      color = s.value >= 0 ? "var(--ok)" : "var(--crit)";
    }
    return { s, i, top, bot: Math.max(bot, top + 1), color };
  });

  const exportCsv = () => {
    const head = ["店舗", "客数要因", "客単価要因", "原価率要因", "粗利前年差"];
    const body = r.stores.map((x) => [x.name, Math.round(x.kFactor), Math.round(x.tFactor), Math.round(x.cFactor), Math.round(x.delta)]);
    downloadCsv(`粗利ブリッジ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>粗利ブリッジ（前年→今年）</h2>
        <span className="sp">全社の粗利変化を<b>客数要因・客単価要因・原価率要因</b>に厳密分解（残差なし）。なぜ粗利が増えた／減ったかを一目で。前年実績のある店が対象・客数はアラカルト基準。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2, display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <span><span className="emoji">🌊</span>全社 粗利の要因分解</span>
          <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{man(r.grossPrev)} → {man(r.grossCur)}（</span>
          <span className={r.delta >= 0 ? "fc-up" : "fc-down"} style={{ fontWeight: 700 }}>{sgn(r.delta)}</span>
          <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>）</span>
        </h3>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 760 }} role="img" aria-label={`粗利ブリッジ 前年${man(r.grossPrev)}から今年${man(r.grossCur)}`}>
          <line x1={PL} y1={yOf(0)} x2={W - PR} y2={yOf(0)} stroke="var(--card-bd)" strokeWidth={1} />
          {bars.map(({ s, i, top, bot, color }) => (
            <g key={i}>
              {i > 0 && i < steps.length && <line x1={PL + (i - 1) * bw + bw * 0.78} y1={bars[i - 1].s.type === "base" ? bars[i - 1].top : Math.min(bars[i - 1].top, bars[i - 1].bot)} x2={PL + i * bw + bw * 0.22} y2={s.type === "delta" ? (s.value >= 0 ? bot : top) : top} stroke="var(--trs0)" strokeWidth={1} strokeDasharray="2 2" />}
              <rect x={PL + i * bw + bw * 0.22} y={top} width={bw * 0.56} height={Math.max(2, bot - top)} rx={2} fill={color} opacity={0.9} />
              <text x={PL + i * bw + bw / 2} y={top - 5} textAnchor="middle" fontSize={10} fontWeight={700} fill={s.type === "delta" ? (s.value >= 0 ? "var(--ok)" : "var(--crit)") : "var(--fg)"}>{s.type === "delta" ? sgn(s.value) : man(s.value)}</text>
              <text x={PL + i * bw + bw / 2} y={H - 22} textAnchor="middle" fontSize={10} fill="var(--muted)">{s.label}</text>
            </g>
          ))}
        </svg>
        <div className="roi-note" style={{ marginTop: 4 }}>
          ※ 粗利＝売上×(1−原価率)。客数要因＝(客数差)×前年客単価×前年粗利率／客単価要因＝今年客数×(客単価差)×前年粗利率／原価率要因＝今年売上×(粗利率差)。3要因の和＝粗利前年差（完全分解）。<span style={{ color: "var(--ok)" }}>緑</span>＝粗利押し上げ／<span style={{ color: "var(--crit)" }}>赤</span>＝押し下げ。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏪</span>店舗別 粗利前年差の寄与（マイナス大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 粗利寄与（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="客数要因" k="kFactor" sort={sort} toggle={toggle} /><ThSort label="客単価要因" k="tFactor" sort={sort} toggle={toggle} /><ThSort label="原価率要因" k="cFactor" sort={sort} toggle={toggle} /><ThSort label="粗利前年差" k="delta" sort={sort} toggle={toggle} /></tr></thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd ?? x.name}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="num" style={{ color: x.kFactor >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgn(x.kFactor)}</td>
                  <td className="num" style={{ color: x.tFactor >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgn(x.tFactor)}</td>
                  <td className="num" style={{ color: x.cFactor >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgn(x.cFactor)}</td>
                  <td className="num roi-final" style={{ color: x.delta >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgn(x.delta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 各店の3要因の和＝その店の粗利前年差。マイナス寄与の大きい店＝全社粗利を最も押し下げている店＝優先回復対象。店名クリックでKPI分解ツリーへ。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildKpiCockpit, type KpiMonth } from "@/lib/kpiCockpit";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

type KpiDef = { key: string; label: string; cur: (m: KpiMonth) => number; prev: (m: KpiMonth) => number | null; yoy: (m: KpiMonth) => number | null; fmt: (n: number) => string; lowerBetter?: boolean; isPt?: boolean };

// 月次ミニチャート（当年バー＋前年ライン）
function MiniChart({ months, def }: { months: KpiMonth[]; def: KpiDef }) {
  const W = 520, H = 150, PL = 44, PR = 10, PT = 12, PB = 20;
  const iw = W - PL - PR, ih = H - PT - PB;
  const curV = months.map(def.cur);
  const prevV = months.map((m) => def.prev(m) ?? 0);
  const maxY = Math.max(1, ...curV, ...prevV) * 1.1;
  const bw = iw / months.length;
  const x = (i: number) => PL + i * bw + bw / 2;
  const y = (v: number) => PT + ih - (v / maxY) * ih;
  const prevPts = months.map((m, i) => `${x(i)},${y(def.prev(m) ?? 0)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img" aria-label={`${def.label} 月次推移（当年バー・前年ライン）`}>
      {[0, 0.5, 1].map((f, i) => <line key={i} x1={PL} y1={PT + ih - f * ih} x2={W - PR} y2={PT + ih - f * ih} stroke="var(--trs0)" strokeWidth={1} />)}
      {months.map((m, i) => {
        const v = def.cur(m); const h = (v / maxY) * ih;
        const pv = def.prev(m); const better = pv != null && (def.lowerBetter ? v <= pv : v >= pv);
        return <rect key={i} x={x(i) - bw * 0.3} y={y(v)} width={bw * 0.6} height={Math.max(0, h)} rx={2} fill={better ? "var(--ok)" : "var(--blue)"} opacity={0.85} />;
      })}
      <polyline points={prevPts} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 2" />
      {months.map((m, i) => (def.prev(m) != null ? <circle key={i} cx={x(i)} cy={y(def.prev(m) ?? 0)} r={2} fill="var(--muted)" /> : null))}
      {months.map((m, i) => <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize={9} fill="var(--faint)">{m.m}</text>)}
    </svg>
  );
}

export default function KpiCockpit() {
  const r = useMemo(() => buildKpiCockpit(), []);
  const defs: KpiDef[] = [
    { key: "sales", label: "売上（税抜）", cur: (m) => m.sales, prev: (m) => m.pSales, yoy: (m) => m.yoySales, fmt: man },
    { key: "kyaku", label: "客数（アラカルト基準）", cur: (m) => m.kyaku, prev: (m) => m.pKyaku, yoy: (m) => m.yoyKyaku, fmt: num },
    { key: "tanka", label: "客単価（税抜）", cur: (m) => m.tanka, prev: (m) => m.pTanka, yoy: (m) => m.yoyTanka, fmt: (n) => "¥" + num(n) },
    { key: "cost", label: "原価率", cur: (m) => m.costRate, prev: (m) => m.pCostRate, yoy: (m) => m.costRateDelta, fmt: (n) => n.toFixed(1) + "%", lowerBetter: true, isPt: true },
  ];
  const T = r.totals;
  const periodVal: Record<string, { cur: number; prev: number; yoy: number | null; pt?: boolean }> = {
    sales: { cur: T.sales, prev: T.pSales, yoy: T.pSales > 0 ? (T.sales / T.pSales) * 100 : null },
    kyaku: { cur: T.kyaku, prev: T.pKyaku, yoy: T.pKyaku > 0 ? (T.kyaku / T.pKyaku) * 100 : null },
    tanka: { cur: T.tanka, prev: T.pTanka, yoy: T.pTanka > 0 ? (T.tanka / T.pTanka) * 100 : null },
    cost: { cur: T.costRate, prev: T.pCostRate, yoy: T.pCostRate > 0 ? T.costRate - T.pCostRate : null, pt: true },
  };

  const exportCsv = () => {
    const head = ["月", "売上", "前年売上", "売上前年比", "客数", "前年客数", "客単価", "前年客単価", "原価率", "前年原価率"];
    const body = r.months.map((m) => [m.m, Math.round(m.sales), m.pSales != null ? Math.round(m.pSales) : "", m.yoySales != null ? m.yoySales.toFixed(1) : "", Math.round(m.kyaku), m.pKyaku != null ? Math.round(m.pKyaku) : "", Math.round(m.tanka), m.pTanka != null ? Math.round(m.pTanka) : "", m.costRate.toFixed(1), m.pCostRate != null ? m.pCostRate.toFixed(1) : ""]);
    downloadCsv(`月次全社KPIコックピット_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>月次 全社KPIコックピット</h2>
        <span className="sp">イニシ全店の<b>売上・客数・客単価・原価率</b>の月次推移を前年重ねで一望。全社の調子を時系列で把握。客数はアラカルト基準（店客数の近似）。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="grid2">
        {defs.map((def) => {
          const pv = periodVal[def.key];
          const good = pv.yoy != null && (def.isPt ? (pv.yoy <= 0) : pv.yoy >= 100);
          return (
            <div className="card" key={def.key}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>{def.label}</h3>
                <span style={{ fontSize: 20, fontWeight: 800, color: "var(--fg)" }}>{def.fmt(pv.cur)}</span>
                {pv.yoy != null && (
                  <span className={good ? "fc-up" : "fc-down"} style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {def.isPt ? `前年差 ${pv.yoy >= 0 ? "+" : ""}${pv.yoy.toFixed(1)}pt` : `前年比 ${pv.yoy.toFixed(1)}%`}
                  </span>
                )}
                <span className="muted" style={{ fontSize: 11, marginLeft: "auto" }}>前年 {def.fmt(pv.prev)}</span>
              </div>
              <MiniChart months={r.months} def={def} />
            </div>
          );
        })}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📋</span>月次明細（{r.prevYear}年比）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="月次KPI明細（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th className="rowh">月</th><th>売上</th><th>前年比</th><th>客数</th><th>前年比</th><th>客単価</th><th>前年比</th><th>原価率</th><th>前年差</th></tr></thead>
            <tbody>
              {r.months.map((m) => (
                <tr key={m.m}>
                  <td className="rowh num">{m.m}月</td>
                  <td className="num">{man(m.sales)}</td>
                  <td className="num">{m.yoySales == null ? "—" : <span className={m.yoySales >= 100 ? "fc-up" : "fc-down"}>{m.yoySales.toFixed(0)}%</span>}</td>
                  <td className="num">{num(m.kyaku)}</td>
                  <td className="num">{m.yoyKyaku == null ? "—" : <span className={m.yoyKyaku >= 100 ? "fc-up" : "fc-down"}>{m.yoyKyaku.toFixed(0)}%</span>}</td>
                  <td className="num">¥{num(m.tanka)}</td>
                  <td className="num">{m.yoyTanka == null ? "—" : <span className={m.yoyTanka >= 100 ? "fc-up" : "fc-down"}>{m.yoyTanka.toFixed(0)}%</span>}</td>
                  <td className="num">{m.costRate.toFixed(1)}%</td>
                  <td className="num">{m.costRateDelta == null ? "—" : <span className={m.costRateDelta <= 0 ? "fc-up" : "fc-down"}>{m.costRateDelta >= 0 ? "+" : ""}{m.costRateDelta.toFixed(1)}pt</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ バー＝当年（前年を上回る月は緑）、点線＝前年。原価率は低いほど良いため前年差マイナスが緑。客数・客単価はアラカルト基準の近似です。</div>
      </div>
    </div>
  );
}

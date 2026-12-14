"use client";
import { useEffect, useMemo, useState } from "react";
import { ABC_REAL, ABC_STORES, ABC_PERIOD_LABELS } from "@/lib/abcReal";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const NM = ABC_PERIOD_LABELS.length; // 11

function useMobile() {
  const [m, setM] = useState(false);
  useEffect(() => { const mq = window.matchMedia("(max-width: 700px)"); const on = () => setM(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  return m;
}
function niceNum(range: number, round: boolean) { const exp = Math.floor(Math.log10(range || 1)); const f = range / 10 ** exp; const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10); return nf * 10 ** exp; }
function ticksOf(lo: number, hi: number, n = 5) { const step = niceNum(niceNum(hi - lo, false) / (n - 1), true); const out: number[] = []; for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(6)); return out; }

type MRow = { m: number; sales: number; kyaku: number; cost: number | null; tanka: number | null };
// 店ごとの月次集計（カテゴリ横断）
const SERIES: Record<string, MRow[]> = {};
for (const name of ABC_STORES) {
  const sy = ABC_REAL[name] as unknown as Record<string, { month: number; uriage: number; kyakusu: number; genkaritsu: number }[]>;
  const rows: MRow[] = [];
  for (let m = 1; m <= NM; m++) {
    let u = 0, k = 0, cost = 0;
    for (const key of Object.keys(sy)) {
      const r = sy[key].find((x) => x.month === m);
      if (r && r.uriage > 0) { u += r.uriage; k += r.kyakusu; cost += r.uriage * (r.genkaritsu / 100); }
    }
    rows.push({ m, sales: u, kyaku: k, cost: u > 0 ? (cost / u) * 100 : null, tanka: k > 0 ? u / k : null });
  }
  SERIES[name] = rows;
}

type MetricKey = "sales" | "kyaku" | "cost" | "tanka";
const METS: { key: MetricKey; label: string; get: (d: MRow) => number | null; fmt: (v: number) => string; tick: (v: number) => string; better: "high" | "low" }[] = [
  { key: "sales", label: "売上（税抜）", get: (d) => d.sales, fmt: man, tick: (v) => Math.round(v / 1e4).toLocaleString() + "万", better: "high" },
  { key: "kyaku", label: "客数", get: (d) => d.kyaku, fmt: (v) => v.toLocaleString() + "人", tick: (v) => Math.round(v / 1e3).toLocaleString() + "千", better: "high" },
  { key: "cost", label: "原価率", get: (d) => d.cost, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "low" },
  { key: "tanka", label: "客単価", get: (d) => d.tanka, fmt: yen, tick: (v) => "¥" + Math.round(v).toLocaleString(), better: "high" },
];
const MET = Object.fromEntries(METS.map((m) => [m.key, m])) as Record<MetricKey, (typeof METS)[number]>;

const avg = (a: (number | null)[]) => { const v = a.filter((x): x is number => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

export default function TrendPage() {
  const mobile = useMobile();
  const [store, setStore] = useState(ABC_STORES[0]);
  const [metric, setMetric] = useState<MetricKey>("sales");
  const [hover, setHover] = useState<number | null>(null);

  // 悪化検知：直近3ヶ月(9-11月) vs 前3ヶ月(6-8月)
  const worsened = useMemo(() => {
    type W = { store: string; key: MetricKey; label: string; deltaText: string; sev: number; tier: "crit" | "warn" };
    const out: W[] = [];
    for (const name of ABC_STORES) {
      const s = SERIES[name]; if (!s) continue;
      const recent = (f: (d: MRow) => number | null) => avg(s.slice(8, 11).map(f));
      const base = (f: (d: MRow) => number | null) => avg(s.slice(5, 8).map(f));
      // 売上・客数（下落＝悪化）
      for (const key of ["sales", "kyaku", "tanka"] as MetricKey[]) {
        const g = MET[key].get; const r = recent(g), b = base(g);
        if (r != null && b != null && b > 0) { const chg = ((r - b) / b) * 100; if (chg <= -3) out.push({ store: name, key, label: MET[key].label, deltaText: `${chg.toFixed(1)}%`, sev: -chg, tier: chg <= -8 ? "crit" : "warn" }); }
      }
      // 原価率（上昇＝悪化・ポイント差）
      const rc = recent((d) => d.cost), bc = base((d) => d.cost);
      if (rc != null && bc != null) { const diff = rc - bc; if (diff >= 0.8) out.push({ store: name, key: "cost", label: "原価率", deltaText: `+${diff.toFixed(1)}pt`, sev: diff * 3, tier: diff >= 2 ? "crit" : "warn" }); }
    }
    return out.sort((a, b) => b.sev - a.sev).slice(0, 10);
  }, []);

  const data = SERIES[store] ?? [];
  const mdef = MET[metric];
  const vals = data.map((d) => mdef.get(d));

  // サマリー（最新・前月比・期間平均・直近3 vs 前3）
  const latest = vals[NM - 1], prev = vals[NM - 2];
  const periodAvg = avg(vals);
  const recent3 = avg(vals.slice(8, 11)), base3 = avg(vals.slice(5, 8));
  const momText = latest != null && prev != null && prev !== 0 ? `${((latest - prev) / prev * 100).toFixed(1)}%` : "—";
  const trendText = recent3 != null && base3 != null && base3 !== 0 ? (metric === "cost" ? `${(recent3 - base3 >= 0 ? "+" : "") + (recent3 - base3).toFixed(1)}pt` : `${((recent3 - base3) / base3 * 100).toFixed(1)}%`) : "—";
  const good = (chg: number) => mdef.better === "high" ? chg >= 0 : chg <= 0;
  const momGood = latest != null && prev != null ? good(latest - prev) : true;

  // SVG
  const W = mobile ? 480 : 920, H = mobile ? 360 : 340, M = mobile ? { t: 18, r: 18, b: 40, l: 54 } : { t: 20, r: 24, b: 40, l: 64 };
  const PW = W - M.l - M.r, PH = H - M.t - M.b;
  const nums = vals.filter((v): v is number => v != null);
  const dmin = nums.length ? Math.min(...nums) : 0, dmax = nums.length ? Math.max(...nums) : 1;
  const pad = (dmax - dmin) * 0.12 || 1;
  let lo = dmin - pad; const hi = dmax + pad; if (dmin >= 0) lo = Math.max(0, lo);
  const tk = ticksOf(lo, hi, mobile ? 4 : 5);
  const domLo = Math.min(tk[0], lo), domHi = Math.max(tk[tk.length - 1], hi);
  const x = (i: number) => M.l + (NM === 1 ? 0.5 : i / (NM - 1)) * PW;
  const y = (v: number) => M.t + (1 - (v - domLo) / (domHi - domLo)) * PH;
  const pts = data.map((d, i) => ({ i, v: mdef.get(d) })).filter((p): p is { i: number; v: number } => p.v != null);
  const path = pts.map((p, j) => `${j ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const avgY = periodAvg != null ? y(periodAvg) : null;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗トレンド</h2>
        <span className="sp">イニシエート全{ABC_STORES.length}店の月次推移（1〜11月・FW実データ・税抜）と悪化検知</span>
      </div>

      {/* 悪化検知 */}
      <div className="card tr-alert">
        <div className="tr-alert-h">⚠️ 直近で悪化した店・指標（9〜11月 vs 6〜8月）</div>
        {worsened.length ? (
          <div className="tr-alert-grid">
            {worsened.map((w, i) => (
              <button key={i} className={`tr-alert-item tr-${w.tier}`} onClick={() => { setStore(w.store); setMetric(w.key); }}>
                <span className="tr-ai-dot" />
                <span className="tr-ai-l">{w.store.replace(/[\s　]/g, " ")}<small>{w.label}</small></span>
                <span className="tr-ai-v">{w.deltaText}</span>
              </button>
            ))}
          </div>
        ) : <div className="muted" style={{ fontSize: 12 }}>直近で明確に悪化した指標はありません。</div>}
      </div>

      {/* 推移チャート */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 12, flexWrap: "wrap" }}>
          <label className="abc-field"><span>店舗</span>
            <select value={store} onChange={(e) => setStore(e.target.value)}>{ABC_STORES.map((s) => <option key={s} value={s}>{s.replace(/[\s　]/g, " ")}</option>)}</select>
          </label>
          <label className="abc-field"><span>指標</span>
            <select value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>{METS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
          </label>
        </div>

        <div className="tr-stats">
          <div className="tr-stat"><div className="k">最新（11月）</div><div className="v">{latest != null ? mdef.fmt(latest) : "—"}</div></div>
          <div className="tr-stat"><div className="k">前月比</div><div className="v" style={{ color: latest != null && prev != null ? (momGood ? "var(--ok)" : "var(--crit)") : undefined }}>{momText}</div></div>
          <div className="tr-stat"><div className="k">期間平均</div><div className="v">{periodAvg != null ? mdef.fmt(periodAvg) : "—"}</div></div>
          <div className="tr-stat"><div className="k">直近3ヶ月 vs 前3ヶ月</div><div className="v" style={{ color: recent3 != null && base3 != null ? (good((recent3 - base3) * (metric === "cost" ? 1 : 1)) ? "var(--ok)" : "var(--crit)") : undefined }}>{trendText}</div></div>
        </div>

        <div className="tr-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} className={`tr-svg${mobile ? " tr-m" : ""}`} role="img" aria-label={`${store} ${mdef.label}の月次推移`}>
            {tk.filter((t) => y(t) >= M.t - 1 && y(t) <= M.t + PH + 1).map((t) => <line key={"g" + t} x1={M.l} y1={y(t)} x2={M.l + PW} y2={y(t)} className="tr-grid" />)}
            {tk.filter((t) => y(t) >= M.t - 1 && y(t) <= M.t + PH + 1).map((t) => <text key={"t" + t} x={M.l - 8} y={y(t) + 4} className="tr-tick" textAnchor="end">{mdef.tick(t)}</text>)}
            {data.map((d, i) => (i % (mobile ? 2 : 1) === 0 ? <text key={"x" + i} x={x(i)} y={M.t + PH + 20} className="tr-tick" textAnchor="middle">{ABC_PERIOD_LABELS[i]}</text> : null))}
            {avgY != null && <><line x1={M.l} y1={avgY} x2={M.l + PW} y2={avgY} className="tr-avg" /><text x={M.l + PW} y={avgY - 4} className="tr-avg-l" textAnchor="end">平均</text></>}
            {hover != null && pts.find((p) => p.i === hover) && <line x1={x(hover)} y1={M.t} x2={x(hover)} y2={M.t + PH} className="tr-cross" />}
            <path d={path} className="tr-line" fill="none" />
            {pts.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={hover === p.i ? 5 : 3.2} className="tr-pt" />)}
            {/* 最新点ラベル */}
            {pts.length > 0 && (() => { const last = pts[pts.length - 1]; return <text x={x(last.i)} y={y(last.v) - 9} className="tr-lastlabel" textAnchor="end">{mdef.fmt(last.v)}</text>; })()}
            {/* ヒット領域 */}
            {data.map((d, i) => <rect key={"h" + i} x={x(i) - PW / (NM - 1) / 2} y={M.t} width={PW / (NM - 1)} height={PH} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />)}
          </svg>
          {hover != null && MET[metric].get(data[hover]) != null && (
            <div className="tr-tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(MET[metric].get(data[hover])!) / H) * 100}%` }}>
              <div className="tr-tip-h">{ABC_PERIOD_LABELS[hover]}</div>
              <div className="tr-tip-v">{mdef.fmt(MET[metric].get(data[hover])!)}</div>
              {hover > 0 && MET[metric].get(data[hover - 1]) != null && (() => {
                const cur = MET[metric].get(data[hover])!, pv = MET[metric].get(data[hover - 1])!;
                const ch = pv !== 0 ? (cur - pv) / pv * 100 : 0;
                return <div className="tr-tip-s" style={{ color: good(cur - pv) ? "var(--ok)" : "var(--crit)" }}>前月比 {ch >= 0 ? "+" : ""}{ch.toFixed(1)}%</div>;
              })()}
            </div>
          )}
        </div>
        <div className="tr-note">※ ABC実データ（税抜・メニュー名ベースの近似）を店単位に月次集計。原価率は売上加重平均。12月は未到来のため対象外。</div>
      </div>
    </div>
  );
}

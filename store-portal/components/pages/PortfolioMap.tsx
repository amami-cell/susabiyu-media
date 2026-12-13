"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS, type FwSnapshot } from "@/lib/fwSnapshots";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { computeRoi, DEFAULT_ROI, latestPromoMonth, type RoiState } from "@/lib/roi";
import type { CouponPromo as CP } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const PROMO_MONTH = latestPromoMonth();

const W = 920, H = 560, M = { t: 24, r: 24, b: 52, l: 64 };
const PW = W - M.l - M.r, PH = H - M.t - M.b;

function tankaColor(t: number): string {
  const c1 = [147, 197, 253], c2 = [30, 58, 138];
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t), g = Math.round(c1[1] + (c2[1] - c1[1]) * t), b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
function niceNum(range: number, round: boolean) { const exp = Math.floor(Math.log10(range || 1)); const f = range / 10 ** exp; const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10); return nf * 10 ** exp; }
function ticksOf(lo: number, hi: number, n = 5) { const step = niceNum(niceNum(hi - lo, false) / (n - 1), true); const out: number[] = []; for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(6)); return out; }

type Metric = { key: string; label: string; get: (sn: FwSnapshot) => number | null; fmt: (v: number) => string; tick: (v: number) => string; better: "high" | "low"; ref: "r100" | "median" };
const METRICS: Metric[] = [
  { key: "growth", label: "前年比 売上（成長率）", get: (s) => s.yoySales, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "high", ref: "r100" },
  { key: "growthK", label: "前年比 客数", get: (s) => s.yoyKyaku, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "high", ref: "r100" },
  { key: "cost", label: "原価率", get: (s) => s.costRate, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "low", ref: "median" },
  { key: "margin", label: "粗利率", get: (s) => 100 - s.costRate, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "high", ref: "median" },
  { key: "month", label: "月商（規模）", get: (s) => s.salesTaxIncl / 11, fmt: (v) => man(v), tick: (v) => Math.round(v / 1e4).toLocaleString() + "万", better: "high", ref: "median" },
  { key: "tanka", label: "客単価", get: (s) => s.kyakutanka, fmt: (v) => yen(v), tick: (v) => "¥" + Math.round(v).toLocaleString(), better: "high", ref: "median" },
  { key: "kyaku", label: "客数", get: (s) => s.kyaku, fmt: (v) => v.toLocaleString() + "人", tick: (v) => Math.round(v / 1e4) + "万", better: "high", ref: "median" },
];
const MET = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<string, Metric>;
const SIZE_METS = METRICS.filter((m) => ["month", "kyaku", "tanka"].includes(m.key));

type Pt = { cd: string; name: string; ini: boolean; sn: FwSnapshot; roi: RoiState | null };

export default function PortfolioMap() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CP[];
  const [xKey, setXKey] = useState("growth");
  const [yKey, setYKey] = useState("cost");
  const [sizeKey, setSizeKey] = useState("month");
  const [hi, setHi] = useState<"none" | "decline" | "cost" | "roi">("none");
  const [hover, setHover] = useState<{ p: Pt; px: number; py: number } | null>(null);

  const roiByCd = useMemo(() => {
    const m: Record<string, RoiState> = {};
    for (const r of coupons) {
      const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
      const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
      const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI);
      if (res) m[r.cd] = res.state;
    }
    return m;
  }, [coupons]);

  const pts = useMemo<Pt[]>(() => {
    const arr: Pt[] = [];
    for (const s of FW_STORES) {
      const sn = FW_SNAPSHOTS[s.cd];
      if (!sn || sn.salesTaxIncl < 3e7 || !sn.costRate) continue;
      if (sn.yoySales == null || sn.yoySales < 50 || sn.yoySales > 160) continue;
      arr.push({ cd: s.cd, name: s.name, ini: s.ini, sn, roi: roiByCd[s.cd] ?? null });
    }
    return arr;
  }, [roiByCd]);

  const xM = MET[xKey], yM = MET[yKey], sizeM = MET[sizeKey];

  const sc = useMemo(() => {
    if (!pts.length) return null;
    const axis = (metric: Metric) => {
      const vals = pts.map((p) => metric.get(p.sn)!).filter((v) => v != null);
      const dmin = Math.min(...vals), dmax = Math.max(...vals), pad = (dmax - dmin) * 0.08 || 1;
      const refVal = metric.ref === "r100" ? 100 : median(vals);
      let lo = Math.min(dmin - pad, refVal); const hi = Math.max(dmax + pad, refVal);
      if (dmin >= 0) lo = Math.max(0, lo); // 非負指標は0未満の目盛を出さない
      const tk = ticksOf(lo, hi, 5);
      const domLo = Math.min(tk[0], lo), domHi = Math.max(tk[tk.length - 1], hi);
      return { domLo, domHi, tk, refVal, metric };
    };
    const ax = axis(xM), ay = axis(yM);
    const x = (v: number) => { const t = (v - ax.domLo) / (ax.domHi - ax.domLo); return M.l + (xM.better === "high" ? t : 1 - t) * PW; };
    const y = (v: number) => { const t = (v - ay.domLo) / (ay.domHi - ay.domLo); return M.t + (yM.better === "high" ? 1 - t : t) * PH; };
    const sVals = pts.map((p) => sizeM.get(p.sn)!), sMax = Math.max(...sVals);
    const r = (v: number) => 6 + Math.sqrt(Math.max(v, 0) / sMax) * 24;
    const tVals = pts.map((p) => p.sn.kyakutanka), tMin = Math.min(...tVals), tMax = Math.max(...tVals);
    const tcol = (t: number) => tankaColor(tMax > tMin ? (t - tMin) / (tMax - tMin) : 0.5);
    return { ax, ay, x, y, r, tMin, tMax, tcol };
  }, [pts, xM, yM, sizeM]);

  const isHi = (p: Pt) => hi === "none" ? true : hi === "decline" ? (p.sn.yoySales ?? 100) < 100 : hi === "cost" ? p.sn.costRate >= 32 : (p.roi === "warn" || p.roi === "stop");
  const hiCount = useMemo(() => hi === "none" ? 0 : pts.filter(isHi).length, [pts, hi]);

  if (!sc) return <div className="pg"><div className="page-head"><h2>店舗ポートフォリオ</h2></div><p className="muted">対象データがありません。</p></div>;

  const xr = sc.x(sc.ax.refVal), yr = sc.y(sc.ay.refVal);
  const xDir = xM.better === "high" ? "高い" : "低い", yDir = yM.better === "high" ? "高い" : "低い";

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗ポートフォリオ</h2>
        <span className="sp">全{pts.length}店を2指標で一望。軸は切替可・色＝客単価・大きさ＝{sizeM.label}。クリックで店舗360°へ</span>
      </div>

      <div className="abc-toolbar" style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <label className="abc-field"><span>横軸（X）</span>
          <select value={xKey} onChange={(e) => setXKey(e.target.value)}>{METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
        </label>
        <label className="abc-field"><span>縦軸（Y）</span>
          <select value={yKey} onChange={(e) => setYKey(e.target.value)}>{METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
        </label>
        <label className="abc-field"><span>大きさ</span>
          <select value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>{SIZE_METS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
        </label>
        <label className="abc-field"><span>強調</span>
          <select value={hi} onChange={(e) => setHi(e.target.value as typeof hi)}>
            <option value="none">強調なし（全店）</option>
            <option value="decline">前年割れの店</option>
            <option value="cost">原価率が高い店（32%以上）</option>
            <option value="roi">販促ROIが赤字・止めるべき</option>
          </select>
        </label>
        {hi !== "none" && <span className="muted" style={{ fontSize: 12, alignSelf: "center" }}>該当 {hiCount}/{pts.length}店</span>}
      </div>

      <div className="card pf-card">
        <div className="pf-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} className="pf-svg" role="img" aria-label="店舗ポートフォリオ散布図">
            <rect x={M.l} y={M.t} width={xr - M.l} height={yr - M.t} className="pf-q pf-q-good" />
            <rect x={xr} y={M.t} width={M.l + PW - xr} height={yr - M.t} className="pf-q pf-q-star" />
            <rect x={M.l} y={yr} width={xr - M.l} height={M.t + PH - yr} className="pf-q pf-q-bad" />
            <rect x={xr} y={yr} width={M.l + PW - xr} height={M.t + PH - yr} className="pf-q pf-q-watch" />
            {sc.ax.tk.filter((g) => sc.x(g) >= M.l - 1 && sc.x(g) <= M.l + PW + 1).map((g) => <line key={"gx" + g} x1={sc.x(g)} y1={M.t} x2={sc.x(g)} y2={M.t + PH} className="pf-grid" />)}
            {sc.ay.tk.filter((c) => sc.y(c) >= M.t - 1 && sc.y(c) <= M.t + PH + 1).map((c) => <line key={"gy" + c} x1={M.l} y1={sc.y(c)} x2={M.l + PW} y2={sc.y(c)} className="pf-grid" />)}
            <line x1={xr} y1={M.t} x2={xr} y2={M.t + PH} className="pf-ref" />
            <line x1={M.l} y1={yr} x2={M.l + PW} y2={yr} className="pf-ref" />
            <text x={M.l + PW - 8} y={M.t + 16} className="pf-qlabel" textAnchor="end">◎ 両指標が良い</text>
            <text x={M.l + 8} y={M.t + PH - 8} className="pf-qlabel">⚠ 両指標が要対策</text>
            {sc.ax.tk.filter((g) => sc.x(g) >= M.l - 1 && sc.x(g) <= M.l + PW + 1).map((g) => <text key={"tx" + g} x={sc.x(g)} y={M.t + PH + 20} className="pf-tick" textAnchor="middle">{xM.tick(g)}</text>)}
            {sc.ay.tk.filter((c) => sc.y(c) >= M.t - 1 && sc.y(c) <= M.t + PH + 1).map((c) => <text key={"ty" + c} x={M.l - 8} y={sc.y(c) + 4} className="pf-tick" textAnchor="end">{yM.tick(c)}</text>)}
            <text x={M.l + PW / 2} y={H - 6} className="pf-axis" textAnchor="middle">{xM.label} → 右ほど{xDir}（良い方向）</text>
            <text transform={`translate(16 ${M.t + PH / 2}) rotate(-90)`} className="pf-axis" textAnchor="middle">{yM.label} → 上ほど{yDir}（良い方向）</text>
            {pts.map((p) => {
              const on = isHi(p);
              return (
                <circle key={p.cd} cx={sc.x(xM.get(p.sn)!)} cy={sc.y(yM.get(p.sn)!)} r={sc.r(sizeM.get(p.sn)!)}
                  fill={sc.tcol(p.sn.kyakutanka)} className={`pf-dot${on ? " on" : " off"}${hi !== "none" && on ? " ring" : ""}`}
                  onMouseEnter={() => setHover({ p, px: sc.x(xM.get(p.sn)!), py: sc.y(yM.get(p.sn)!) })}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: p.cd }))} />
              );
            })}
          </svg>
          {hover && (
            <div className="pf-tip" style={{ left: `${(hover.px / W) * 100}%`, top: `${(hover.py / H) * 100}%` }}>
              <div className="pf-tip-h">{hover.p.name}{hover.p.ini ? "" : "（グループ）"}</div>
              <div className="pf-tip-r"><span>前年比</span><b>売上 {hover.p.sn.yoySales?.toFixed(0) ?? "—"}%・客数 {hover.p.sn.yoyKyaku != null ? hover.p.sn.yoyKyaku.toFixed(0) + "%" : "—"}</b></div>
              <div className="pf-tip-r"><span>原価率</span><b>{hover.p.sn.costRate.toFixed(1)}%</b></div>
              <div className="pf-tip-r"><span>月商</span><b>{man(hover.p.sn.salesTaxIncl / 11)}</b></div>
              <div className="pf-tip-r"><span>客単価</span><b>{yen(hover.p.sn.kyakutanka)}</b></div>
              <div className="pf-tip-r"><span>販促ROI</span><b>{hover.p.roi ? (hover.p.roi === "good" ? "黒字" : hover.p.roi === "warn" ? "赤字" : "止めるべき") : "対象外"}</b></div>
              <div className="pf-tip-go">クリックで360°を開く</div>
            </div>
          )}
        </div>

        <div className="pf-legend">
          <div className="pf-leg-item">
            <span className="pf-leg-t">客単価（色）</span>
            <span className="pf-ramp" /><span className="pf-leg-s">{yen(sc.tMin)}</span><span className="pf-leg-s">→</span><span className="pf-leg-s">{yen(sc.tMax)}</span>
          </div>
          <div className="pf-leg-item">
            <span className="pf-leg-t">{sizeM.label}（大きさ）</span>
            <svg width="78" height="26" aria-hidden><circle cx="12" cy="13" r="6" className="pf-leg-dot" /><circle cx="52" cy="13" r="12" className="pf-leg-dot" /></svg>
            <span className="pf-leg-s">小 → 大</span>
          </div>
          <div className="pf-leg-item"><span className="pf-leg-s">※ 各軸は「良い方向＝右／上」に自動で向き付け。稼働店・前年比50〜160%の実データのみ。原価率は業態により水準差あり。</span></div>
        </div>
      </div>
    </div>
  );
}

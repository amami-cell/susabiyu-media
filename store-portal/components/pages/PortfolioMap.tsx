"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { computeRoi, DEFAULT_ROI, latestPromoMonth, type RoiState } from "@/lib/roi";
import type { CouponPromo as CP } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const PROMO_MONTH = latestPromoMonth();

// SVGジオメトリ
const W = 920, H = 560, M = { t: 24, r: 24, b: 52, l: 60 };
const PW = W - M.l - M.r, PH = H - M.t - M.b;

// 客単価の逐次カラーランプ（単一色相・明→暗。CVD安全）
function tankaColor(t: number): string {
  const c1 = [147, 197, 253], c2 = [30, 58, 138]; // #93c5fd -> #1e3a8a
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t), g = Math.round(c1[1] + (c2[1] - c1[1]) * t), b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

type Pt = { cd: string; name: string; ini: boolean; growth: number; cost: number; sales: number; month: number; tanka: number; kyaku: number; yoyK: number | null; roi: RoiState | null };

export default function PortfolioMap() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CP[];
  const [hi, setHi] = useState<"none" | "decline" | "cost" | "roi">("none");
  const [hover, setHover] = useState<{ p: Pt; x: number; y: number } | null>(null);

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
      if (sn.yoySales == null || sn.yoySales < 50 || sn.yoySales > 160) continue; // 前年データ無し等の外れ値除外
      arr.push({ cd: s.cd, name: s.name, ini: s.ini, growth: sn.yoySales, cost: sn.costRate, sales: sn.salesTaxIncl, month: sn.salesTaxIncl / 11, tanka: sn.kyakutanka, kyaku: sn.kyaku, yoyK: sn.yoyKyaku, roi: roiByCd[s.cd] ?? null });
    }
    return arr;
  }, [roiByCd]);

  const sc = useMemo(() => {
    if (!pts.length) return null;
    const gs = pts.map((p) => p.growth), cs = pts.map((p) => p.cost), ts = pts.map((p) => p.tanka), ss = pts.map((p) => p.sales);
    const gMin = Math.min(90, Math.floor(Math.min(...gs) / 5) * 5), gMax = Math.max(115, Math.ceil(Math.max(...gs) / 5) * 5);
    const cMin = Math.floor(Math.min(...cs) / 2) * 2 - 1, cMax = Math.ceil(Math.max(...cs) / 2) * 2 + 1;
    const tMin = Math.min(...ts), tMax = Math.max(...ts), sMax = Math.max(...ss);
    const cMed = median(cs);
    const x = (g: number) => M.l + ((g - gMin) / (gMax - gMin)) * PW;
    const y = (c: number) => M.t + ((c - cMin) / (cMax - cMin)) * PH; // 高原価=下（上=低原価=良い）
    const r = (s: number) => 6 + Math.sqrt(s / sMax) * 24;
    const tcol = (t: number) => tankaColor(tMax > tMin ? (t - tMin) / (tMax - tMin) : 0.5);
    return { gMin, gMax, cMin, cMax, tMin, tMax, cMed, x, y, r, tcol };
  }, [pts]);

  const isHi = (p: Pt) => hi === "none" ? true : hi === "decline" ? p.growth < 100 : hi === "cost" ? p.cost >= 32 : (p.roi === "warn" || p.roi === "stop");
  const hiCount = useMemo(() => hi === "none" ? 0 : pts.filter(isHi).length, [pts, hi]);

  if (!sc) return <div className="pg"><div className="page-head"><h2>店舗ポートフォリオ</h2></div><p className="muted">対象データがありません。</p></div>;

  const xTicks: number[] = []; for (let g = Math.ceil(sc.gMin / 10) * 10; g <= sc.gMax; g += 10) xTicks.push(g);
  const yTicks: number[] = []; for (let c = Math.ceil(sc.cMin / 5) * 5; c <= sc.cMax; c += 5) yTicks.push(c);
  const x100 = sc.x(100), yMed = sc.y(sc.cMed);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗ポートフォリオ</h2>
        <span className="sp">全{pts.length}店を「成長率 × 原価率」で一望（バブル＝月商規模・色＝客単価）。クリックで店舗360°へ</span>
      </div>

      <div className="abc-toolbar" style={{ marginBottom: 12 }}>
        <label className="abc-field">
          <span>強調</span>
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
            {/* 象限の背景 */}
            <rect x={M.l} y={M.t} width={x100 - M.l} height={yMed - M.t} className="pf-q pf-q-good" />
            <rect x={x100} y={M.t} width={M.l + PW - x100} height={yMed - M.t} className="pf-q pf-q-star" />
            <rect x={M.l} y={yMed} width={x100 - M.l} height={M.t + PH - yMed} className="pf-q pf-q-bad" />
            <rect x={x100} y={yMed} width={M.l + PW - x100} height={M.t + PH - yMed} className="pf-q pf-q-watch" />
            {/* グリッド */}
            {xTicks.map((g) => <line key={"gx" + g} x1={sc.x(g)} y1={M.t} x2={sc.x(g)} y2={M.t + PH} className="pf-grid" />)}
            {yTicks.map((c) => <line key={"gy" + c} x1={M.l} y1={sc.y(c)} x2={M.l + PW} y2={sc.y(c)} className="pf-grid" />)}
            {/* 基準線 */}
            <line x1={x100} y1={M.t} x2={x100} y2={M.t + PH} className="pf-ref" />
            <line x1={M.l} y1={yMed} x2={M.l + PW} y2={yMed} className="pf-ref" />
            {/* 象限ラベル */}
            <text x={M.l + 8} y={M.t + 16} className="pf-qlabel">前年割れ×低原価：集客課題</text>
            <text x={M.l + PW - 8} y={M.t + 16} className="pf-qlabel" textAnchor="end">成長×低原価：優等生</text>
            <text x={M.l + 8} y={M.t + PH - 8} className="pf-qlabel">前年割れ×高原価：要対策</text>
            <text x={M.l + PW - 8} y={M.t + PH - 8} className="pf-qlabel" textAnchor="end">成長×高原価：原価改善余地</text>
            {/* 軸 */}
            {xTicks.map((g) => <text key={"tx" + g} x={sc.x(g)} y={M.t + PH + 20} className="pf-tick" textAnchor="middle">{g}%</text>)}
            {yTicks.map((c) => <text key={"ty" + c} x={M.l - 8} y={sc.y(c) + 4} className="pf-tick" textAnchor="end">{c}%</text>)}
            <text x={M.l + PW / 2} y={H - 6} className="pf-axis" textAnchor="middle">前年比 売上（成長率）→ 右ほど伸びている</text>
            <text transform={`translate(16 ${M.t + PH / 2}) rotate(-90)`} className="pf-axis" textAnchor="middle">原価率 → 下ほど高い（利益圧迫）</text>
            {/* バブル */}
            {pts.map((p) => {
              const on = isHi(p);
              return (
                <circle key={p.cd} cx={sc.x(p.growth)} cy={sc.y(p.cost)} r={sc.r(p.sales)}
                  fill={sc.tcol(p.tanka)} className={`pf-dot${on ? " on" : " off"}${hi !== "none" && on ? " ring" : ""}`}
                  onMouseEnter={() => setHover({ p, x: sc.x(p.growth), y: sc.y(p.cost) })}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: p.cd }))} />
              );
            })}
          </svg>
          {hover && (
            <div className="pf-tip" style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%` }}>
              <div className="pf-tip-h">{hover.p.name}{hover.p.ini ? "" : "（グループ）"}</div>
              <div className="pf-tip-r"><span>前年比</span><b>売上 {hover.p.growth.toFixed(0)}%・客数 {hover.p.yoyK != null ? hover.p.yoyK.toFixed(0) + "%" : "—"}</b></div>
              <div className="pf-tip-r"><span>原価率</span><b>{hover.p.cost.toFixed(1)}%</b></div>
              <div className="pf-tip-r"><span>月商</span><b>{man(hover.p.month)}</b></div>
              <div className="pf-tip-r"><span>客単価</span><b>{yen(hover.p.tanka)}</b></div>
              <div className="pf-tip-r"><span>販促ROI</span><b>{hover.p.roi ? (hover.p.roi === "good" ? "黒字" : hover.p.roi === "warn" ? "赤字" : "止めるべき") : "対象外"}</b></div>
              <div className="pf-tip-go">クリックで360°を開く</div>
            </div>
          )}
        </div>

        {/* 凡例 */}
        <div className="pf-legend">
          <div className="pf-leg-item">
            <span className="pf-leg-t">客単価（色）</span>
            <span className="pf-ramp" /><span className="pf-leg-s">{yen(sc.tMin)}</span><span className="pf-leg-s">→</span><span className="pf-leg-s">{yen(sc.tMax)}</span>
          </div>
          <div className="pf-leg-item">
            <span className="pf-leg-t">月商（大きさ）</span>
            <svg width="78" height="26" aria-hidden><circle cx="12" cy="13" r="6" className="pf-leg-dot" /><circle cx="52" cy="13" r="12" className="pf-leg-dot" /></svg>
            <span className="pf-leg-s">小 → 大</span>
          </div>
          <div className="pf-leg-item"><span className="pf-leg-s">※ 稼働店（月商一定以上）・前年比50〜160%の実データのみ。原価率は業態により水準差あり。</span></div>
        </div>
      </div>
    </div>
  );
}

// 販促予算配分。守り(客数奪還)×攻め(規模インパクト)をスコア折衷し、
// 媒体クーポン予算を店舗へ配分提案。予算未指定なら現状の媒体費合計を既定予算にする。
// 実配布ROIの予測ではなく、優先度ベースの配分ガイド（重みは透明・調整可能）。
import { buildDiscountAnalysis } from "@/lib/discountAnalysis";
import { computeYoyRows } from "@/lib/yoyBreak";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";

// 守り（弱った店＝客数で落ちた店を優先）
const W_DEF = { kyakuGap: 0.45, kLoss: 0.4, lowInvest: 0.15 };
// 攻め（規模×勢い＝同じ%改善でも効く店）
const W_OFF = { size: 0.7, momentum: 0.3 };
const FLOOR_KEEP = 0.25; // 現状媒体費の25%は下限として残す
const CAP_SHARE = 0.12;  // 1店あたり総予算の12%を上限

export type BaRow = {
  cd: string; name: string; ini: boolean;
  sales: number; yoyKyaku: number | null; yoySales: number | null; kFactor: number;
  mediaRate: number; curMedia: number;
  defense: number; offense: number; score: number;
  alloc: number; delta: number; deltaPct: number | null; tags: string[];
};
export type BaResult = {
  rows: BaRow[]; n: number;
  curTotal: number; budget: number; alpha: number;
  upCount: number; downCount: number;
};

const norm = (x: number, max: number) => (max > 0 ? Math.max(0, x) / max : 0);

// 予算を [lo, hi] の範囲でスコア加重に配分（ウォーターフィル）
function allocate(w: number[], budget: number, lo: number[], hi: number[]): number[] {
  const n = w.length;
  const sumLo = lo.reduce((a, b) => a + b, 0);
  if (budget <= sumLo) { const s = sumLo || 1; return lo.map((x) => budget * x / s); }
  const alloc = lo.slice();
  const active = alloc.map((a, i) => a < hi[i] - 1e-9);
  let remaining = budget - sumLo;
  for (let iter = 0; iter < 200 && remaining > 1; iter++) {
    let W = 0; for (let i = 0; i < n; i++) if (active[i]) W += w[i];
    if (W <= 1e-12) { // スコア無し→残りを余地のある店へ均等
      const idx = []; for (let i = 0; i < n; i++) if (active[i]) idx.push(i);
      if (!idx.length) break;
      for (const i of idx) { const add = Math.min(remaining / idx.length, hi[i] - alloc[i]); alloc[i] += add; remaining -= add; }
      break;
    }
    let used = 0, capped = false;
    for (let i = 0; i < n; i++) if (active[i]) {
      const add = remaining * w[i] / W, room = hi[i] - alloc[i];
      if (add >= room) { alloc[i] = hi[i]; active[i] = false; used += room; capped = true; }
      else { alloc[i] += add; used += add; }
    }
    remaining -= used;
    if (!capped) break;
  }
  return alloc;
}

export function buildBudgetAlloc(opts: { iniOnly: boolean; alpha: number; budget?: number | null }): BaResult {
  const da = buildDiscountAnalysis(opts.iniOnly);
  const kMap: Record<string, number> = {};
  for (const r of computeYoyRows({ activeOnly: false })) kMap[r.cd] = r.kFactor;

  const base = da.rows.map((r) => {
    const s = FW_SNAPSHOTS[r.cd];
    const sales = r.sales;
    return {
      cd: r.cd, name: r.name, ini: r.ini, sales,
      yoyKyaku: s?.yoyKyaku ?? null, yoySales: s?.yoySales ?? null,
      kFactor: kMap[r.cd] ?? 0, curMedia: r.media,
      mediaRate: sales > 0 ? (r.media / sales) * 100 : 0,
    };
  });
  const curTotal = base.reduce((a, b) => a + b.curMedia, 0);
  const budget = opts.budget != null && opts.budget > 0 ? opts.budget : curTotal;
  const alpha = Math.max(0, Math.min(1, opts.alpha));

  // 正規化の基準
  const maxKyakuGap = Math.max(1, ...base.map((b) => Math.max(0, 100 - (b.yoyKyaku ?? 100))));
  const maxKLoss = Math.max(1, ...base.map((b) => Math.max(0, -b.kFactor)));
  const maxRate = Math.max(1e-9, ...base.map((b) => b.mediaRate));
  const maxSales = Math.max(1, ...base.map((b) => b.sales));
  const maxMom = Math.max(1, ...base.map((b) => Math.max(0, (b.yoySales ?? 100) - 100)));
  const salesSorted = [...base.map((b) => b.sales)].sort((a, b) => a - b);
  const q75 = salesSorted[Math.floor((salesSorted.length - 1) * 0.75)] ?? 0;

  const scored = base.map((b) => {
    const kyakuGap = norm(Math.max(0, 100 - (b.yoyKyaku ?? 100)), maxKyakuGap);
    const kLoss = norm(Math.max(0, -b.kFactor), maxKLoss);
    const lowInvest = 1 - norm(b.mediaRate, maxRate); // 低投資ほど高い
    const defense = W_DEF.kyakuGap * kyakuGap + W_DEF.kLoss * kLoss + W_DEF.lowInvest * lowInvest;
    const size = norm(b.sales, maxSales);
    const momentum = norm(Math.max(0, (b.yoySales ?? 100) - 100), maxMom);
    const offense = W_OFF.size * size + W_OFF.momentum * momentum;
    const score = Math.max(1e-6, (1 - alpha) * defense + alpha * offense);
    const tags: string[] = [];
    if ((b.yoyKyaku ?? 100) < 99.5) tags.push("客数−");
    if (b.kFactor < -maxKLoss * 0.15) tags.push("客数要因大");
    if (b.sales >= q75) tags.push("大型");
    if ((b.yoySales ?? 100) >= 103) tags.push("好調");
    return { ...b, defense, offense, score, tags };
  });

  const w = scored.map((s) => s.score);
  const hi = scored.map(() => budget * CAP_SHARE);
  const lo = scored.map((s, i) => Math.min(s.curMedia * FLOOR_KEEP, hi[i])); // 下限は上限を超えない
  const alloc = allocate(w, budget, lo, hi);

  let upCount = 0, downCount = 0;
  const rows: BaRow[] = scored.map((s, i) => {
    const a = alloc[i], delta = a - s.curMedia;
    if (delta > s.curMedia * 0.02 + 1) upCount++;
    else if (delta < -s.curMedia * 0.02 - 1) downCount++;
    return { ...s, alloc: a, delta, deltaPct: s.curMedia > 0 ? (delta / s.curMedia) * 100 : null };
  }).sort((x, y) => y.alloc - x.alloc);

  return { rows, n: rows.length, curTotal, budget, alpha, upCount, downCount };
}

// 季節性プロファイル（売上 vs 実仕入の季節ズレ）：
//   店別・全社で、月別の「売上指数」と「実仕入指数」（各自平均=100）を重ね、
//   山谷に対して仕入が先行/遅行しているズレ（仕入指数−売上指数）を月単位で可視化。
//   ※既存「季節需要カーブ」は売上のみの指数化。本ページは実仕入の季節性を重ねる点が別物。
//   月次は buildPurchaseCost の rows[].months（実仕入と理論が両方ある月）。
import { buildPurchaseCost, type PcMonth } from "./purchaseCost";

export type BsMonth = { m: number; salesIdx: number; buyIdx: number; divg: number };
export type BsRow = {
  cd: string; name: string; ini: boolean; nMonths: number;
  months: BsMonth[];
  peakSalesM: number; peakBuyM: number; leadLag: number; // 仕入ピーク月−売上ピーク月（＋＝仕入が後ろ）
  maxOver: { m: number; divg: number } | null;  // 最大の買いすぎ月
};
export type BsResult = {
  periodLabel: string; collectedAt: string;
  months: number[];
  company: BsMonth[];        // 全社（各月の売上合計・仕入合計を指数化）
  rows: BsRow[];             // 店別（最大ズレの大きい順）
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const peakMonth = (arr: { m: number; v: number }[]) => arr.reduce((a, b) => (b.v > a.v ? b : a), arr[0]).m;
let _cache: BsResult | null = null;

export function buildBuySeason(): BsResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const monthsSet = new Set<number>();

  const rows: BsRow[] = [];
  const compSales: Record<number, number> = {}, compBuy: Record<number, number> = {};
  for (const s of pc.rows) {
    const ms: PcMonth[] = s.months;
    if (ms.length < 3) continue;
    const avgS = ms.reduce((a, m) => a + m.sales, 0) / ms.length;
    const avgB = ms.reduce((a, m) => a + m.actualCost, 0) / ms.length;
    const months: BsMonth[] = ms.map((m) => {
      monthsSet.add(m.m);
      compSales[m.m] = (compSales[m.m] || 0) + m.sales;
      compBuy[m.m] = (compBuy[m.m] || 0) + m.actualCost;
      const salesIdx = avgS > 0 ? (m.sales / avgS) * 100 : 100;
      const buyIdx = avgB > 0 ? (m.actualCost / avgB) * 100 : 100;
      return { m: m.m, salesIdx: r1(salesIdx), buyIdx: r1(buyIdx), divg: r1(buyIdx - salesIdx) };
    });
    const peakSalesM = peakMonth(months.map((x) => ({ m: x.m, v: x.salesIdx })));
    const peakBuyM = peakMonth(months.map((x) => ({ m: x.m, v: x.buyIdx })));
    const maxOver = months.reduce<{ m: number; divg: number } | null>((a, x) => (x.divg > (a?.divg ?? -1e9) ? { m: x.m, divg: x.divg } : a), null);
    rows.push({
      cd: s.cd, name: s.name, ini: s.ini, nMonths: ms.length,
      months, peakSalesM, peakBuyM, leadLag: peakBuyM - peakSalesM, maxOver,
    });
  }
  rows.sort((a, b) => (b.maxOver?.divg ?? 0) - (a.maxOver?.divg ?? 0));

  const months = Array.from(monthsSet).sort((a, b) => a - b);
  const avgCompS = months.reduce((a, m) => a + (compSales[m] || 0), 0) / (months.length || 1);
  const avgCompB = months.reduce((a, m) => a + (compBuy[m] || 0), 0) / (months.length || 1);
  const company: BsMonth[] = months.map((m) => {
    const salesIdx = avgCompS > 0 ? ((compSales[m] || 0) / avgCompS) * 100 : 100;
    const buyIdx = avgCompB > 0 ? ((compBuy[m] || 0) / avgCompB) * 100 : 100;
    return { m, salesIdx: r1(salesIdx), buyIdx: r1(buyIdx), divg: r1(buyIdx - salesIdx) };
  });

  _cache = { periodLabel: pc.periodLabel, collectedAt: pc.collectedAt, months, company, rows };
  return _cache;
}

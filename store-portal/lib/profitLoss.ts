// 店舗別損益計算書（FW EarningsStatementStore）をアプリ用に整形。
// lib/plData.json（scripts/fw-pl.mjs が全店の損益計算書を月合算で生成）を読む。税抜ベース。
import RAW from "./plData.json";
import { FW_STORES } from "./fwStores";

export type PlStore = {
  cd: string; name: string; ini: boolean; months: number; dataOk: boolean;
  sales: number; kyaku: number; kyakutanka: number;
  food: number; drink: number; grossProfit: number;
  laborShain: number; laborBaito: number; laborHaken: number; laborSub: number; flSub: number;
  rent: number; ad: number; recruit: number; utility: number; promo: number;
  sgaTotal: number; expTotal: number; opProfit: number;
  costRate: number; laborRate: number; flRate: number; opRate: number;
};
export type PlTotals = {
  stores: number; sales: number; grossProfit: number; laborSub: number; flSub: number;
  sgaTotal: number; opProfit: number;
  costRate: number; laborRate: number; flRate: number; opRate: number;
  profitable: number; loss: number;
};
export type PlResult = {
  period: string; year: string; collectedAt: string;
  stores: PlStore[]; totals: PlTotals;
  excluded: number; medianFl: number;
};

const iniByCd: Record<string, boolean> = {};
for (const s of FW_STORES as any[]) iniByCd[s.cd] = !!s.ini;

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: PlResult | null = null;

export function buildProfitLoss(): PlResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const all: PlStore[] = (raw.stores || []).map((s: any) => ({
    cd: s.cd, name: s.name, ini: iniByCd[s.cd] ?? false, months: s.months || 0,
    // データ健全性：原価率・人件費率の両方が入力されている店のみ採用（原価0等は未整備）
    dataOk: (s.costRate || 0) > 0 && (s.laborRate || 0) > 0,
    sales: s.sales || 0, kyaku: s.kyaku || 0, kyakutanka: s.kyakutanka || 0,
    food: s.food || 0, drink: s.drink || 0, grossProfit: s.grossProfit || 0,
    laborShain: s.laborShain || 0, laborBaito: s.laborBaito || 0, laborHaken: s.laborHaken || 0,
    laborSub: s.laborSub || 0, flSub: s.flSub || 0,
    rent: s.rent || 0, ad: s.ad || 0, recruit: s.recruit || 0, utility: s.utility || 0, promo: s.promo || 0,
    sgaTotal: s.sgaTotal || 0, expTotal: s.expTotal || 0, opProfit: s.opProfit || 0,
    costRate: s.costRate || 0, laborRate: s.laborRate || 0, flRate: s.flRate || 0, opRate: s.opRate || 0,
  }));
  const excluded = all.filter((s) => !s.dataOk).length;
  const stores = all.filter((s) => s.dataOk).sort((a, b) => b.opProfit - a.opProfit);

  const sum = (f: (s: PlStore) => number) => stores.reduce((acc, s) => acc + f(s), 0);
  const tSales = sum((s) => s.sales), tGross = sum((s) => s.grossProfit), tLabor = sum((s) => s.laborSub);
  const tFl = sum((s) => s.flSub), tSga = sum((s) => s.sgaTotal), tOp = sum((s) => s.opProfit);
  const totals: PlTotals = {
    stores: stores.length, sales: tSales, grossProfit: tGross, laborSub: tLabor, flSub: tFl,
    sgaTotal: tSga, opProfit: tOp,
    costRate: tSales > 0 ? Math.round(((tSales - tGross) / tSales) * 1000) / 10 : 0,
    laborRate: tSales > 0 ? Math.round((tLabor / tSales) * 1000) / 10 : 0,
    flRate: tSales > 0 ? Math.round((tFl / tSales) * 1000) / 10 : 0,
    opRate: tSales > 0 ? Math.round((tOp / tSales) * 1000) / 10 : 0,
    profitable: stores.filter((s) => s.opProfit > 0).length,
    loss: stores.filter((s) => s.opProfit < 0).length,
  };
  _cache = { period: raw.period || "", year: String(raw.year || ""), collectedAt: raw.collectedAt || "", stores, totals, excluded, medianFl: median(stores.map((s) => s.flRate)) };
  return _cache;
}

// 本物の予実管理（FW実予算 vs 実績P&L）。
// 予算は FW月別予算（lib/budgetData.json）、実績は店舗別P&L（profitLoss）。いずれも税抜・同期間。
// ※FW予算で確実に入力されているのは 売上・人件費・FL。粗利/利益予算は未入力が多いため対象外。
import BUD from "./budgetData.json";
import { buildProfitLoss } from "./profitLoss";

export type BaStore = {
  cd: string; name: string; ini: boolean;
  budSales: number; actSales: number; salesAchv: number;    // 売上：達成率%（実績/予算）
  budLabor: number; actLabor: number; laborUse: number;     // 人件費：予算消化率%（実績/予算、100超=超過）
  budFl: number; actFl: number; flUse: number;              // FL：予算消化率%
};
export type BaResult = {
  period: string; year: string;
  stores: BaStore[];
  totals: { stores: number; budSales: number; actSales: number; salesAchv: number; budLabor: number; actLabor: number; laborUse: number; budFl: number; actFl: number; flUse: number };
  hitSales: number; missSales: number; // 売上予算達成店 / 未達店
};

let _cache: BaResult | null = null;

export function buildBudgetActualFw(): BaResult {
  if (_cache) return _cache;
  const pl = buildProfitLoss();
  const actByCd: Record<string, any> = {};
  for (const s of pl.stores) actByCd[s.cd] = s;
  const bud: any = BUD;

  const stores: BaStore[] = (bud.stores || []).map((b: any) => {
    const a = actByCd[b.cd];
    if (!a) return null;
    const budSales = b.budgetSales || 0, budLabor = b.budgetLabor || 0, budFl = b.budgetFl || 0;
    return {
      cd: b.cd, name: b.name, ini: a.ini,
      budSales, actSales: a.sales, salesAchv: budSales > 0 ? Math.round((a.sales / budSales) * 1000) / 10 : 0,
      budLabor, actLabor: a.laborSub, laborUse: budLabor > 0 ? Math.round((a.laborSub / budLabor) * 1000) / 10 : 0,
      budFl, actFl: a.flSub, flUse: budFl > 0 ? Math.round((a.flSub / budFl) * 1000) / 10 : 0,
    } as BaStore;
  }).filter((s: BaStore | null): s is BaStore => s != null && s.budSales > 0)
    .sort((a: BaStore, b: BaStore) => a.salesAchv - b.salesAchv); // 売上未達の店を上に

  const sum = (f: (s: BaStore) => number) => stores.reduce((acc, s) => acc + f(s), 0);
  const tBudS = sum((s) => s.budSales), tActS = sum((s) => s.actSales);
  const tBudL = sum((s) => s.budLabor), tActL = sum((s) => s.actLabor);
  const tBudF = sum((s) => s.budFl), tActF = sum((s) => s.actFl);
  _cache = {
    period: bud.period || pl.period, year: String(bud.year || pl.year),
    stores,
    totals: {
      stores: stores.length, budSales: tBudS, actSales: tActS, salesAchv: tBudS > 0 ? Math.round((tActS / tBudS) * 1000) / 10 : 0,
      budLabor: tBudL, actLabor: tActL, laborUse: tBudL > 0 ? Math.round((tActL / tBudL) * 1000) / 10 : 0,
      budFl: tBudF, actFl: tActF, flUse: tBudF > 0 ? Math.round((tActF / tBudF) * 1000) / 10 : 0,
    },
    hitSales: stores.filter((s) => s.salesAchv >= 100).length,
    missSales: stores.filter((s) => s.salesAchv < 100).length,
  };
  return _cache;
}

// 予算対比（予算管理）のデータ層。
// FW「月別日別売上推移」(SearchMonthlyDailySales/fn214) の月次 予算・実績・前年。
// 部門別はABC(メニュー部門)由来の売上構成。
import raw from "./budgetData.json";

export type CatKey = "nomi" | "tabe" | "lunch" | "course" | "drink" | "ala" | "none";
export interface BMonth { ym: string; budget: number; sales: number; rate: number; diff: number | string; pre: number; preRate: number | string; kyaku: number }
export interface GMonth { ym: string; budget: number; sales: number; pre: number; rate: number; preRate: number }
export interface BStore {
  cd: string; nm: string; months: BMonth[];
  totBudget: number; totSales: number; rate: number; nbud: number;
  catSales: Partial<Record<CatKey, number>>;
}
const DATA = raw as unknown as {
  period: string; note: string;
  catLab: Record<CatKey, string>; catOrder: CatKey[];
  group: GMonth[]; stores: BStore[];
};

export const BG_PERIOD = DATA.period;
export const BG_NOTE = DATA.note;
export const BG_CAT_LAB = DATA.catLab;
export const BG_CAT_ORDER = DATA.catOrder;
export const BG_GROUP = DATA.group;
export const BG_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));

export const BG_CAT_COLOR: Record<CatKey, string> = {
  ala: "#257de0", drink: "#00b894", course: "#8a5cf6", lunch: "#f47230",
  nomi: "#f2a600", tabe: "#ee7fac", none: "#9aa3b0",
};

export function getStore(cd: string): BStore | null {
  return DATA.stores.find((s) => s.cd === cd) || null;
}

// 全社を1店舗のように扱う集計
export interface AllView { months: BMonth[]; totBudget: number; totSales: number; rate: number; catSales: Partial<Record<CatKey, number>> }
export function getAll(): AllView {
  const months: BMonth[] = BG_GROUP.map((g) => ({
    ym: g.ym, budget: g.budget, sales: g.sales,
    rate: g.budget ? Math.round((g.sales / g.budget) * 1000) / 10 : 0,
    diff: g.sales - g.budget, pre: g.pre,
    preRate: g.pre ? Math.round((g.sales / g.pre) * 1000) / 10 : 0, kyaku: 0,
  }));
  const totBudget = BG_GROUP.reduce((s, g) => s + g.budget, 0);
  const totSales = BG_GROUP.reduce((s, g) => s + g.sales, 0);
  const catSales: Record<string, number> = {};
  for (const s of DATA.stores) for (const c of Object.keys(s.catSales)) catSales[c] = (catSales[c] || 0) + (s.catSales as Record<string, number>)[c];
  return { months, totBudget, totSales, rate: totBudget ? Math.round((totSales / totBudget) * 1000) / 10 : 0, catSales: catSales as Partial<Record<CatKey, number>> };
}

export function storeRanking(): { cd: string; nm: string; rate: number; totSales: number; totBudget: number; nbud: number }[] {
  return DATA.stores
    .filter((s) => s.nbud > 0)
    .map((s) => ({ cd: s.cd, nm: s.nm, rate: s.rate, totSales: s.totSales, totBudget: s.totBudget, nbud: s.nbud }))
    .sort((a, b) => b.rate - a.rate);
}

export const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
export const man = (n: number) => (n / 1e4).toLocaleString(undefined, { maximumFractionDigits: 0 }) + "万";
export const oku = (n: number) => (n / 1e6).toFixed(1) + "M";
export function fmtYm(ym: string) { const [y, m] = ym.split("-"); return `${y.slice(2)}/${m}`; }
export const num = (v: number | string) => typeof v === "number" ? v : parseFloat(v) || 0;

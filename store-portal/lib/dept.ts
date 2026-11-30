// 部門別売上のデータ層。
// FW「部門別売上」(SearchSalesCategory/fn25) の月次。日平均を予算月次売上でスケールし実額(税抜)化。
import raw from "./deptData.json";

export type CatKey = "nomi" | "tabe" | "lunch" | "course" | "drink" | "ala" | "none";
export interface MonthCell { total: number; cats: Partial<Record<CatKey, number>>; depts: [string, CatKey, number, number][] }
export interface DeptStore { cd: string; nm: string; months: Record<string, MonthCell> }
const DATA = raw as unknown as {
  period: string; note: string;
  catLab: Record<CatKey, string>; catOrder: CatKey[];
  stores: DeptStore[];
  group: Record<string, { cats: Partial<Record<CatKey, number>>; total: number }>;
};

export const DP_PERIOD = DATA.period;
export const DP_NOTE = DATA.note;
export const DP_CAT_LAB = DATA.catLab;
export const DP_CAT_ORDER = DATA.catOrder;
export const DP_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));

export const DP_CAT_COLOR: Record<CatKey, string> = {
  ala: "#257de0", drink: "#00b894", course: "#8a5cf6", lunch: "#f47230",
  nomi: "#f2a600", tabe: "#ee7fac", none: "#9aa3b0",
};

export interface DeptView { nm: string; months: Record<string, MonthCell> }
export function getView(cd: string): DeptView {
  if (cd === "all") {
    const months: Record<string, MonthCell> = {};
    for (const ym of Object.keys(DATA.group)) {
      months[ym] = { total: DATA.group[ym].total, cats: DATA.group[ym].cats, depts: [] };
    }
    return { nm: "全社（合算）", months };
  }
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", months: s?.months || {} };
}

export function sortedYms(months: Record<string, MonthCell>): string[] {
  return Object.keys(months).sort();
}

// 期間合計の部門ランキング（店舗選択時）
export function deptRanking(cd: string): { name: string; cat: CatKey; amount: number; count: number; trend: number[] }[] {
  const s = DATA.stores.find((x) => x.cd === cd);
  if (!s) return [];
  const yms = Object.keys(s.months).sort();
  const agg: Record<string, { cat: CatKey; amount: number; count: number; byYm: Record<string, number> }> = {};
  for (const ym of yms) {
    for (const [name, cat, amt, cnt] of s.months[ym].depts) {
      const k = name;
      if (!agg[k]) agg[k] = { cat, amount: 0, count: 0, byYm: {} };
      agg[k].amount += amt; agg[k].count += cnt; agg[k].byYm[ym] = amt;
    }
  }
  return Object.entries(agg)
    .map(([name, v]) => ({ name, cat: v.cat, amount: v.amount, count: v.count, trend: yms.map((ym) => v.byYm[ym] || 0) }))
    .sort((a, b) => b.amount - a.amount);
}

export const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
export const oku = (n: number) => (n / 1e6).toFixed(1) + "M";
export function fmtYm(ym: string) { const [y, m] = ym.split("-"); return `${y.slice(2)}/${m}`; }

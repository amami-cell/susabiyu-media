import raw from "./deadStockData.json";
export interface DeadItem { n: string; q: number; s: number; c: number; cat: string }
export interface DeadStore { cd: string; nm: string; total: number; cCount: number; th: Record<string, number>; items: DeadItem[] }
const DATA = raw as unknown as { period: string; note: string; cap: number; stores: DeadStore[] };
export const DS_PERIOD = DATA.period; export const DS_NOTE = DATA.note; export const DS_CAP = DATA.cap;
export const DS_STORES = DATA.stores;
export const CAT_LAB: Record<string, string> = { ala: "アラカルト", drink: "ドリンク", course: "宴会・コース", lunch: "ランチ", nomi: "飲み放題", tabe: "食べ放題", none: "未分類" };

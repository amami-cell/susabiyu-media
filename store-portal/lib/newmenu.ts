import raw from "./newMenuData.json";
export interface NewItem { nm: string; first: string; firstIdx: number; launchQ: number; recent3: number; total: number; totalSales: number; stick: number; series: number[] }
const DATA = raw as unknown as { note: string; range: string[]; months: string[]; count: number; items: NewItem[] };
export const NM_NOTE = DATA.note; export const NM_RANGE = DATA.range; export const NM_MONTHS = DATA.months; export const NM_COUNT = DATA.count; export const NM_ITEMS = DATA.items;
export const fmtYm = (ym: string): string => ym.replace("-", "/");

// 宴会・コース深掘りのデータ層（fn25部門別）。
import raw from "./courseData.json";
export interface CourseMonth { total: number; cSales: number; cCount: number; nomi: number; tabe: number; ratio: number; banqRatio: number; price: number }
const DATA = raw as unknown as { period: string; note: string; months: string[]; stores: { cd: string; nm: string; months: Record<string, CourseMonth> }[]; group: Record<string, CourseMonth> };
export const CO_PERIOD = DATA.period; export const CO_NOTE = DATA.note; export const CO_MONTHS = DATA.months;
export const CO_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));
export function coView(cd: string): { nm: string; months: Record<string, CourseMonth> } {
  if (cd === "all") return { nm: "全社（合算）", months: DATA.group };
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", months: s?.months || {} };
}
export const coYms = (m: Record<string, CourseMonth>): string[] => Object.keys(m).sort();
export const fmtYm = (ym: string): string => ym.replace("-", "/");
export const oku = (n: number): string => n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万";

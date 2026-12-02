// 時間帯バンド構成のデータ層（FW時間帯別ABC由来）。
import raw from "./bandData.json";
export interface BandMonth {
  total: number; lunchSales: number; dinnerSales: number; lateSales: number;
  lunchR: number; dinnerR: number; lateR: number; lunchT: number; dinnerT: number; lateT: number;
}
const DATA = raw as unknown as { period: string; note: string; months: string[]; stores: { cd: string; nm: string; months: Record<string, BandMonth> }[]; group: Record<string, BandMonth> };
export const BD_PERIOD = DATA.period; export const BD_NOTE = DATA.note;
export const BD_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));
export function bdView(cd: string): { nm: string; months: Record<string, BandMonth> } {
  if (cd === "all") return { nm: "全社（合算）", months: DATA.group };
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", months: s?.months || {} };
}
export const bdYms = (m: Record<string, BandMonth>): string[] => Object.keys(m).sort();
export const fmtYm = (ym: string): string => ym.replace("-", "/");

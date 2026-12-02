import raw from "./holidayData.json";
export interface ClassAvg { lab: string; n: number; avgSales: number; avgKyaku: number; upliftVsWeekday: number }
export interface DowAvg { n: number; avgSales: number; avgKyaku: number }
export interface HolEve { date: string; w: string; sales: number; kyaku: number; holEve: boolean }
const DATA = raw as unknown as { note: string; range: string[]; classAvg: Record<string, ClassAvg>; dowAvg: Record<string, DowAvg>; holEves: HolEve[]; days: number };
export const HL_NOTE = DATA.note; export const HL_RANGE = DATA.range; export const HL_DAYS = DATA.days;
export const HL_CLASS = DATA.classAvg; export const HL_DOW = DATA.dowAvg; export const HL_EVES = DATA.holEves;
export const HL_ORDER = ["weekday", "eve", "sat", "sun", "hol"];
export const oku = (n: number): string => n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万";

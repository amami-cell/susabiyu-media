// 客単価トレンド＆分解のデータ層。
// FW「時間帯別ABC」(SalesHourly/ABC由来) の月次から、整合する単一ソースで人単価を算出。
// 人単価=売上÷客数(お通し数ベース)。人単価＝一人当たり品数×一品単価で分解。
import raw from "./unitPriceData.json";

export interface UPMonth {
  sales: number;      // 月商（部門別fn25の実売上・税抜）
  kyaku: number;      // 客数（お通し数ベース・ABC構成比の母数）
  ninTanka: number;   // 人単価（円）
  perItem: number;    // 一人当たり品数
  itemPrice: number;  // 一品単価（円）
}
const DATA = raw as unknown as {
  period: string; note: string; months: string[];
  stores: { cd: string; nm: string; months: Record<string, UPMonth> }[];
  group: Record<string, UPMonth>;
};

export const UP_PERIOD = DATA.period;
export const UP_NOTE = DATA.note;
export const UP_MONTHS = DATA.months;
export const UP_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));

export interface UPView { nm: string; months: Record<string, UPMonth> }
export function upView(cd: string): UPView {
  if (cd === "all") return { nm: "全社（合算）", months: DATA.group };
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", months: s?.months || {} };
}

export const upYms = (m: Record<string, UPMonth>): string[] => Object.keys(m).sort();
export const fmtYm = (ym: string): string => ym.replace("-", "/");
export const yen = (n: number): string => "¥" + Math.round(n).toLocaleString();
export const oku = (n: number): string => n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万";

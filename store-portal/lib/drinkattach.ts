// ドリンク・アタッチ率のデータ層。
// ドリンク比率=ドリンク売上÷総売上(FW部門別/fn25)。飲料計＝ドリンク+飲み放題。
// 一人当たり杯数＝ドリンク品数構成比×一人当たり品数（お通し数ベースの客数）の推計。
import raw from "./drinkAttachData.json";

export interface DAMonth {
  total: number;       // 総売上（税抜）
  drinkSales: number;  // ドリンク売上
  kyaku: number;       // 客数（お通し数ベース）
  drinkRatio: number;  // ドリンク売上比率（%）
  bevRatio: number;    // 飲料計比率（ドリンク+飲み放題, %）
  cups: number;        // 一人当たり杯数（推計）
}
const DATA = raw as unknown as {
  period: string; note: string; months: string[];
  stores: { cd: string; nm: string; months: Record<string, DAMonth> }[];
  group: Record<string, DAMonth>;
};

export const DA_PERIOD = DATA.period;
export const DA_NOTE = DATA.note;
export const DA_MONTHS = DATA.months;
export const DA_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));

export interface DAView { nm: string; months: Record<string, DAMonth> }
export function daView(cd: string): DAView {
  if (cd === "all") return { nm: "全社（合算）", months: DATA.group };
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", months: s?.months || {} };
}

export const daYms = (m: Record<string, DAMonth>): string[] => Object.keys(m).sort();
export const fmtYm = (ym: string): string => ym.replace("-", "/");
export const yen = (n: number): string => "¥" + Math.round(n).toLocaleString();

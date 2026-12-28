// 客層（男女比）。FW fn27 の man_su/woman_su 実測。genderData.json を集計。
// データ構造: { cd: { name, years: { "2025"|"2026": { "1".."12": GRow[] } } } }
// GRow: { h(時), man(男客数), woman(女客数), kyaku(客数) }
// 注意: 男女はPOSで客層入力した店舗のみ記録。未記録店は man=woman=0。
import RAW from "./genderData.json";

export type GRow = { h: number; man: number; woman: number; kyaku: number };
type GStore = { name: string; years: Record<string, Record<string, GRow[]>> };
const DATA = RAW as unknown as Record<string, GStore>;

export type GAgg = { man: number; woman: number; kyaku: number };
const EMPTY: GAgg = { man: 0, woman: 0, kyaku: 0 };

// 指定店・年・月配列・時刻集合 の男女客数を集計
export function genderAgg(cd: string, year: string, months: number[], hours: Set<number>): GAgg {
  const y = DATA[cd]?.years?.[year]; if (!y) return { ...EMPTY };
  const acc = { ...EMPTY };
  for (const m of months) for (const r of y[String(m)] || []) {
    if (!hours.has(r.h)) continue;
    acc.man += r.man; acc.woman += r.woman; acc.kyaku += r.kyaku;
  }
  return acc;
}

// この店・年に男女データがそもそも存在するか（年合計で man+woman>0）
export function hasGender(cd: string, year: string): boolean {
  const y = DATA[cd]?.years?.[year]; if (!y) return false;
  for (const rows of Object.values(y)) for (const r of rows) if (r.man + r.woman > 0) return true;
  return false;
}

// 客層カバー率 = (男+女)/客数。入力漏れのある店は低くなる。
export const coverage = (a: GAgg): number => (a.kyaku > 0 ? (a.man + a.woman) / a.kyaku : 0);
export const total = (a: GAgg): number => a.man + a.woman;
export const manPct = (a: GAgg): number => (total(a) > 0 ? (a.man / total(a)) * 100 : 0);
export const womanPct = (a: GAgg): number => (total(a) > 0 ? (a.woman / total(a)) * 100 : 0);

// 男女データが「使える」判定: 記録があり、かつカバー率が十分(≥70%)
export const COVERAGE_MIN = 0.7;
export function usable(a: GAgg): boolean {
  return total(a) > 0 && coverage(a) >= COVERAGE_MIN;
}

// 客層分析ページ用：当年(2026 1〜11月・全時刻)で男女データが使える店を客数順で
const MONTHS_1_11 = Array.from({ length: 11 }, (_, i) => i + 1);
const ALL_HOURS = new Set(Array.from({ length: 24 }, (_, i) => i));
export type GenderStore = { cd: string; name: string };
export const GENDER_STORES: GenderStore[] = Object.keys(DATA)
  .map((cd) => ({ cd, name: DATA[cd].name, _a: genderAgg(cd, "2026", MONTHS_1_11, ALL_HOURS) }))
  .filter((x) => usable(x._a))
  .sort((a, b) => b._a.kyaku - a._a.kyaku)
  .map(({ cd, name }) => ({ cd, name }));
export function hasGenderPrev(cd: string): boolean { return genderAgg(cd, "2025", MONTHS_1_11, ALL_HOURS).man + genderAgg(cd, "2025", MONTHS_1_11, ALL_HOURS).woman > 0; }
export { MONTHS_1_11, ALL_HOURS };

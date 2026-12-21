// 前年（2025年）ABC実データのローダ。scripts/abc-collect-2025.mjs が生成した
// lib/abcReal2025.json を読み、店名×カテゴリ×月で前年値・前年比を引けるようにする。
// 月次/カテゴリ系ページ（ABC分析・月次トレンド異常 等）の前年比表示に使う。
import PREV from "./abcReal2025.json";

export type AbcRow = { month: number; kyakusu: number; uriage: number; genkaritsu: number; days: number; kyakutanka: number; avgPerDay: number; uriageKosei: number };
type StoreYear = Record<string, AbcRow[]>;

const DATA = PREV as unknown as { year: number; period: string; stores: Record<string, StoreYear> };
export const ABC_PREV_YEAR: number = DATA.year;
export const ABC_PREV_PERIOD: string = DATA.period;

const norm = (s: string) => s.replace(/[\s　]/g, "");
const BY_NORM: Record<string, StoreYear> = Object.fromEntries(Object.entries(DATA.stores).map(([k, v]) => [norm(k), v]));

export const hasPrev = (store: string): boolean => norm(store) in BY_NORM;

// 前年（2025）の該当店×カテゴリの12ヶ月配列（無ければ null）
export function prevRows(store: string, cat: string): AbcRow[] | null {
  const y = BY_NORM[norm(store)];
  return y ? (y[cat] ?? null) : null;
}

// 前年同月の1行
export function prevMonth(store: string, cat: string, month: number): AbcRow | null {
  const r = prevRows(store, cat);
  return r ? (r.find((x) => x.month === month) ?? null) : null;
}

// 前年比(%)。cur/prev×100。prev<=0 や欠損は null。
export function yoyPct(cur: number, prev: number | null | undefined): number | null {
  if (prev == null || prev <= 0 || cur == null) return null;
  return (cur / prev) * 100;
}

// 店舗の「全カテゴリ合算」前年同月売上（税抜）。カテゴリ横断の店舗月次YoY用。
export function prevStoreMonthUriage(store: string, month: number): number | null {
  const y = BY_NORM[norm(store)];
  if (!y) return null;
  let u = 0, any = false;
  for (const cat of Object.keys(y)) {
    const r = y[cat].find((x) => x.month === month);
    if (r) { u += r.uriage; any = true; }
  }
  return any ? u : null;
}

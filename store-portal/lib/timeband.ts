// 時間帯別売上（FW fn27 実測）。timebandData.json を集計するヘルパー。
// データ構造: { cd: { name, years: { "2024"|"2025"|"2026": { "1".."12": HourRow[] } } } }
// HourRow: { h(時 0-23), kyaku(客数), kumi(組数), net(売上税抜), gross(売上税込), genka(原価) }
import RAW from "./timebandData.json";

export type HourRow = { h: number; kyaku: number; kumi: number; net: number; gross: number; genka: number };
type StoreData = { name: string; years: Record<string, Record<string, HourRow[]>> };
const DATA = RAW as unknown as Record<string, StoreData>;

export type BandKey = "lunch" | "idle" | "dinner" | "late";
export const BANDS: { key: BandKey; label: string; hours: number[]; range: string; cls: string }[] = [
  { key: "lunch", label: "昼", hours: [11, 12, 13], range: "11–14時", cls: "tb-lunch" },
  { key: "idle", label: "アイドル", hours: [14, 15, 16], range: "14–17時", cls: "tb-idle" },
  { key: "dinner", label: "ディナー", hours: [17, 18, 19, 20, 21, 22], range: "17–23時", cls: "tb-dinner" },
  { key: "late", label: "深夜", hours: [23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], range: "23–翌11時", cls: "tb-late" },
];
export const BAND_BY: Record<BandKey, typeof BANDS[number]> = Object.fromEntries(BANDS.map((b) => [b.key, b])) as any;
// 全日
export const ALL_HOURS = Array.from({ length: 24 }, (_, i) => i);

// 表示順（売上規模の大きい順）で店舗を返す
export type TbStore = { cd: string; name: string };
export const TB_STORES: TbStore[] = Object.entries(DATA)
  .map(([cd, s]) => ({ cd, name: s.name, _sales: sumYear(cd, "2026").net }))
  .sort((a, b) => b._sales - a._sales)
  .map(({ cd, name }) => ({ cd, name }));

export const TB_YEARS: string[] = (() => {
  const set = new Set<string>();
  for (const cd of Object.keys(DATA)) for (const y of Object.keys(DATA[cd].years)) set.add(y);
  return [...set].sort();
})();

// ある店・年で実データのある月（売上>0）
export function monthsWithData(cd: string, year: string): number[] {
  const y = DATA[cd]?.years?.[year]; if (!y) return [];
  return Object.keys(y).map(Number).filter((m) => (y[String(m)] || []).some((r) => r.net > 0)).sort((a, b) => a - b);
}

function sumYear(cd: string, year: string) {
  const y = DATA[cd]?.years?.[year]; const acc = { net: 0, gross: 0, kyaku: 0, kumi: 0, genka: 0 };
  if (!y) return acc;
  for (const rows of Object.values(y)) for (const r of rows) { acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; acc.genka += r.genka; }
  return acc;
}

export type Agg = { net: number; gross: number; kyaku: number; kumi: number; genka: number };
const EMPTY: Agg = { net: 0, gross: 0, kyaku: 0, kumi: 0, genka: 0 };

// 指定店・年・月配列・時刻集合 を集計
export function aggregate(cd: string, year: string, months: number[], hours: Set<number>): Agg {
  const y = DATA[cd]?.years?.[year]; if (!y) return { ...EMPTY };
  const acc = { ...EMPTY };
  for (const m of months) {
    for (const r of y[String(m)] || []) {
      if (!hours.has(r.h)) continue;
      acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; acc.genka += r.genka;
    }
  }
  return acc;
}

// 時刻別(0-23)に集計（内訳チャート用）
export function hourly(cd: string, year: string, months: number[]): Agg[] {
  const out: Agg[] = ALL_HOURS.map(() => ({ ...EMPTY }));
  const y = DATA[cd]?.years?.[year]; if (!y) return out;
  for (const m of months) for (const r of y[String(m)] || []) {
    const h = ((r.h % 24) + 24) % 24; const a = out[h];
    a.net += r.net; a.gross += r.gross; a.kyaku += r.kyaku; a.kumi += r.kumi; a.genka += r.genka;
  }
  return out;
}

// 派生指標
export const kyakutankaNet = (a: Agg) => (a.kyaku > 0 ? a.net / a.kyaku : 0);
export const kyakutankaGross = (a: Agg) => (a.kyaku > 0 ? a.gross / a.kyaku : 0);
export const kumitanka = (a: Agg) => (a.kumi > 0 ? a.gross / a.kumi : 0);
export const costRate = (a: Agg) => (a.net > 0 ? (a.genka / a.net) * 100 : 0);
export const grossProfit = (a: Agg) => a.net - a.genka; // 粗利(税抜ベース)
export const yoyPct = (cur: number, prev: number): number | null => (prev > 0 ? (cur / prev) * 100 : null);

export const MLABEL = (m: number) => m + "月";
export function periodLabel(year: string, months: number[]): string {
  if (!months.length) return year + "年";
  if (months.length === 1) return `${year}年${months[0]}月`;
  return `${year}年${months[0]}〜${months[months.length - 1]}月`;
}

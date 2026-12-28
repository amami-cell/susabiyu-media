// 曜日×時間帯クロス（FW fn27 × weekCdCsv の実測）。曜日別・時刻別の売上/客数。
// データ構造: { cd: { name, years: { "2026"|"2025": { "1".."7"(曜日Cd): HourRow[] } } } }
// 曜日Cd: 1=日,2=月,3=火,4=水,5=木,6=金,7=土。 HourRow: {h,kyaku,kumi,net,gross}
import RAW from "./dowtimeData.json";
import PREV from "./dowtimePrev2025.json";

export type HourRow = { h: number; kyaku: number; kumi: number; net: number; gross: number };
type StoreData = { name: string; years: Record<string, Record<string, HourRow[]>> };
const DATA = RAW as unknown as Record<string, StoreData>;
// 前年同期（2025/1〜11月・窓を2026に合わせて再収集）。曜日×時刻の前年比に使う。
const PREV_DATA = (PREV as unknown as { period: string; stores: Record<string, { name: string; byWk: Record<string, HourRow[]> }> }).stores;
export const DT_PREV_PERIOD = (PREV as unknown as { period: string }).period;
export const hasPrevDt = (cd: string): boolean => !!PREV_DATA[cd];

// 曜日定義（表示順＝月→日）
export const WEEKS: { cd: string; label: string }[] = [
  { cd: "2", label: "月" }, { cd: "3", label: "火" }, { cd: "4", label: "水" },
  { cd: "5", label: "木" }, { cd: "6", label: "金" }, { cd: "7", label: "土" }, { cd: "1", label: "日" },
];
// 営業日順の時刻（11時〜翌10時）
export const HOUR_ORDER: number[] = Array.from({ length: 24 }, (_, i) => (i + 11) % 24);

export type DtStore = { cd: string; name: string };
export const DT_STORES: DtStore[] = Object.entries(DATA)
  .map(([cd, s]) => ({ cd, name: s.name, _n: sumAll(cd, "2026") }))
  .sort((a, b) => b._n - a._n).map(({ cd, name }) => ({ cd, name }));

export const DT_YEARS: string[] = (() => {
  const set = new Set<string>();
  for (const cd of Object.keys(DATA)) for (const y of Object.keys(DATA[cd].years || {})) set.add(y);
  return [...set].sort().reverse(); // 新しい年が先
})();

function sumAll(cd: string, year: string): number {
  const y = DATA[cd]?.years?.[year]; if (!y) return 0;
  let s = 0; for (const wk of Object.keys(y)) for (const r of y[wk]) s += r.net; return s;
}

export type Cell = { net: number; gross: number; kyaku: number; kumi: number };
const EMPTY: Cell = { net: 0, gross: 0, kyaku: 0, kumi: 0 };

// 1セル（曜日×時刻）
export function cell(cd: string, year: string, weekCd: string, hour: number): Cell {
  const rows = DATA[cd]?.years?.[year]?.[weekCd]; if (!rows) return { ...EMPTY };
  const acc = { ...EMPTY };
  for (const r of rows) if (((r.h % 24) + 24) % 24 === hour) { acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; }
  return acc;
}
// 曜日合計
export function weekTotal(cd: string, year: string, weekCd: string): Cell {
  const rows = DATA[cd]?.years?.[year]?.[weekCd]; if (!rows) return { ...EMPTY };
  const acc = { ...EMPTY }; for (const r of rows) { acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; }
  return acc;
}
// 時刻合計（全曜日）
export function hourTotal(cd: string, year: string, hour: number): Cell {
  const acc = { ...EMPTY };
  for (const w of WEEKS) { const c = cell(cd, year, w.cd, hour); acc.net += c.net; acc.gross += c.gross; acc.kyaku += c.kyaku; acc.kumi += c.kumi; }
  return acc;
}

// ===== 前年（2025/1〜11月）アクセサ =====
function prevRows(cd: string, weekCd: string): HourRow[] { return PREV_DATA[cd]?.byWk?.[weekCd] ?? []; }
export function prevWeekTotal(cd: string, weekCd: string): Cell {
  const acc = { ...EMPTY }; for (const r of prevRows(cd, weekCd)) { acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; } return acc;
}
export function prevHourTotal(cd: string, hour: number): Cell {
  const acc = { ...EMPTY };
  for (const w of WEEKS) for (const r of prevRows(cd, w.cd)) if (((r.h % 24) + 24) % 24 === hour) { acc.net += r.net; acc.gross += r.gross; acc.kyaku += r.kyaku; acc.kumi += r.kumi; }
  return acc;
}
export function prevGrand(cd: string): Cell {
  const acc = { ...EMPTY }; for (const w of WEEKS) { const c = prevWeekTotal(cd, w.cd); acc.net += c.net; acc.gross += c.gross; acc.kyaku += c.kyaku; acc.kumi += c.kumi; } return acc;
}
export function dtYoy(cur: number, prev: number): number | null { return prev > 0 && cur != null ? (cur / prev) * 100 : null; }

// データのある時刻（いずれかの曜日で売上>0）を営業日順で
export function activeHours(cd: string, year: string): number[] {
  return HOUR_ORDER.filter((h) => WEEKS.some((w) => cell(cd, year, w.cd, h).net > 0));
}

export type Metric = "net" | "kyaku" | "tanka";
export const metricVal = (c: Cell, m: Metric): number =>
  m === "net" ? c.net : m === "kyaku" ? c.kyaku : (c.kyaku > 0 ? c.gross / c.kyaku : 0);

// 弱い枠の抽出（販促の打ち所）：
// 「繁忙時間帯（その時刻の全曜日平均が大きい＝稼ぎ時）」の中で、
// その曜日だけ同時刻の平均より落ち込んでいる枠を、回復余地（絶対ギャップ）の大きい順に。
// → 早朝など元々営業していない枠ではなく、売上を取り戻せる現実的な枠が並ぶ。
export type WeakSlot = { weekCd: string; weekLabel: string; hour: number; net: number; kyaku: number; hourAvg: number; gap: number; ratio: number };
export function weakSlots(cd: string, year: string, topN = 8): WeakSlot[] {
  const hours = activeHours(cd, year);
  // 時刻ごとの「営業している曜日の平均売上」
  const hourAvg: Record<number, number> = {};
  let peakAvg = 0;
  for (const h of hours) {
    let s = 0, d = 0;
    for (const w of WEEKS) { const c = cell(cd, year, w.cd, h); if (c.kyaku > 0) { s += c.net; d++; } }
    hourAvg[h] = d > 0 ? s / d : 0;
    if (hourAvg[h] > peakAvg) peakAvg = hourAvg[h];
  }
  // 繁忙時間帯＝その時刻平均がピーク時刻の25%以上（＝稼ぎ時のみ対象）
  const busyHours = hours.filter((h) => hourAvg[h] >= peakAvg * 0.25);
  const out: WeakSlot[] = [];
  for (const w of WEEKS) for (const h of busyHours) {
    const c = cell(cd, year, w.cd, h);
    if (c.kyaku <= 0) continue;
    const avg = hourAvg[h];
    const ratio = avg > 0 ? c.net / avg : 1;
    if (ratio < 0.8) out.push({ weekCd: w.cd, weekLabel: w.label, hour: h, net: c.net, kyaku: c.kyaku, hourAvg: avg, gap: avg - c.net, ratio });
  }
  // 回復余地（同時刻平均との差）の大きい順
  return out.sort((a, b) => b.gap - a.gap).slice(0, topN);
}

export function prevYearOf(year: string): string | null {
  const py = String(+year - 1);
  return Object.keys(DATA).some((cd) => DATA[cd].years?.[py]) ? py : null;
}
export const HLABEL = (h: number) => (h === 0 ? "0" : String(h)) + "時";

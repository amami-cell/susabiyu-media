// 曜日×時間帯 全社ヒートマップ。全イニシ店（DT_STORES）の曜日×時刻の客数を集約し、
// 全社でどの枠が厚い/薄いかを可視化。営業枠で客数の薄い「全社共通の弱い枠」を打ち所として抽出。
import { DT_STORES, DT_YEARS, WEEKS, HOUR_ORDER, cell } from "./dowtime";

export type DhCell = { week: string; weekLabel: string; hour: number; kyaku: number; net: number };
export type DhWeak = { week: string; weekLabel: string; hour: number; kyaku: number; ratio: number };

export type DowHeatAllResult = {
  year: string;
  hours: number[];                 // データのある時刻（営業日順）
  grid: Record<string, Record<number, DhCell>>; // [weekCd][hour]
  maxKyaku: number;
  colTotals: Record<string, number>;  // 曜日計
  rowTotals: Record<number, number>;  // 時刻計
  weak: DhWeak[];                   // 薄い営業枠（打ち所）
  totalKyaku: number;
};

let _cache: DowHeatAllResult | null = null;

export function buildDowHeatAll(): DowHeatAllResult {
  if (_cache) return _cache;
  const year = DT_YEARS[0] ?? "2026";
  const grid: Record<string, Record<number, DhCell>> = {};
  const colTotals: Record<string, number> = {};
  const rowTotals: Record<number, number> = {};
  let maxKyaku = 0, totalKyaku = 0;
  for (const w of WEEKS) { grid[w.cd] = {}; colTotals[w.cd] = 0; }
  for (const h of HOUR_ORDER) {
    for (const w of WEEKS) {
      let kyaku = 0, net = 0;
      for (const st of DT_STORES) { const c = cell(st.cd, year, w.cd, h); kyaku += c.kyaku; net += c.net; }
      grid[w.cd][h] = { week: w.cd, weekLabel: w.label, hour: h, kyaku, net };
      colTotals[w.cd] += kyaku; rowTotals[h] = (rowTotals[h] ?? 0) + kyaku;
      maxKyaku = Math.max(maxKyaku, kyaku); totalKyaku += kyaku;
    }
  }
  // データのある時刻のみ（全曜日合計が0の時刻は非営業として除外）
  const hours = HOUR_ORDER.filter((h) => (rowTotals[h] ?? 0) > 0);
  // 薄い営業枠：客数が全体ピークの3%以上25%未満（＝営業しているが薄い枠）
  const weak: DhWeak[] = [];
  for (const h of hours) for (const w of WEEKS) {
    const c = grid[w.cd][h]; const ratio = maxKyaku > 0 ? c.kyaku / maxKyaku : 0;
    if (ratio >= 0.03 && ratio < 0.25) weak.push({ week: w.cd, weekLabel: w.label, hour: h, kyaku: c.kyaku, ratio });
  }
  weak.sort((a, b) => a.kyaku - b.kyaku);
  _cache = { year, hours, grid, maxKyaku, colTotals, rowTotals, weak, totalKyaku };
  return _cache;
}

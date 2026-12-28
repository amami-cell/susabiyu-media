// シフト最適化の示唆。曜日×時刻の客数実測(dowtime 2026)から、
// 人員を厚くすべき繁忙枠・絞れる閑散枠・時間帯バンドの人員配分目安を算出。
import { DT_STORES, WEEKS, HOUR_ORDER, cell, activeHours, HLABEL } from "@/lib/dowtime";

const YEAR = "2026";
export const SH_STORES = DT_STORES;

// 期間内(2026/1/1〜11/30)の曜日別日数。weekCd: 1=日..7=土。slot合計をこれで割り1日平均に。
function dayCountsByWeekCd(): Record<string, number> {
  const jsToWcd: Record<number, string> = { 0: "1", 1: "2", 2: "3", 3: "4", 4: "5", 5: "6", 6: "7" };
  const c: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0 };
  const d = new Date(Date.UTC(2026, 0, 1)), end = new Date(Date.UTC(2026, 10, 30));
  for (; d <= end; d.setUTCDate(d.getUTCDate() + 1)) c[jsToWcd[d.getUTCDay()]]++;
  return c;
}
const DAYC = dayCountsByWeekCd();

export type ShSlot = { weekCd: string; weekLabel: string; hour: number; hourLabel: string; kyaku: number; net: number; index: number };
export type ShBand = { key: string; label: string; kyaku: number; share: number };

// 帯定義は timeband.ts と統一（昼11-13 / アイドル14-16 / ディナー17-22 / 深夜23-翌10）。
const BANDS: { key: string; label: string; test: (h: number) => boolean }[] = [
  { key: "lunch", label: "ランチ (11-13時)", test: (h) => h >= 11 && h <= 13 },
  { key: "idle", label: "アイドル (14-16時)", test: (h) => h >= 14 && h <= 16 },
  { key: "dinner", label: "ディナー (17-22時)", test: (h) => h >= 17 && h <= 22 },
  { key: "late", label: "深夜 (23-翌10時)", test: (h) => h >= 23 || h <= 10 },
];

export type ShResult = {
  slots: ShSlot[]; peak: number; totalKyaku: number;
  focus: ShSlot[];   // 繁忙＝人員厚く（上位）
  slack: ShSlot[];   // 営業しているが薄い＝絞れる
  bands: ShBand[];
};

export function buildShift(cd: string): ShResult {
  const hours = activeHours(cd, YEAR);
  const slots: ShSlot[] = [];
  let peak = 0, totalKyaku = 0;
  for (const w of WEEKS) for (const h of hours) {
    const c = cell(cd, YEAR, w.cd, h);
    if (c.kyaku <= 0) continue;
    const days = DAYC[w.cd] || 1;
    const kyaku = c.kyaku / days, net = c.net / days; // 1日平均
    if (kyaku > peak) peak = kyaku;
    totalKyaku += kyaku;
    slots.push({ weekCd: w.cd, weekLabel: w.label, hour: h, hourLabel: HLABEL(h), kyaku, net, index: 0 });
  }
  for (const s of slots) s.index = peak > 0 ? (s.kyaku / peak) * 100 : 0;
  const byK = [...slots].sort((a, b) => b.kyaku - a.kyaku);
  const focus = byK.slice(0, 8);
  // 絞れる枠＝営業枠のうち客数がピーク比25%未満（＝人員を厚くする必要が薄い）
  const slack = slots.filter((s) => s.index < 25).sort((a, b) => a.kyaku - b.kyaku).slice(0, 8);
  const bands: ShBand[] = BANDS.map((b) => {
    const k = slots.filter((s) => b.test(s.hour)).reduce((t, s) => t + s.kyaku, 0);
    return { key: b.key, label: b.label, kyaku: k, share: totalKyaku > 0 ? (k / totalKyaku) * 100 : 0 };
  });
  return { slots, peak, totalKyaku, focus, slack, bands };
}

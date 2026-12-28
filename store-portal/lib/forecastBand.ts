// 着地予測の時間帯内訳。forecastBandData.json（当月/前年の時刻別）を集計し、
// 着地見込み総額を当月の時間帯構成比で按分する。
import RAW from "./forecastBandData.json";
import { BANDS, type BandKey } from "./timeband";
import { forecastStore, fcMain } from "./forecast";

type HourRow = { h: number; net: number; gross: number; kyaku: number };
type BStore = { name: string; curHours: HourRow[]; prevHours: HourRow[] };
const DATA = RAW as unknown as { month: string; prevMonth: string; stores: Record<string, BStore> };

const bandOfHour = (h: number): BandKey => {
  for (const b of BANDS) if (b.hours.includes(((h % 24) + 24) % 24)) return b.key;
  return "late";
};

function bandSums(hours: HourRow[]): Record<BandKey, number> {
  const acc: Record<BandKey, number> = { lunch: 0, idle: 0, dinner: 0, late: 0 };
  for (const r of hours) acc[bandOfHour(r.h)] += r.net;
  return acc;
}

export type BandFc = { key: BandKey; label: string; range: string; cls: string; curNet: number; share: number; fcNet: number; prevNet: number; yoyPct: number | null };

export function hasBandData(cd: string): boolean {
  const s = DATA.stores[cd];
  return !!s && s.curHours.reduce((t, r) => t + r.net, 0) > 0;
}

// 店舗の着地 時間帯内訳。着地見込み(主軸)を当月の時間帯構成比で按分。
export function bandForecast(cd: string): BandFc[] {
  const s = DATA.stores[cd]; if (!s) return [];
  const f = forecastStore(cd); const fcTotal = f ? fcMain(f) ?? f.curNet : 0;
  const cur = bandSums(s.curHours), prev = bandSums(s.prevHours);
  const curTot = BANDS.reduce((t, b) => t + cur[b.key], 0);
  const prevTot = BANDS.reduce((t, b) => t + prev[b.key], 0);
  return BANDS.map((b) => {
    const share = curTot > 0 ? cur[b.key] / curTot : 0;
    const fcNet = fcTotal * share;
    // 前年同帯の着地相当＝前年同月の該当帯合計
    const prevNet = prev[b.key];
    const yoyPct = prevNet > 0 ? (fcNet / prevNet) * 100 : null;
    return { key: b.key, label: b.label, range: b.range, cls: b.cls, curNet: cur[b.key], share, fcNet, prevNet, yoyPct };
  });
}

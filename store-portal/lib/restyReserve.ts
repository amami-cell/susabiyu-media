// Resty 予約データ（個人情報除去済みの集計 lib/restyData.json）をアプリ用に整形。
// レスティ予約台帳から取得した「当日・翌日」の予約スナップショットを、店舗×時間帯×経路で集計したもの。
// 氏名・電話・メモ等の個人情報は一切含まない（scripts/resty-aggregate.mjs で除去済み）。
import RAW from "./restyData.json";

export type RestyStore = {
  name: string; shopId: string;
  resCount: number; covers: number; children: number;
  avgParty: number; avgStay: number;
  bands: { lunch: number; idle: number; dinner: number; late: number };
  bandCovers: { lunch: number; idle: number; dinner: number; late: number };
  byHour: Record<string, { res: number; covers: number }>;
  channel: { net: number; staff: number; self: number; other: number };
};
export type RestyDate = {
  date: string; capturedAt: string | null;
  stores: RestyStore[];
  totals: {
    stores: number; resCount: number; covers: number; children: number;
    net: number; staff: number; self: number; other: number;
    bandCovers: { lunch: number; idle: number; dinner: number; late: number };
  };
};
export type RestyResult = {
  date: string; dow: string; capturedAt: string | null;
  totals: RestyDate["totals"];
  stores: RestyStore[];
  netShare: number;          // ネット予約の組数比率%
  avgParty: number;          // 全社 平均組人数
  hours: { h: number; res: number; covers: number }[];
  peakHour: number; peakCovers: number;
  bandLabels: { key: "lunch" | "idle" | "dinner" | "late"; lab: string }[];
  allDates: string[];
  collectedAt: string;
};

const DOW = ["日", "月", "火", "水", "木", "金", "土"];
const dowOf = (ymd: string) => {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return DOW[d.getDay()] ?? "";
};

const BAND_LABELS = [
  { key: "lunch" as const, lab: "ランチ(10-13)" },
  { key: "idle" as const, lab: "アイドル(14-16)" },
  { key: "dinner" as const, lab: "ディナー(17-21)" },
  { key: "late" as const, lab: "深夜(22-)" },
];

const _cache: Record<number, RestyResult> = {};

export function restyDates(): string[] {
  return (RAW as any).dates.map((d: RestyDate) => d.date);
}

// dateIdx 省略時は最新日（配列末尾）。
export function buildResty(dateIdx?: number): RestyResult {
  const dates: RestyDate[] = (RAW as any).dates || [];
  const idx = dateIdx == null ? dates.length - 1 : Math.max(0, Math.min(dateIdx, dates.length - 1));
  if (_cache[idx]) return _cache[idx];
  const d = dates[idx] || { date: "", capturedAt: null, stores: [], totals: { stores: 0, resCount: 0, covers: 0, children: 0, net: 0, staff: 0, self: 0, other: 0, bandCovers: { lunch: 0, idle: 0, dinner: 0, late: 0 } } };

  // 時刻別（全店合算）
  const hourMap: Record<number, { res: number; covers: number }> = {};
  for (const s of d.stores) {
    for (const [hh, v] of Object.entries(s.byHour || {})) {
      const h = +hh;
      (hourMap[h] ||= { res: 0, covers: 0 });
      hourMap[h].res += v.res; hourMap[h].covers += v.covers;
    }
  }
  const hours = Object.entries(hourMap)
    .map(([h, v]) => ({ h: +h, res: v.res, covers: v.covers }))
    .sort((a, b) => a.h - b.h);
  let peakHour = 0, peakCovers = 0;
  for (const h of hours) if (h.covers > peakCovers) { peakCovers = h.covers; peakHour = h.h; }

  const t = d.totals;
  const chTot = t.net + t.staff + t.self + t.other;
  const res: RestyResult = {
    date: d.date, dow: dowOf(d.date), capturedAt: d.capturedAt,
    totals: t,
    stores: d.stores,
    netShare: chTot > 0 ? Math.round((t.net / chTot) * 1000) / 10 : 0,
    avgParty: t.resCount > 0 ? Math.round((t.covers / t.resCount) * 10) / 10 : 0,
    hours, peakHour, peakCovers,
    bandLabels: BAND_LABELS,
    allDates: dates.map((x) => x.date),
    collectedAt: (RAW as any).collectedAt || "",
  };
  _cache[idx] = res;
  return res;
}

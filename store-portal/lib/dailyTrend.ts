// 日次売上トレンド・異常検知。lib/dailyData.json（店舗×日の売上から集計した曜日別平均・異常日）を整形。
import RAW from "./dailyData.json";

type LowDay = { m: number; day: number; week: string; sales: number; ratio: number };
export type DtStore = {
  cd: string; name: string; ini: boolean;
  openDays: number; avgDaily: number; closedCount: number; yoy: number | null;
  byDow: Record<string, number>; lowCount: number; highCount: number; low: LowDay[]; high: LowDay[];
};
export type DtResult = {
  period: string; year: string; dow: string[];
  stores: DtStore[];               // 急落日が多い順
  companyDow: { w: string; avg: number; idx: number }[]; // 全社 曜日別（平均日商の合計・指数）
  worstDays: (LowDay & { name: string; cd: string })[];  // 全店の急落日 ワースト
  totals: { stores: number; low: number; high: number; closed: number; bestDow: string; worstDow: string };
};

let _cache: DtResult | null = null;

export function buildDailyTrend(): DtResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const DOW: string[] = raw.dow || ["月", "火", "水", "木", "金", "土", "日"];
  const stores: DtStore[] = (raw.stores || []).map((s: any) => ({
    cd: s.cd, name: s.name, ini: !!s.ini,
    openDays: s.openDays || 0, avgDaily: s.avgDaily || 0, closedCount: s.closedCount || 0, yoy: s.yoy ?? null,
    byDow: s.byDow || {}, lowCount: s.lowCount || 0, highCount: s.highCount || 0, low: s.low || [], high: s.high || [],
  }));

  // 全社 曜日別（各店の曜日別平均日商の合計）
  const dowSum: Record<string, number> = {}; for (const w of DOW) dowSum[w] = 0;
  for (const s of stores) for (const w of DOW) dowSum[w] += s.byDow[w] || 0;
  const dowVals = DOW.map((w) => dowSum[w]);
  const dowAvg = dowVals.reduce((a, b) => a + b, 0) / (dowVals.length || 1) || 1;
  const companyDow = DOW.map((w) => ({ w, avg: Math.round(dowSum[w]), idx: Math.round((dowSum[w] / dowAvg) * 100) }));
  let bestDow = DOW[0], worstDow = DOW[0];
  for (const w of DOW) { if (dowSum[w] > dowSum[bestDow]) bestDow = w; if (dowSum[w] < dowSum[worstDow]) worstDow = w; }

  const worstDays = stores.flatMap((s) => (s.low || []).map((d) => ({ ...d, name: s.name, cd: s.cd })))
    .sort((a, b) => a.ratio - b.ratio).slice(0, 30);

  const byLow = [...stores].sort((a, b) => b.lowCount - a.lowCount);

  _cache = {
    period: raw.period || "", year: String(raw.year || ""), dow: DOW,
    stores: byLow,
    companyDow, worstDays,
    totals: {
      stores: stores.length,
      low: stores.reduce((a, s) => a + s.lowCount, 0),
      high: stores.reduce((a, s) => a + s.highCount, 0),
      closed: stores.reduce((a, s) => a + s.closedCount, 0),
      bestDow, worstDow,
    },
  };
  return _cache;
}

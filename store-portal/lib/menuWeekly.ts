// 週別メニュー販売数推移（FW#69）。戦略商品8品の週次出数（fn28を週レンジ集計）。
// データ: { strat:[名], weeks:[週ラベル], series:{名:[全社週次]}, byStore:{cd:{name,series}} }
import RAW from "./menuWeeklyData.json";

type WData = { strat: string[]; weeks: string[]; collectedAt: string; series: Record<string, number[]>; byStore: Record<string, { name: string; series: Record<string, number[]> }> };
const DATA = RAW as unknown as WData;

export const MW_STRAT = DATA.strat;
export const MW_WEEKS = DATA.weeks;
export const MW_COLLECTED = DATA.collectedAt;
export type MwStore = { cd: string; name: string };
export const MW_STORES: MwStore[] = Object.entries(DATA.byStore).map(([cd, s]) => ({ cd, name: s.name }));

export type ItemSeries = { name: string; weekly: number[]; total: number; trendPct: number | null };

// 前半（最初3週）平均 vs 後半（最後3週）平均の変化率
function trend(weekly: number[]): number | null {
  const n = weekly.length; if (n < 4) return null;
  const k = Math.min(3, Math.floor(n / 2));
  const head = weekly.slice(0, k), tail = weekly.slice(n - k);
  const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const h = avg(head); if (h <= 0) return null;
  return (avg(tail) / h) * 100;
}

export function seriesFor(cd: string | "all"): ItemSeries[] {
  const src = cd === "all" ? DATA.series : (DATA.byStore[cd]?.series ?? {});
  return MW_STRAT.map((name) => {
    const weekly = src[name] ?? MW_WEEKS.map(() => 0);
    return { name, weekly, total: weekly.reduce((s, x) => s + x, 0), trendPct: trend(weekly) };
  }).sort((a, b) => b.total - a.total);
}

// 月次トレンド異常検知。ABC実績の月次売上（税抜）を1日あたりに換算し、
// 直近月が直近3ヶ月平均からどれだけ急落/急伸したかを検知。崩れ始めた店の早期警戒に。
//   売上/日 を使い月の日数差を除去。deltaPct = 直近月(11月) ÷ 直近3ヶ月平均 − 1
import { ABC_REAL } from "@/lib/abcReal";
import { FW_STORES, FW_STORE_BY_CD } from "@/lib/fwStores";
import { prevStoreMonthUriage, yoyPct } from "@/lib/abcPrev";

export const DROP = -0.08; // 急落しきい値
export const SURGE = 0.08; // 急伸しきい値
const normNm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO_CD = Object.fromEntries(FW_STORES.map((s) => [normNm(s.name), s.cd]));

type CatRow = { month: number; uriage: number; days: number };
type StoreYear = Record<string, CatRow[]>;

export type TaStatus = "drop" | "surge" | "stable";
export type TaRow = {
  cd: string; name: string; ini: boolean;
  series: (number | null)[];   // 1〜11月の 売上/日（万円単位でなく実額）
  latest: number; trail: number; deltaPct: number;
  monthlyImpact: number;       // 直近月の売上影響（＝(latest−trail)×当月日数）
  status: TaStatus;
  latestMonth: number;         // 直近データ月（1-11）
  yoyLatest: number | null;    // 直近月の前年同月比(%)（2025 ABC・税抜売上）
};

function dailySeries(y: StoreYear): { series: (number | null)[]; daysByMonth: (number | null)[] } {
  const series: (number | null)[] = [];
  const daysByMonth: (number | null)[] = [];
  for (let mo = 1; mo <= 11; mo++) {
    let u = 0, days = 0;
    for (const cat of Object.keys(y)) {
      const r = y[cat].find((x) => x.month === mo);
      if (r && r.uriage > 0) { u += r.uriage; if (r.days > days) days = r.days; }
    }
    series.push(u > 0 && days > 0 ? u / days : null);
    daysByMonth.push(days > 0 ? days : null);
  }
  return { series, daysByMonth };
}

export function buildTrendAlerts(): TaRow[] {
  const out: TaRow[] = [];
  for (const [name, year] of Object.entries(ABC_REAL as Record<string, StoreYear>)) {
    const cd = NAME_TO_CD[normNm(name)];
    if (!cd) continue;
    const { series, daysByMonth } = dailySeries(year);
    const idx = [...series.keys()].filter((i) => series[i] != null);
    if (idx.length < 4) continue;
    const li = idx[idx.length - 1];
    const latest = series[li] as number;
    const trailIdx = idx.slice(0, -1).slice(-3);
    const trail = trailIdx.reduce((s, i) => s + (series[i] as number), 0) / trailIdx.length;
    if (!(trail > 0)) continue;
    const deltaPct = latest / trail - 1;
    const days = daysByMonth[li] ?? 30;
    const monthlyImpact = (latest - trail) * days;
    const status: TaStatus = deltaPct <= DROP ? "drop" : deltaPct >= SURGE ? "surge" : "stable";
    const latestMonth = li + 1;
    const curMonthTotal = latest * days; // 直近月の2026総売上(税抜)
    const yoyLatest = yoyPct(curMonthTotal, prevStoreMonthUriage(name, latestMonth));
    out.push({ cd, name: FW_STORE_BY_CD[cd]?.name ?? name, ini: FW_STORE_BY_CD[cd]?.ini ?? false, series, latest, trail, deltaPct, monthlyImpact, status, latestMonth, yoyLatest });
  }
  // 急落（悪い順）→ 急伸（良い順）→ 安定
  const rank = (s: TaStatus) => (s === "drop" ? 0 : s === "surge" ? 2 : 1);
  return out.sort((a, b) => rank(a.status) - rank(b.status) || a.deltaPct - b.deltaPct);
}

export type TaSummary = { n: number; drop: number; surge: number; stable: number; dropImpact: number };
export function taSummary(rows: TaRow[]): TaSummary {
  const s: TaSummary = { n: rows.length, drop: 0, surge: 0, stable: 0, dropImpact: 0 };
  for (const r of rows) {
    s[r.status]++;
    if (r.status === "drop") s.dropImpact += r.monthlyImpact; // 負値
  }
  return s;
}

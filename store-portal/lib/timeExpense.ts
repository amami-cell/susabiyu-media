// 時間帯別 人件費・貢献利益。FW TimeZoneExpense（lib/timeExpenseData.json）を全社集計。
// 時間帯別の 売上・人件費・人時 から、人件費率と貢献利益（売上×粗利率−人件費）を算出。
// ※人件費は「時間帯配賦の実働人件費」。総人件費（社保・固定給込み）とは定義が異なる点に注意。
import RAW from "./timeExpenseData.json";
import { buildProfitLoss } from "./profitLoss";

type Cell = { sales: number; expense: number; people: number };
export type TeBand = { key: string; lab: string; sales: number; expense: number; people: number; laborRate: number; contrib: number; salesShare: number };
export type TeHour = { h: number; sales: number; expense: number; people: number; laborRate: number; contrib: number };
export type TeResult = {
  period: string; marginRate: number;
  totals: { sales: number; expense: number; people: number; laborRate: number; contrib: number };
  bands: TeBand[]; hours: TeHour[];
  worstHour: { h: number; laborRate: number } | null;
};

// 帯定義は timeband.ts と統一（昼11-13 / アイドル14-16 / ディナー17-22 / 深夜23-翌10）。
// 収集済みの byBand（旧定義: 昼10-13/夜17-21/深夜22-）は使わず、byHour から正準帯で再集計する。
const BANDS = [
  { key: "lunch", lab: "ランチ (11-13時)" },
  { key: "idle", lab: "アイドル (14-16時)" },
  { key: "dinner", lab: "ディナー (17-22時)" },
  { key: "late", lab: "深夜 (23-翌10時)" },
];
const bandOfHour = (h: number): string => { const hh = ((h % 24) + 24) % 24; return hh >= 11 && hh <= 13 ? "lunch" : hh >= 14 && hh <= 16 ? "idle" : hh >= 17 && hh <= 22 ? "dinner" : "late"; };

let _cache: TeResult | null = null;

export function buildTimeExpense(): TeResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const pl = buildProfitLoss();
  const marginRate = pl.totals.sales > 0 ? (100 - pl.totals.costRate) / 100 : 0.7;

  const bandAgg: Record<string, Cell> = { lunch: { sales: 0, expense: 0, people: 0 }, idle: { sales: 0, expense: 0, people: 0 }, dinner: { sales: 0, expense: 0, people: 0 }, late: { sales: 0, expense: 0, people: 0 } };
  const hourAgg: Record<number, Cell> = {};
  for (const s of raw.stores || []) {
    for (const [hh, v] of Object.entries(s.byHour || {})) {
      const c = v as Cell; const h = +hh;
      (hourAgg[h] ||= { sales: 0, expense: 0, people: 0 });
      hourAgg[h].sales += c.sales; hourAgg[h].expense += c.expense; hourAgg[h].people += c.people;
      const b = bandAgg[bandOfHour(h)];
      b.sales += c.sales; b.expense += c.expense; b.people += c.people;
    }
  }

  const mkBand = (key: string, lab: string): TeBand => {
    const c = bandAgg[key];
    return { key, lab, sales: c.sales, expense: c.expense, people: c.people,
      laborRate: c.sales > 0 ? Math.round((c.expense / c.sales) * 1000) / 10 : 0,
      contrib: Math.round(c.sales * marginRate - c.expense), salesShare: 0 };
  };
  const bands = BANDS.map((b) => mkBand(b.key, b.lab));
  const totSales = bands.reduce((s, b) => s + b.sales, 0) || 1;
  for (const b of bands) b.salesShare = Math.round((b.sales / totSales) * 1000) / 10;

  const hours: TeHour[] = Object.entries(hourAgg).map(([h, c]) => ({
    h: +h, sales: c.sales, expense: c.expense, people: c.people,
    laborRate: c.sales > 0 ? Math.round((c.expense / c.sales) * 1000) / 10 : 0,
    contrib: Math.round(c.sales * marginRate - c.expense),
  })).sort((a, b) => a.h - b.h);

  const tExpense = bands.reduce((s, b) => s + b.expense, 0);
  const tPeople = bands.reduce((s, b) => s + b.people, 0);
  // 人件費率が最も高い時間帯（売上がある程度ある時刻のみ）
  let worst: TeResult["worstHour"] = null;
  for (const hr of hours) if (hr.sales > totSales * 0.01 && (!worst || hr.laborRate > worst.laborRate)) worst = { h: hr.h, laborRate: hr.laborRate };

  _cache = {
    period: raw.period || "", marginRate: Math.round(marginRate * 1000) / 10,
    totals: { sales: totSales, expense: tExpense, people: tPeople, laborRate: totSales > 0 ? Math.round((tExpense / totSales) * 1000) / 10 : 0, contrib: Math.round(totSales * marginRate - tExpense) },
    bands, hours, worstHour: worst,
  };
  return _cache;
}

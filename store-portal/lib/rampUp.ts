// 期中オープン店 成長カーブ：plMonthly から、前年(2025)実績が無い＝2026年に立ち上がった店や、
//   期の途中から売上が立った店を検出し、月次売上の立ち上がり（ランプアップ）を可視化。
//   成熟店（通年稼働店）の月商中央値を基準に、到達度（直近3ヶ月平均 ÷ 成熟店中央値）も表示。
import PLM from "./plMonthly.json";

type Mo = { m: number; sales: number; gross: number; profit: number };
type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: Mo[]; "2026"?: Mo[] };

export type RuMonth = { m: number; sales: number; profit: number; active: boolean };
export type RuRow = {
  cd: string; name: string; ini: boolean;
  openMonth: number; monthsOpen: number; isNew2026: boolean;
  months: RuMonth[];
  firstSales: number; recentAvg: number; growthPct: number | null; // 初月→直近
  maturity: number | null;  // 直近3ヶ月平均 ÷ 成熟店 月商中央値 (%)
  latestProfit: number;
};
export type RuResult = {
  matureMedianMonthly: number;
  rows: RuRow[];   // 新しい順（openMonth 降順）
  count: number;
};

let _cache: RuResult | null = null;

export function buildRampUp(): RuResult {
  if (_cache) return _cache;
  const stores = (PLM as { stores: PlmStore[] }).stores;

  // 成熟店 = 2025実績あり かつ 2026が11ヶ月そろう。その月商中央値を基準に。
  const matureMonthly: number[] = [];
  for (const s of stores) {
    const y26 = s["2026"] || [], y25 = s["2025"] || [];
    const active26 = y26.filter((r) => r.sales > 0);
    if (y25.length >= 6 && active26.length >= 10) {
      for (const r of active26) matureMonthly.push(r.sales);
    }
  }
  matureMonthly.sort((a, b) => a - b);
  const matureMed = matureMonthly.length ? matureMonthly[Math.floor(matureMonthly.length / 2)] : 0;

  const rows: RuRow[] = [];
  for (const s of stores) {
    const y26 = s["2026"] || [], y25 = s["2025"] || [];
    const active = y26.filter((r) => r.sales > 0).sort((a, b) => a.m - b.m);
    if (!active.length) continue;
    const openMonth = active[0].m;
    const isNew2026 = (y25.filter((r) => r.sales > 0).length === 0);
    // 期中オープン判定：前年実績なし、または1〜3月に売上が無く途中から立ち上がり
    const openedMid = isNew2026 || openMonth >= 2;
    if (!openedMid) continue;

    const months: RuMonth[] = [...y26].sort((a, b) => a.m - b.m).map((r) => ({ m: r.m, sales: r.sales, profit: r.profit, active: r.sales > 0 }));
    const firstSales = active[0].sales;
    const recent = active.slice(-3);
    const recentAvg = recent.reduce((a, r) => a + r.sales, 0) / recent.length;
    const growthPct = firstSales > 0 ? Math.round((recentAvg / firstSales - 1) * 100) : null;
    const maturity = matureMed > 0 ? Math.round((recentAvg / matureMed) * 100) : null;
    rows.push({
      cd: s.cd, name: s.name, ini: s.ini,
      openMonth, monthsOpen: active.length, isNew2026,
      months, firstSales, recentAvg: Math.round(recentAvg), growthPct, maturity,
      latestProfit: active[active.length - 1].profit,
    });
  }
  rows.sort((a, b) => b.openMonth - a.openMonth || (b.maturity ?? 0) - (a.maturity ?? 0));

  _cache = { matureMedianMonthly: Math.round(matureMed), rows, count: rows.length };
  return _cache;
}

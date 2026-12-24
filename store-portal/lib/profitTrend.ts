// 月次 利益・FL・人時トレンド。2026年内の月別P&L（plMonthly）＋人時（laborData）から
// 全社の月次推移と、利益率が悪化しつつある店を抽出。
import PLM from "./plMonthly.json";
import LAB from "./laborData.json";

type MRow = { m: number; sales: number; kyaku: number; gross: number; labor: number; fl: number; sga: number; profit: number };
export type TrendMonth = { m: number; sales: number; flRate: number; opRate: number; jiUriage: number };
export type TrendStore = { cd: string; name: string; ini: boolean; opEarly: number; opLate: number; opDelta: number; flEarly: number; flLate: number; flDelta: number; months: { m: number; opRate: number }[] };
export type TrendResult = {
  months: number[];
  company: TrendMonth[];
  worst: TrendStore[]; // 利益率悪化が大きい順
  worsenCount: number;
};

const rate = (x: number, s: number) => (s > 0 ? Math.round((x / s) * 1000) / 10 : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

let _cache: TrendResult | null = null;

export function buildProfitTrend(): TrendResult {
  if (_cache) return _cache;
  const plm: any = PLM;
  const lab: any = LAB;
  const mset = new Set<number>();
  for (const st of plm.stores || []) for (const r of st["2026"] || []) mset.add(r.m);
  const months = Array.from(mset).sort((a, b) => a - b);

  // 全社月次：P&L
  const company: TrendMonth[] = months.map((m) => {
    let sales = 0, fl = 0, profit = 0;
    for (const st of plm.stores || []) {
      const row = (st["2026"] || []).find((r: MRow) => r.m === m);
      if (row && row.sales > 0 && row.gross > 0) { sales += row.sales; fl += row.fl; profit += row.profit; }
    }
    // 人時売上高（laborData）
    let lsales = 0, lhours = 0;
    for (const st of lab.stores || []) {
      const row = (st.months || []).find((r: any) => r.m === m);
      if (row) { lsales += row.sales || 0; lhours += row.hours || 0; }
    }
    return { m, sales, flRate: rate(fl, sales), opRate: rate(profit, sales), jiUriage: lhours > 0 ? Math.round(lsales / lhours) : 0 };
  });

  // 店舗別：利益率・FL率の 序盤3ヶ月 vs 直近3ヶ月
  const stores: TrendStore[] = [];
  for (const st of plm.stores || []) {
    const rows: MRow[] = (st["2026"] || []).filter((r: MRow) => r.sales > 0 && r.gross > 0).sort((a: MRow, b: MRow) => a.m - b.m);
    if (rows.length < 4) continue;
    const mrows = rows.map((r) => ({ m: r.m, opRate: rate(r.profit, r.sales), flRate: rate(r.fl, r.sales) }));
    const early = mrows.slice(0, 3), late = mrows.slice(-3);
    const opEarly = Math.round(avg(early.map((r) => r.opRate)) * 10) / 10, opLate = Math.round(avg(late.map((r) => r.opRate)) * 10) / 10;
    const flEarly = Math.round(avg(early.map((r) => r.flRate)) * 10) / 10, flLate = Math.round(avg(late.map((r) => r.flRate)) * 10) / 10;
    stores.push({
      cd: st.cd, name: st.name, ini: !!st.ini,
      opEarly, opLate, opDelta: Math.round((opLate - opEarly) * 10) / 10,
      flEarly, flLate, flDelta: Math.round((flLate - flEarly) * 10) / 10,
      months: mrows.map((r) => ({ m: r.m, opRate: r.opRate })),
    });
  }
  stores.sort((a, b) => a.opDelta - b.opDelta);

  _cache = { months, company, worst: stores, worsenCount: stores.filter((s) => s.opDelta < 0).length };
  return _cache;
}

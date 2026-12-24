// 月次 全社KPIコックピット。ABC実績（イニシ全店・全カテゴリ）を月次集計し、売上・客数・客単価・
// 原価率を前年重ねで時系列表示。客数はアラカルト基準（ほぼ全来店がアラカルトを注文するため店客数の近似）。
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "./abcReal";
import { CM_CATS } from "./catmix";
import { prevMonth } from "./abcPrev";
import { ABC_PREV_YEAR } from "./abcPrev";

type Row = { month: number; uriage: number; genkaritsu: number; kyakusu: number };
const curRows = (name: string, cat: string): Row[] => ((ABC_REAL[name] as unknown as Record<string, Row[]>)[cat] ?? []);

export type KpiMonth = {
  m: number;
  sales: number; kyaku: number; tanka: number; costRate: number;
  pSales: number | null; pKyaku: number | null; pTanka: number | null; pCostRate: number | null;
  yoySales: number | null; yoyKyaku: number | null; yoyTanka: number | null; costRateDelta: number | null;
};

export type KpiCockpitResult = {
  months: KpiMonth[];
  totals: { sales: number; kyaku: number; tanka: number; costRate: number; pSales: number; pKyaku: number; pTanka: number; pCostRate: number };
  prevYear: number;
};

function agg(year: "cur" | "prev", m: number) {
  let sales = 0, cost = 0, kyaku = 0, has = false;
  for (const name of ABC_STORES) {
    if (year === "cur") {
      for (const c of CM_CATS) { const r = curRows(name, c).find((x) => x.month === m); if (r) { sales += r.uriage || 0; cost += (r.uriage || 0) * ((r.genkaritsu || 0) / 100); } }
      const a = curRows(name, "arakaruto").find((x) => x.month === m); if (a) kyaku += a.kyakusu || 0;
    } else {
      for (const c of CM_CATS) { const r = prevMonth(name, c, m); if (r) { sales += r.uriage || 0; cost += (r.uriage || 0) * ((r.genkaritsu || 0) / 100); has = true; } }
      const a = prevMonth(name, "arakaruto", m); if (a) kyaku += a.kyakusu || 0;
    }
  }
  return { sales, cost, kyaku, has: year === "cur" ? sales > 0 : has };
}

let _cache: KpiCockpitResult | null = null;

export function buildKpiCockpit(): KpiCockpitResult {
  if (_cache) return _cache;
  const months: KpiMonth[] = [];
  let tS = 0, tC = 0, tK = 0, tpS = 0, tpC = 0, tpK = 0;
  for (let m = 1; m <= ABC_MONTHS_WITH_DATA; m++) {
    const c = agg("cur", m), p = agg("prev", m);
    const sales = c.sales, kyaku = c.kyaku, tanka = kyaku > 0 ? sales / kyaku : 0, costRate = sales > 0 ? (c.cost / sales) * 100 : 0;
    const pSales = p.has ? p.sales : null, pKyaku = p.has ? p.kyaku : null;
    const pTanka = pKyaku ? (p.sales / pKyaku) : null, pCostRate = p.has && p.sales > 0 ? (p.cost / p.sales) * 100 : null;
    months.push({
      m, sales, kyaku, tanka, costRate, pSales, pKyaku, pTanka, pCostRate,
      yoySales: pSales ? (sales / pSales) * 100 : null,
      yoyKyaku: pKyaku ? (kyaku / pKyaku) * 100 : null,
      yoyTanka: pTanka ? (tanka / pTanka) * 100 : null,
      costRateDelta: pCostRate != null ? costRate - pCostRate : null,
    });
    tS += sales; tC += c.cost; tK += kyaku;
    if (p.has) { tpS += p.sales; tpC += p.cost; tpK += p.kyaku; }
  }
  _cache = {
    months,
    totals: {
      sales: tS, kyaku: tK, tanka: tK > 0 ? tS / tK : 0, costRate: tS > 0 ? (tC / tS) * 100 : 0,
      pSales: tpS, pKyaku: tpK, pTanka: tpK > 0 ? tpS / tpK : 0, pCostRate: tpS > 0 ? (tpC / tpS) * 100 : 0,
    },
    prevYear: ABC_PREV_YEAR,
  };
  return _cache;
}

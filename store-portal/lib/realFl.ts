// 実FL統合ランキング：実原価率（Infomart実仕入）＋人件費率（FW）＝「本当のFL率」。
//   多くのページはFL=理論原価＋人件費。本ページは実仕入ベースの実FLを算出し、理論FLとの差も表示。
import { buildPurchaseCost } from "./purchaseCost";
import { buildLaborMetrics } from "./laborMetrics";

export type RfRow = {
  cd: string; name: string; ini: boolean;
  sales: number; actualCostRate: number; theoCostRate: number; laborRate: number;
  realFl: number; theoFl: number; gapFl: number;  // 実FL, 理論FL, 差(実-理論)
};
export type RfResult = {
  periodLabel: string;
  rows: RfRow[];
  avgRealFl: number; avgTheoFl: number;
  totSales: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: RfResult | null = null;

export function buildRealFl(): RfResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const lab = buildLaborMetrics();
  const labByCd: Record<string, number> = {};
  for (const s of lab.stores) labByCd[s.cd] = s.laborRate;

  const rows: RfRow[] = [];
  for (const p of pc.rows) {
    const laborRate = labByCd[p.cd];
    if (laborRate == null || laborRate <= 0) continue; // 人件費率が取れる店のみ
    const realFl = p.actualRate + laborRate;
    const theoFl = p.theoRate + laborRate;
    rows.push({
      cd: p.cd, name: p.name, ini: p.ini,
      sales: p.sales, actualCostRate: p.actualRate, theoCostRate: p.theoRate, laborRate: r1(laborRate),
      realFl: r1(realFl), theoFl: r1(theoFl), gapFl: r1(realFl - theoFl),
    });
  }
  rows.sort((a, b) => b.realFl - a.realFl); // 実FLが高い（危険）順

  const wsum = (f: (r: RfRow) => number) => rows.reduce((a, r) => a + f(r) * r.sales, 0);
  const totSales = rows.reduce((a, r) => a + r.sales, 0) || 1;
  _cache = {
    periodLabel: pc.periodLabel, rows,
    avgRealFl: r1(wsum((r) => r.realFl) / totSales),
    avgTheoFl: r1(wsum((r) => r.theoFl) / totSales),
    totSales,
  };
  return _cache;
}

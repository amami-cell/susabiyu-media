// 損益分岐点（BEP）・安全余裕率。既存の店舗別P&L（profitLoss）から計算（追加収集なし）。
// 変動費＝原価、固定費＝人件費＋販管費 とみなす簡易モデル（店舗段階）。
// 限界利益率＝粗利率、損益分岐点売上＝固定費÷粗利率、安全余裕率＝店舗利益÷粗利。
import { buildProfitLoss } from "./profitLoss";

export type BeStore = {
  cd: string; name: string; ini: boolean;
  sales: number; grossProfit: number; marginRate: number; // 粗利率(=限界利益率)%
  fixedCost: number; bep: number; bepRate: number;         // 固定費・損益分岐点売上・BEP達成率(売上/BEP %)
  safetyMargin: number;                                     // 安全余裕率%（あと何%売上減で赤字）
  opProfit: number;
  status: "crit" | "warn" | "ok";                          // crit=赤字, warn=安全余裕率<15%, ok
};
export type BeResult = {
  period: string; year: string;
  stores: BeStore[];
  totals: { stores: number; sales: number; fixedCost: number; grossProfit: number; bep: number; safetyMargin: number; opProfit: number; marginRate: number };
  crit: number; warn: number;
};

let _cache: BeResult | null = null;

export function buildBreakeven(): BeResult {
  if (_cache) return _cache;
  const pl = buildProfitLoss();
  const stores: BeStore[] = pl.stores.map((s) => {
    const marginRate = s.sales > 0 ? s.grossProfit / s.sales : 0;
    const fixedCost = s.laborSub + s.sgaTotal;
    const bep = marginRate > 0 ? Math.round(fixedCost / marginRate) : 0;
    const safety = s.grossProfit > 0 ? (s.opProfit / s.grossProfit) * 100 : (s.opProfit < 0 ? -999 : 0);
    const status: BeStore["status"] = s.opProfit < 0 ? "crit" : safety < 15 ? "warn" : "ok";
    return {
      cd: s.cd, name: s.name, ini: s.ini,
      sales: s.sales, grossProfit: s.grossProfit, marginRate: Math.round(marginRate * 1000) / 10,
      fixedCost, bep, bepRate: bep > 0 ? Math.round((s.sales / bep) * 1000) / 10 : 0,
      safetyMargin: Math.round(safety * 10) / 10,
      opProfit: s.opProfit, status,
    };
  }).sort((a, b) => a.safetyMargin - b.safetyMargin); // 危険な店（安全余裕率が低い）を上に

  const t = pl.totals;
  const tFixed = pl.stores.reduce((s, x) => s + x.laborSub + x.sgaTotal, 0);
  const tMargin = t.sales > 0 ? t.grossProfit / t.sales : 0;
  const tBep = tMargin > 0 ? Math.round(tFixed / tMargin) : 0;
  _cache = {
    period: pl.period, year: pl.year,
    stores,
    totals: {
      stores: stores.length, sales: t.sales, fixedCost: tFixed, grossProfit: t.grossProfit, bep: tBep,
      safetyMargin: t.grossProfit > 0 ? Math.round((t.opProfit / t.grossProfit) * 1000) / 10 : 0,
      opProfit: t.opProfit, marginRate: Math.round(tMargin * 1000) / 10,
    },
    crit: stores.filter((s) => s.status === "crit").length,
    warn: stores.filter((s) => s.status === "warn").length,
  };
  return _cache;
}

// 統合利益リカバリー（実原価ベース）：店舗ごとに3レバーの利益余地を金額化し、打ち手を優先順位化。
//   ① 原価削減余地 … 実原価率をベスト水準/理論まで（costImpact）
//   ② 人件費最適化余地 … 人件費率をベスト水準（25%ile）まで（laborMetrics）
//   ③ 売上回復余地 … 前年同月割れ分を取り戻した時の粗利（plMonthly 共通月）
//   主打ち手＝3レバーで最大の余地。※潜在ポテンシャル(potentialHub)は理論原価ベース、本ページは実仕入ベースで補完。
import { buildCostImpact } from "./costImpact";
import { buildLaborMetrics } from "./laborMetrics";
import PLM from "./plMonthly.json";

type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: { m: number; sales: number; gross: number }[]; "2026"?: { m: number; sales: number; gross: number }[] };

export type PrRow = {
  cd: string; name: string; ini: boolean;
  costSave: number; laborSave: number; salesSave: number; total: number;
  topLever: "原価" | "人件費" | "売上"; topAmount: number;
};
export type PrResult = {
  periodLabel: string;
  bestLaborRate: number;
  rows: PrRow[];
  totCost: number; totLabor: number; totSales: number; totAll: number;
};

let _cache: PrResult | null = null;

export function buildProfitRecovery(): PrResult {
  if (_cache) return _cache;
  const ci = buildCostImpact();
  const lab = buildLaborMetrics();
  const labByCd: Record<string, { laborRate: number; sales: number }> = {};
  for (const s of lab.stores) labByCd[s.cd] = { laborRate: s.laborRate, sales: s.sales };

  // 人件費ベスト水準（25%ile）
  const lr = lab.stores.map((s) => s.laborRate).filter((x) => x > 0).sort((a, b) => a - b);
  const bestLabor = lr.length ? lr[Math.floor(lr.length * 0.25)] : 0;

  // 前年同月割れ分の粗利回復（plMonthly 共通月）
  const salesSaveByCd: Record<string, number> = {};
  for (const s of (PLM as { stores: PlmStore[] }).stores) {
    const y26 = s["2026"] || [], y25 = s["2025"] || [];
    if (!y26.length || !y25.length) continue;
    const m25 = new Map(y25.map((r) => [r.m, r]));
    let lost = 0, grossNum = 0, salesDen = 0;
    for (const r of y26) {
      const p = m25.get(r.m); if (!p) continue;
      lost += Math.max(0, p.sales - r.sales);
      grossNum += r.gross; salesDen += r.sales;
    }
    const gm = salesDen > 0 ? grossNum / salesDen : 0.65;
    salesSaveByCd[s.cd] = Math.round(lost * gm);
  }

  const rows: PrRow[] = ci.rows.map((c) => {
    const costSave = c.saveBest;
    const l = labByCd[c.cd];
    const laborSave = l ? Math.max(0, Math.round(l.sales * (l.laborRate - bestLabor) / 100)) : 0;
    const salesSave = salesSaveByCd[c.cd] || 0;
    const total = costSave + laborSave + salesSave;
    const levers: [PrRow["topLever"], number][] = [["原価", costSave], ["人件費", laborSave], ["売上", salesSave]];
    levers.sort((a, b) => b[1] - a[1]);
    return { cd: c.cd, name: c.name, ini: c.ini, costSave, laborSave, salesSave, total, topLever: levers[0][0], topAmount: levers[0][1] };
  }).sort((a, b) => b.total - a.total);

  const sum = (f: (r: PrRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  _cache = {
    periodLabel: ci.periodLabel,
    bestLaborRate: Math.round(bestLabor * 10) / 10,
    rows,
    totCost: sum((r) => r.costSave), totLabor: sum((r) => r.laborSave), totSales: sum((r) => r.salesSave), totAll: sum((r) => r.total),
  };
  return _cache;
}

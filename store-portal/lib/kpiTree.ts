// KPI分解ツリー。売上=客数×客単価。前年差を「客数要因」「客単価要因」に厳密分解し、
// さらに各要因をプラス寄与店／マイナス寄与店へ枝分かれさせる。yoyBreak を再利用。
import { computeYoyRows, yoyTotals, type YoyRow, type YoyTotals } from "@/lib/yoyBreak";

export type FactorBranch = {
  total: number;            // 要因合計
  posSum: number; negSum: number;
  posStores: { cd: string; name: string; ini: boolean; v: number }[]; // 寄与プラス（降順）
  negStores: { cd: string; name: string; ini: boolean; v: number }[]; // 寄与マイナス（昇順）
};
export type KpiTree = {
  totals: YoyTotals;
  yoySalesPct: number; yoyKyakuPct: number; yoyTankaPct: number;
  kyaku: FactorBranch;   // 客数要因
  tanka: FactorBranch;   // 客単価要因
  n: number;
};

function branch(rows: YoyRow[], pick: (r: YoyRow) => number): FactorBranch {
  const vals = rows.map((r) => ({ cd: r.cd, name: r.name, ini: r.ini, v: pick(r) }));
  const pos = vals.filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const neg = vals.filter((x) => x.v < 0).sort((a, b) => a.v - b.v);
  return {
    total: vals.reduce((s, x) => s + x.v, 0),
    posSum: pos.reduce((s, x) => s + x.v, 0),
    negSum: neg.reduce((s, x) => s + x.v, 0),
    posStores: pos, negStores: neg,
  };
}

export function buildKpiTree(opts?: { activeOnly?: boolean; iniOnly?: boolean }): KpiTree {
  let rows = computeYoyRows({ activeOnly: opts?.activeOnly ?? true });
  if (opts?.iniOnly) rows = rows.filter((r) => r.ini);
  const totals = yoyTotals(rows);
  // 全社の合算 客数・客単価（加重）
  const K1 = rows.reduce((s, r) => s + r.K1, 0), K0 = rows.reduce((s, r) => s + r.K0, 0);
  const T1 = totals.S1 / Math.max(1, K1), T0 = totals.S0 / Math.max(1, K0);
  return {
    totals,
    yoySalesPct: totals.S0 > 0 ? (totals.S1 / totals.S0) * 100 : 0,
    yoyKyakuPct: K0 > 0 ? (K1 / K0) * 100 : 0,
    yoyTankaPct: T0 > 0 ? (T1 / T0) * 100 : 0,
    kyaku: branch(rows, (r) => r.kFactor),
    tanka: branch(rows, (r) => r.tFactor),
    n: rows.length,
  };
}

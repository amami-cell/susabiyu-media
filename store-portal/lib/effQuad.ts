// 原価効率 × 人時効率 四象限：
//   X=実原価率（Infomart実仕入／低いほど良い）、Y=人時売上高（FW／高いほど良い）で全店を4象限に配置。
//   両方良い「優等」／両方悪い「最優先」／片方だけの店を一目で分類。※profitmap(理論原価×客単価)とは別軸。
import { buildPurchaseCost } from "./purchaseCost";
import { buildLaborMetrics } from "./laborMetrics";

export type EqQuad = "good" | "costOnly" | "laborOnly" | "bad";
export type EqRow = {
  cd: string; name: string; ini: boolean;
  costRate: number; jiUriage: number; sales: number;
  quad: EqQuad;
};
export type EqResult = {
  periodLabel: string;
  medCost: number; medJi: number;
  rows: EqRow[];
  counts: Record<EqQuad, number>;
  xMin: number; xMax: number; yMin: number; yMax: number;
};

const median = (xs: number[]) => { const a = [...xs].sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : 0; };
let _cache: EqResult | null = null;

export function buildEffQuad(): EqResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const lab = buildLaborMetrics();
  const jiByCd: Record<string, number> = {};
  for (const s of lab.stores) jiByCd[s.cd] = s.jiUriage;

  const base = pc.rows.filter((p) => jiByCd[p.cd] > 0);
  const medCost = median(base.map((p) => p.actualRate));
  const medJi = median(base.map((p) => jiByCd[p.cd]));

  const rows: EqRow[] = base.map((p) => {
    const costRate = p.actualRate, jiUriage = jiByCd[p.cd];
    const lowCost = costRate <= medCost;      // 原価率が低い＝良い
    const highJi = jiUriage >= medJi;          // 人時売上高が高い＝良い
    const quad: EqQuad = lowCost && highJi ? "good" : lowCost && !highJi ? "costOnly" : !lowCost && highJi ? "laborOnly" : "bad";
    return { cd: p.cd, name: p.name, ini: p.ini, costRate, jiUriage, sales: p.sales, quad };
  });

  const counts: Record<EqQuad, number> = { good: 0, costOnly: 0, laborOnly: 0, bad: 0 };
  for (const r of rows) counts[r.quad]++;
  const xs = rows.map((r) => r.costRate), ys = rows.map((r) => r.jiUriage);
  _cache = {
    periodLabel: pc.periodLabel,
    medCost: Math.round(medCost * 10) / 10, medJi: Math.round(medJi),
    rows, counts,
    // 空（実原価と人時の両データを持つ店が0）のときに Infinity/NaN にしないガード
    xMin: xs.length ? Math.min(...xs) : 0, xMax: xs.length ? Math.max(...xs) : 0,
    yMin: ys.length ? Math.min(...ys) : 0, yMax: ys.length ? Math.max(...ys) : 0,
  };
  return _cache;
}

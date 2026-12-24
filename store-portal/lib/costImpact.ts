// 原価改善インパクト試算：実原価率を「理論」または「同業態ベスト水準」に寄せたら利益がいくら増えるか。
//   原価の削減は（売上一定なら）そのまま営業利益の押し上げになる＝削減額＝利益インパクト。
//   実仕入・理論原価・売上は buildPurchaseCost（Infomart実仕入 × FW ABC理論）から取得。
import { buildPurchaseCost, type PcRow } from "./purchaseCost";

export type CiRow = {
  cd: string; name: string; ini: boolean;
  sales: number; actualRate: number; theoRate: number;
  gapYen: number;          // 実原価 − 理論原価（＝理論まで寄せた時の削減余地）
  bestRate: number;        // 目標（ベスト水準）原価率 %
  saveTheo: number;        // 理論まで寄せた利益インパクト（＝max(0,gapYen)）
  saveBest: number;        // ベスト水準まで寄せた利益インパクト
};
export type CiResult = {
  periodLabel: string; collectedAt: string;
  bestRate: number;        // 全社ベスト水準（25パーセンタイル実原価率）
  rows: CiRow[];
  totSales: number; totActual: number; totTheo: number;
  totSaveTheo: number; totSaveBest: number;
  curOpRate?: number;      // 参考情報用
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: CiResult | null = null;

export function buildCostImpact(): CiResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const base: PcRow[] = pc.rows.filter((r) => r.sales > 0);

  // ベスト水準 = 実原価率の25パーセンタイル（上位1/4の実力店の原価率）。理論を下回らない範囲で目標化。
  const rates = base.map((r) => r.actualRate).sort((a, b) => a - b);
  const q25 = rates.length ? rates[Math.floor(rates.length * 0.25)] : 0;

  const rows: CiRow[] = base.map((r) => {
    const bestRate = Math.max(q25, r.theoRate); // ベストでも理論は下回れない
    const saveBest = Math.max(0, r.sales * (r.actualRate - bestRate) / 100);
    const saveTheo = Math.max(0, r.actualCost - r.theoCost);
    return {
      cd: r.cd, name: r.name, ini: r.ini,
      sales: r.sales, actualRate: r.actualRate, theoRate: r.theoRate,
      gapYen: r.gapYen, bestRate: r1(bestRate),
      saveTheo: Math.round(saveTheo), saveBest: Math.round(saveBest),
    };
  }).sort((a, b) => b.saveBest - a.saveBest);

  const sum = (f: (r: CiRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  _cache = {
    periodLabel: pc.periodLabel, collectedAt: pc.collectedAt,
    bestRate: r1(q25),
    rows,
    totSales: sum((r) => r.sales), totActual: Math.round(pc.totals.actualCost), totTheo: Math.round(pc.totals.theoCost),
    totSaveTheo: sum((r) => r.saveTheo), totSaveBest: sum((r) => r.saveBest),
  };
  return _cache;
}

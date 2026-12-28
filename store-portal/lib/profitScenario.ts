// 粗利インパクト・シナリオ試算。全稼働店の fwSnapshots から、
// ①原価率改善(pt) ②客単価+X%（値上げ=ほぼ粗利） ③飲み放題浸透率を目標まで
// を適用した時の全社粗利インパクトを試算する。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";
import { NOMI_GP_PER_HEAD } from "@/lib/hodaiContrib";

export type ScenParams = {
  costCutPt: number;    // 原価率を一律 X pt 改善（下限20%）
  tankaUpPct: number;   // 客単価(価格)を +X%（数量維持＝増分はほぼ粗利）
  nomiTargetPen: number; // 飲み放題の目標浸透率(%)（未達店を底上げ）
};
export const DEFAULT_SCEN: ScenParams = { costCutPt: 0, tankaUpPct: 0, nomiTargetPen: 0 };
const COST_FLOOR = 20; // 原価率の下限（非現実的な改善を防ぐ）

export type ScenResult = {
  n: number;
  curSales: number; curGp: number; curRate: number;
  newGp: number; dGp: number; newRate: number;
  gpFromCost: number; gpFromTanka: number; gpFromNomi: number;
  nomiAddHeads: number;
};

export function scenCds(iniOnly: boolean): string[] {
  return Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.costRate <= 0 || s.salesPretax <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
}

export function simulateScenario(iniOnly: boolean, p: ScenParams): ScenResult {
  const cds = scenCds(iniOnly);
  let curSales = 0, curGp = 0, gpFromCost = 0, gpFromTanka = 0, gpFromNomi = 0, nomiAddHeads = 0;
  for (const cd of cds) {
    const s = FW_SNAPSHOTS[cd];
    const sales = s.salesPretax;
    curSales += sales;
    curGp += sales * (1 - s.costRate / 100);
    // ① 原価率改善
    if (p.costCutPt > 0) {
      const newRate = Math.max(COST_FLOOR, s.costRate - p.costCutPt);
      gpFromCost += ((s.costRate - newRate) / 100) * sales;
    }
    // ② 客単価 +X%（値上げ＝増分はほぼ粗利、数量維持）
    if (p.tankaUpPct > 0) gpFromTanka += (p.tankaUpPct / 100) * sales;
    // ③ 飲み放題 目標浸透率まで底上げ（飲放運用のある店）
    if (p.nomiTargetPen > 0 && (s.nomi || 0) > 0 && s.kyaku > 0) {
      const pen = (s.nomi || 0) / s.kyaku;
      const gap = p.nomiTargetPen / 100 - pen;
      if (gap > 0) { const heads = gap * s.kyaku; nomiAddHeads += heads; gpFromNomi += heads * NOMI_GP_PER_HEAD; }
    }
  }
  const dGp = gpFromCost + gpFromTanka + gpFromNomi;
  return {
    n: cds.length, curSales, curGp, curRate: curSales > 0 ? (1 - curGp / curSales) * 100 : 0,
    newGp: curGp + dGp, dGp, newRate: curSales > 0 ? (1 - (curGp + dGp) / curSales) * 100 : 0,
    gpFromCost, gpFromTanka, gpFromNomi, nomiAddHeads,
  };
}
export { COST_FLOOR, NOMI_GP_PER_HEAD };

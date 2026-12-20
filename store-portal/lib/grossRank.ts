// 粗利貢献額ランキング。各店の粗利額（絶対額＝税抜売上×粗利率）で全社利益への貢献を可視化。
// 累計シェアで集中度（パレート）を把握し、本部が注力すべき主力店を明確化。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";

export type GrRow = {
  cd: string; name: string; ini: boolean;
  sales: number; costRate: number; gp: number;
  share: number; cumShare: number; rank: number;
};

export type GrResult = {
  rows: GrRow[]; total: number; maxGp: number;
  top5: number; top10: number; pareto80: number; // 粗利80%に達する店数
};

export function buildGrossRank(iniOnly: boolean): GrResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.costRate <= 0 || s.salesPretax <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  const base = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    return { cd, name: fw?.name ?? cd, ini: fw?.ini ?? false, sales: s.salesPretax, costRate: s.costRate, gp: s.salesPretax * (1 - s.costRate / 100) };
  }).sort((a, b) => b.gp - a.gp);

  const total = base.reduce((s, r) => s + r.gp, 0);
  let cum = 0;
  const rows: GrRow[] = base.map((r, i) => {
    cum += r.gp;
    return { ...r, share: total > 0 ? r.gp / total : 0, cumShare: total > 0 ? cum / total : 0, rank: i + 1 };
  });
  const shareOfTop = (n: number) => (total > 0 ? rows.slice(0, n).reduce((s, r) => s + r.gp, 0) / total : 0);
  const pareto80 = rows.findIndex((r) => r.cumShare >= 0.8) + 1 || rows.length;

  return { rows, total, maxGp: Math.max(1, ...rows.map((r) => r.gp)), top5: shareOfTop(5), top10: shareOfTop(10), pareto80 };
}

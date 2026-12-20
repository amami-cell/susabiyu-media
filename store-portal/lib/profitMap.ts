// 利益ポジショニングマップ。全店を「原価率 × 客単価」で配置し、採算の構造を4象限で診断。
//   原価率は低いほど良（x軸・左が良）／客単価は高いほど良（y軸・上が良）。
//   粗利/客(税抜) = 客単価(税抜) × (1−原価率) ＝ 1人あたりの粗利。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";

export type PmQuad = "good" | "cost" | "spend" | "loss";
export const PM_INFO: Record<PmQuad, { label: string; cls: string; angle: string; action: string }> = {
  good:  { label: "優良",       cls: "pm-good",  angle: "低原価 × 高単価", action: "高利益。勝ち筋を横展開のお手本に。好調維持" },
  cost:  { label: "原価課題",   cls: "pm-cost",  angle: "高原価 × 高単価", action: "単価は強い。原価見直し・メニュー改定で粗利を伸ばす" },
  spend: { label: "単価課題",   cls: "pm-spend", angle: "低原価 × 低単価", action: "原価は良好。セット/コース誘導・もう一品で単価アップ" },
  loss:  { label: "不採算",     cls: "pm-loss",  angle: "高原価 × 低単価", action: "最優先。原価と単価を両面でテコ入れ" },
};
export const PM_ORDER: PmQuad[] = ["loss", "cost", "spend", "good"];

export type PmPoint = {
  cd: string; name: string; ini: boolean;
  costRate: number; tanka: number; sales: number; gpPerCust: number;
  quad: PmQuad;
};

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor((s.length - 1) / 2)];
};

export type PmResult = { points: PmPoint[]; medCost: number; medTanka: number };

export function buildProfitMap(iniOnly: boolean): PmResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.costRate <= 0 || s.kyakutanka <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  const medCost = median(cds.map((cd) => FW_SNAPSHOTS[cd].costRate));
  const medTanka = median(cds.map((cd) => FW_SNAPSHOTS[cd].kyakutanka));

  const points: PmPoint[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    const costLow = s.costRate < medCost;
    const tankaHigh = s.kyakutanka > medTanka;
    const quad: PmQuad = costLow ? (tankaHigh ? "good" : "spend") : (tankaHigh ? "cost" : "loss");
    const gpPerCust = (s.kyakutanka / 1.1) * (1 - s.costRate / 100);
    return { cd, name: fw?.name ?? cd, ini: fw?.ini ?? false, costRate: s.costRate, tanka: s.kyakutanka, sales: s.salesTaxIncl, gpPerCust, quad };
  }).sort((a, b) => b.sales - a.sales);

  return { points, medCost, medTanka };
}

export const pmCounts = (pts: PmPoint[]): Record<PmQuad, number> => {
  const c: Record<PmQuad, number> = { good: 0, cost: 0, spend: 0, loss: 0 };
  for (const p of pts) c[p.quad]++;
  return c;
};

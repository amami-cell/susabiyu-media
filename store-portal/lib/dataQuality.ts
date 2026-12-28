// データ品質・利益漏れダッシュボード。FWの原価未登録（0円原価・売上あり）を全社集計し、
// 「正しく原価を登録した場合に見かけ粗利から差し引かれる概算（隠れ原価）」を金額化。
// 原価率が実態より低く見える＝値付け・原価管理の判断を誤らせるため、是正優先度を店別スコアで提示。
import { FW_MENU_COST, type ZeroCostItem } from "./menuCost";
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORES } from "./fwStores";

const nameOf = (cd: string) => (FW_STORES.find((x) => x.cd === cd)?.name ?? cd).replace(/[\s　]/g, " ");

export type DqRow = {
  cd: string; name: string; ini: boolean;
  salesPretax: number; costRate: number | null;
  zeroCount: number; zeroSum: number;         // 原価未登録 件数・売上
  zeroShare: number | null;                   // 原価未登録売上の対総売上比%
  hiddenCost: number;                          // 隠れ原価推計（zeroSum×業態平均原価率）
  topItems: ZeroCostItem[];                    // 上位の原価未登録品目
  score: number;                               // 是正優先度スコア
};

export type DataQualityResult = {
  rows: DqRow[];
  totals: { zeroCount: number; zeroSum: number; hiddenCost: number; storesWithIssues: number; stores: number };
  avgCostRate: number;
};

let _cache: DataQualityResult | null = null;

export function buildDataQuality(): DataQualityResult {
  if (_cache) return _cache;
  // 全社 売上加重 平均原価率（隠れ原価の推計係数）
  let wSales = 0, wCost = 0;
  for (const s of FW_STORES) {
    const snap = FW_SNAPSHOTS[s.cd];
    if (snap && snap.salesPretax > 0 && snap.costRate != null) { wSales += snap.salesPretax; wCost += snap.salesPretax * (snap.costRate / 100); }
  }
  const avgCostRate = wSales > 0 ? (wCost / wSales) * 100 : 30;

  const rows: DqRow[] = [];
  for (const cd in FW_MENU_COST) {
    const mc = FW_MENU_COST[cd];
    const snap = FW_SNAPSHOTS[cd];
    const st = FW_STORES.find((x) => x.cd === cd);
    const salesPretax = snap?.salesPretax ?? 0;
    const zeroCount = mc.zeroCostCount ?? 0;
    const zeroSum = mc.zeroCostSum ?? 0;
    if (zeroCount === 0 && zeroSum === 0) continue;
    // zeroSum（原価未登録品の売上）はABC(fn28)由来で税抜。salesPretaxも税抜なので割り戻し不要。
    const zeroShare = salesPretax > 0 ? (zeroSum / salesPretax) * 100 : null;
    const hiddenCost = zeroSum * (avgCostRate / 100);
    // スコア：隠れ原価（万円）＋件数の重み＋対売上比
    const score = hiddenCost / 1e4 + zeroCount * 0.5 + (zeroShare ?? 0) * 8;
    rows.push({
      cd, name: nameOf(cd), ini: !!st?.ini, salesPretax, costRate: snap?.costRate ?? null,
      zeroCount, zeroSum, zeroShare, hiddenCost, topItems: (mc.zeroCost ?? []).slice(0, 6), score,
    });
  }
  rows.sort((a, b) => b.score - a.score);
  const totals = rows.reduce((t, r) => {
    t.zeroCount += r.zeroCount; t.zeroSum += r.zeroSum; t.hiddenCost += r.hiddenCost;
    if (r.zeroCount > 0) t.storesWithIssues++;
    return t;
  }, { zeroCount: 0, zeroSum: 0, hiddenCost: 0, storesWithIssues: 0, stores: rows.length });
  _cache = { rows, totals, avgCostRate };
  return _cache;
}

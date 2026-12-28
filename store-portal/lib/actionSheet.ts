// 店舗別アクションシート（店長面談・印刷用）。既存ビルダーを1店舗に集約する読み取り専用ロジック。
// KPI＋前年差分解（客数/客単価要因）＋その店の自動インサイト＋推奨媒体配分 をまとめる。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";
import { computeYoyRows, type YoyRow } from "@/lib/yoyBreak";
import { buildAutoInsights, type Insight } from "@/lib/autoInsights";
import { buildBudgetAlloc, type BaRow } from "@/lib/budgetAlloc";

export type AsStore = { cd: string; name: string; ini: boolean; sales: number };

// 稼働イニシエート店（詳細データ対象）を売上降順で
export const AS_STORES: AsStore[] = Object.keys(FW_SNAPSHOTS)
  .map((cd) => ({ cd, s: FW_SNAPSHOTS[cd], st: FW_STORE_BY_CD[cd] }))
  .filter((x) => x.st?.ini && x.s && x.s.salesTaxIncl >= ACTIVE_MIN)
  .map((x) => ({ cd: x.cd, name: x.st!.name, ini: true, sales: x.s.salesTaxIncl }))
  .sort((a, b) => b.sales - a.sales);

// 重い集計は一度だけ計算してキャッシュ（店切替を高速化）
let _ins: ReturnType<typeof buildAutoInsights> | null = null;
const insAll = () => (_ins ??= buildAutoInsights());
let _ba: ReturnType<typeof buildBudgetAlloc> | null = null;
const baAll = () => (_ba ??= buildBudgetAlloc({ iniOnly: false, alpha: 0.5 }));
let _yoy: Record<string, YoyRow> | null = null;
const yoyMap = () => (_yoy ??= Object.fromEntries(computeYoyRows({ activeOnly: false }).map((r) => [r.cd, r])));

export type ActionSheet = {
  cd: string; name: string; ini: boolean;
  salesPretax: number; salesTaxIncl: number; costRate: number;
  kyaku: number; kyakutanka: number; yoySales: number | null; yoyKyaku: number | null;
  itemCount: number; otoshi: number; nomi: number;
  yoy: YoyRow | null; // 前年差分解（客数/客単価要因）
  budget: BaRow | null; // 推奨媒体配分
  insights: Insight[]; // この店の指摘（重要度順）
};

const TIER_RANK: Record<string, number> = { crit: 0, warn: 1, opp: 2, good: 3 };

export function buildActionSheet(cd: string): ActionSheet | null {
  const s = FW_SNAPSHOTS[cd]; const st = FW_STORE_BY_CD[cd];
  if (!s || !st) return null;
  const insights = insAll().items.filter((i) => i.cd === cd)
    .sort((a, b) => (TIER_RANK[a.tier] - TIER_RANK[b.tier]) || (b.priority - a.priority));
  const budget = baAll().rows.find((r) => r.cd === cd) ?? null;
  const yoy = yoyMap()[cd] ?? null;
  return {
    cd, name: st.name, ini: st.ini,
    salesPretax: s.salesPretax, salesTaxIncl: s.salesTaxIncl, costRate: s.costRate,
    kyaku: s.kyaku, kyakutanka: s.kyakutanka, yoySales: s.yoySales ?? null, yoyKyaku: s.yoyKyaku ?? null,
    itemCount: s.itemCount, otoshi: s.otoshi, nomi: s.nomi,
    yoy, budget, insights,
  };
}

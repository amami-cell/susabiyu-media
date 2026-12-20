// 放題採算ダッシュボード。既存の放題経済性ロジック（hodaiCalc）をページ化。
// 食べ飲み放題の一人原価・原価率・料理/ドリンク内訳・プラン明細を店別に集約。
import { hodaiEconomics, hodaiStoreCds, type HodaiEcon } from "@/lib/hodaiCalc";
import { FW_STORE_BY_CD } from "@/lib/fwStores";

export const HODAI_HIGH_CR = 35; // 放題原価率の要注意しきい値(%)
export const HODAI_CR_MAX = 60;  // これを超える原価率は計上方式による推計歪み＝「要確認」扱い

export const MODEL_LABEL: Record<HodaiEcon["model"], string> = {
  cha: "放)/飲)計上", internal: "原価内包", override: "店別定義", mixed: "混在", none: "—",
};

// 原価率が信頼できる範囲（0〜60%）か。超過・欠損は計上/推計の歪みで「要確認」。
export const crReliable = (cr: number | null): boolean => cr != null && cr > 0 && cr <= HODAI_CR_MAX;

export type HodaiDashRow = HodaiEcon & { ini: boolean; uses: number; reliable: boolean; high: boolean };

export type HodaiDashResult = { rows: HodaiDashRow[]; n: number; avgCr: number | null; highN: number; uncertainN: number };

export function buildHodaiDash(): HodaiDashResult {
  const rows: HodaiDashRow[] = hodaiStoreCds().map((cd) => {
    const e = hodaiEconomics(cd);
    const uses = e.plans.filter((p) => p.kind !== "ext").reduce((s, p) => s + p.uses, 0);
    const reliable = crReliable(e.costRatio);
    const high = reliable && (e.costRatio as number) >= HODAI_HIGH_CR;
    return { ...e, ini: FW_STORE_BY_CD[cd]?.ini ?? false, uses, reliable, high };
  }).filter((r) => r.has);

  // 平均放題原価率（利用件数で加重、信頼できる原価率の店のみ）
  let wu = 0, wc = 0;
  for (const r of rows) if (r.reliable && r.uses > 0) { wu += r.uses; wc += (r.costRatio as number) * r.uses; }
  return {
    rows, n: rows.length,
    avgCr: wu > 0 ? wc / wu : null,
    highN: rows.filter((r) => r.high).length,
    uncertainN: rows.filter((r) => !r.reliable).length,
  };
}

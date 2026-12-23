// 機会サマリー（全社一覧）。各イニシ店の「攻めの余地」を横断集計：
// 空白価格帯・シフト閑散枠・媒体費の再配分余地・値上げ余地 を1画面に。読取専用。
import { AS_STORES } from "@/lib/actionSheet";
import { buildPricePoint } from "@/lib/pricePoint";
import { buildShift } from "@/lib/shiftHint";
import { buildBudgetAlloc, type BaRow } from "@/lib/budgetAlloc";

let _ba: ReturnType<typeof buildBudgetAlloc> | null = null;
const baAll = () => (_ba ??= buildBudgetAlloc({ iniOnly: false, alpha: 0.5 }));

export type OppRow = {
  cd: string; name: string; sales: number;
  gapCount: number; gapLabels: string[];        // 空白価格帯
  slackCount: number; thinBand: string | null; thinShare: number; // シフト閑散
  budgetCur: number | null; budgetAlloc: number | null; budgetDelta: number | null; // 媒体再配分
  priceUp50: number;                            // 値ごろ帯を+¥50した粗利余地
  recommend: string;                            // 推奨アクション（最優先の一手）
};

// 推奨アクション：空白価格帯があれば最優先、なければ ¥インパクトの大きい方（値上げ余地 vs 媒体増配分）
function recommendOf(gapCount: number, gapLabels: string[], priceUp50: number, budgetDelta: number | null, thinBand: string | null, thinShare: number): string {
  if (gapCount > 0) return `空白価格帯（${gapLabels[0]}円）に主力投入`;
  const mediaUp = budgetDelta != null && budgetDelta > 0 ? budgetDelta : 0;
  if (mediaUp > 3e4 && mediaUp > priceUp50) return "媒体費を増配分（集客）";
  if (priceUp50 > 0) return "値ごろ帯を小幅値上げ（粗利）";
  if (thinBand) return `${thinBand}の人員・営業を見直し`;
  return "維持（際立つ機会なし）";
}

export function buildOppSummary(): OppRow[] {
  const ba = baAll();
  return AS_STORES.map((s) => {
    const pp = buildPricePoint(s.cd);
    const sh = buildShift(s.cd);
    const b: BaRow | undefined = ba.rows.find((r) => r.cd === s.cd);
    const openBands = sh.bands.filter((x) => x.kyaku > 0);
    const thin = openBands.length > 1 ? openBands.reduce((m, x) => (x.share < m.share ? x : m)) : null;
    const gapLabels = pp.gaps.map((g) => g.label);
    const priceUp50 = pp.modeByQ ? pp.modeByQ.q * 50 : 0;
    const budgetDelta = b ? b.delta : null;
    const thinBand = thin ? thin.label.split(" ")[0] : null;
    return {
      cd: s.cd, name: s.name, sales: s.sales,
      gapCount: pp.gaps.length, gapLabels,
      slackCount: sh.slack.length, thinBand, thinShare: thin ? thin.share : 0,
      budgetCur: b ? b.curMedia : null, budgetAlloc: b ? b.alloc : null, budgetDelta,
      priceUp50,
      recommend: recommendOf(pp.gaps.length, gapLabels, priceUp50, budgetDelta, thinBand, thin ? thin.share : 0),
    };
  });
}

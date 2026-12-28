// メニュー品目数ベンチマーク。全店の提供品目数（期間内に売上のあったメニュー種類数）を比較。
// 「多品目 × 低効率（1品目あたり売上が低い）」＝死に筋を多く抱える＝品目整理・メニュー改定の候補。
//   1品目あたり売上(税抜) = 税抜売上 ÷ 品目数（高いほどメニューが効率的）
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";
import SKU_PREV from "@/lib/skuPrev2025.json";

const PREV = (SKU_PREV as { byCd: Record<string, { items: number; salesPretax: number }> }).byCd;
export const SKU_PREV_PERIOD = (SKU_PREV as { period: string }).period;

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor((s.length - 1) / 2)];
};

export type SkuRow = {
  cd: string; name: string; ini: boolean;
  items: number; sales: number; salesPerItem: number;
  costRate: number; tanka: number; bloated: boolean;
  prevItems: number | null; itemsYoY: number | null; spiYoY: number | null; // 前年同期(2025 1〜11月)比
};

export type SkuResult = { rows: SkuRow[]; medItems: number; medSPI: number; maxItems: number };

export function buildSkuBench(iniOnly: boolean): SkuResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.itemCount <= 0 || s.salesPretax <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  const medItems = median(cds.map((cd) => FW_SNAPSHOTS[cd].itemCount));
  const medSPI = median(cds.map((cd) => FW_SNAPSHOTS[cd].salesPretax / FW_SNAPSHOTS[cd].itemCount));
  const maxItems = Math.max(1, ...cds.map((cd) => FW_SNAPSHOTS[cd].itemCount));

  const rows: SkuRow[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    const salesPerItem = s.salesPretax / s.itemCount;
    const p = PREV[cd];
    const prevItems = p && p.items > 0 ? p.items : null;
    const prevSPI = p && p.items > 0 && p.salesPretax > 0 ? p.salesPretax / p.items : null;
    return {
      cd, name: fw?.name ?? cd, ini: fw?.ini ?? false,
      items: s.itemCount, sales: s.salesPretax, salesPerItem,
      costRate: s.costRate, tanka: s.kyakutanka,
      bloated: s.itemCount > medItems && salesPerItem < medSPI,
      prevItems,
      itemsYoY: prevItems ? (s.itemCount / prevItems) * 100 : null,
      spiYoY: prevSPI ? (salesPerItem / prevSPI) * 100 : null,
    };
  }).sort((a, b) => b.items - a.items);

  return { rows, medItems, medSPI, maxItems };
}

export const skuBloatedCount = (rows: SkuRow[]) => rows.filter((r) => r.bloated).length;

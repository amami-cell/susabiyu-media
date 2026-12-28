// FW 会計明細（lib/billData.json）をアプリ用に整形。
// レシート単位で集計済みの客単価分布・組人数分布・組単価/客単価（個人情報なし）。
import RAW from "./billData.json";

export type BillStore = {
  cd: string; name: string; ini: boolean;
  receipts: number; covers: number; items: number; sales: number;
  avgGroupSpend: number; avgPerCover: number; avgParty: number; itemsPerCover: number;
  tanka: number[]; party: number[]; partyCovers: number[];
  bands: { name: string; receipts: number; covers: number; sales: number }[];
};
export type BillResult = {
  period: string; year: number; month: number; collectedAt: string;
  tankaLabels: string[]; partyLabels: string[];
  stores: BillStore[];
  totals: {
    stores: number; receipts: number; covers: number; items: number; sales: number;
    avgGroupSpend: number; avgPerCover: number; avgParty: number; itemsPerCover: number;
    tanka: number[]; party: number[]; partyCovers: number[];
  };
  bandAgg: { name: string; receipts: number; covers: number; sales: number; perCover: number }[];
};

let _cache: BillResult | null = null;

export function buildBillMetrics(): BillResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const stores: BillStore[] = (raw.stores || []).map((s: any) => ({
    cd: s.cd, name: s.name, ini: !!s.ini,
    receipts: s.receipts || 0, covers: s.covers || 0, items: s.items || 0, sales: s.sales || 0,
    avgGroupSpend: s.avgGroupSpend || 0, avgPerCover: s.avgPerCover || 0, avgParty: s.avgParty || 0, itemsPerCover: s.itemsPerCover || 0,
    tanka: s.tanka || [0, 0, 0, 0, 0, 0], party: s.party || [0, 0, 0, 0, 0, 0], partyCovers: s.partyCovers || [0, 0, 0, 0, 0, 0],
    bands: s.bands || [],
  })).filter((s: BillStore) => s.receipts > 0)
    .sort((a: BillStore, b: BillStore) => b.avgPerCover - a.avgPerCover);

  const sum = (f: (s: BillStore) => number) => stores.reduce((acc, s) => acc + f(s), 0);
  const addArr = (key: "tanka" | "party" | "partyCovers") => {
    const out = [0, 0, 0, 0, 0, 0];
    for (const s of stores) for (let i = 0; i < 6; i++) out[i] += (s[key][i] || 0);
    return out;
  };
  const tReceipts = sum((s) => s.receipts), tCovers = sum((s) => s.covers), tItems = sum((s) => s.items), tSales = sum((s) => s.sales);

  const bandMap: Record<string, { receipts: number; covers: number; sales: number }> = {};
  for (const s of stores) for (const b of s.bands) {
    (bandMap[b.name] ||= { receipts: 0, covers: 0, sales: 0 });
    bandMap[b.name].receipts += b.receipts; bandMap[b.name].covers += b.covers; bandMap[b.name].sales += b.sales;
  }
  const bandAgg = Object.entries(bandMap).map(([name, v]) => ({ name, ...v, perCover: v.covers > 0 ? Math.round(v.sales / v.covers) : 0 }))
    .sort((a, b) => b.covers - a.covers);

  _cache = {
    period: raw.period || "", year: raw.year || 0, month: raw.month || 0, collectedAt: raw.collectedAt || "",
    tankaLabels: raw.tankaLabels || [], partyLabels: raw.partyLabels || [],
    stores,
    totals: {
      stores: stores.length, receipts: tReceipts, covers: tCovers, items: tItems, sales: tSales,
      avgGroupSpend: tReceipts > 0 ? Math.round(tSales / tReceipts) : 0,
      avgPerCover: tCovers > 0 ? Math.round(tSales / tCovers) : 0,
      avgParty: tReceipts > 0 ? Math.round((tCovers / tReceipts) * 10) / 10 : 0,
      itemsPerCover: tCovers > 0 ? Math.round((tItems / tCovers) * 10) / 10 : 0,
      tanka: addArr("tanka"), party: addArr("party"), partyCovers: addArr("partyCovers"),
    },
    bandAgg,
  };
  return _cache;
}

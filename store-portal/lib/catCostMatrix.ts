// カテゴリ別×店舗 原価率マトリクス。ABC実績のカテゴリ別（アラカルト/ランチ/宴会/食べ放題/飲み放題）
// 原価率を店×カテゴリで集計。カテゴリ中央値から外れた高原価セルを検出し、中央値まで下げた是正余地を金額化。
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "./abcReal";
import { CM_CATS, CM_CAT_JP, type CmCat } from "./catmix";
import { FW_STORES } from "./fwStores";

const norm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s]));
const median = (xs: number[]) => { const a = [...xs].sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

export type CcCell = { cat: CmCat; rate: number | null; sales: number; overMed: number | null; gain: number };
export type CcRow = { cd: string | null; name: string; cells: Record<CmCat, CcCell>; totalGain: number; totalSales: number };
export type CcCatStat = { cat: CmCat; label: string; median: number; stores: number; totalGain: number };

export type CatCostResult = {
  rows: CcRow[];
  catStats: Record<CmCat, CcCatStat>;
  totals: { gain: number; outliers: number; stores: number };
};

let _cache: CatCostResult | null = null;

export function buildCatCostMatrix(): CatCostResult {
  if (_cache) return _cache;
  // 店×カテゴリの加重原価率・売上
  type Raw = { name: string; cd: string | null; byCat: Record<CmCat, { rate: number | null; sales: number }> };
  const raws: Raw[] = [];
  for (const name of ABC_STORES) {
    const sy = ABC_REAL[name] as unknown as Record<string, { month: number; uriage: number; genkaritsu: number }[]>;
    const byCat = {} as Record<CmCat, { rate: number | null; sales: number }>;
    for (const c of CM_CATS) {
      let u = 0, cost = 0;
      for (const r of (sy[c] ?? []).slice(0, ABC_MONTHS_WITH_DATA)) { u += r.uriage || 0; cost += (r.uriage || 0) * ((r.genkaritsu || 0) / 100); }
      byCat[c] = { rate: u > 0 ? (cost / u) * 100 : null, sales: u };
    }
    raws.push({ name: name.replace(/[\s　]/g, " "), cd: NAME_TO[norm(name)]?.cd ?? null, byCat });
  }
  // カテゴリ中央値（売上1%以上のセルのみ＝極小カテゴリのノイズ除去）
  const catMed = {} as Record<CmCat, number>;
  for (const c of CM_CATS) {
    const rates = raws.filter((r) => r.byCat[c].rate != null && r.byCat[c].sales > 0).map((r) => r.byCat[c].rate as number);
    catMed[c] = median(rates);
  }
  let outliers = 0;
  const catGain = {} as Record<CmCat, number>;
  for (const c of CM_CATS) catGain[c] = 0;
  const rows: CcRow[] = raws.map((r) => {
    const cells = {} as Record<CmCat, CcCell>;
    let totalGain = 0, totalSales = 0;
    for (const c of CM_CATS) {
      const { rate, sales } = r.byCat[c];
      const overMed = rate != null ? rate - catMed[c] : null;
      const gain = rate != null && overMed != null && overMed > 0 ? (overMed / 100) * sales : 0;
      if (overMed != null && overMed >= 2 && sales > 0) outliers++;
      cells[c] = { cat: c, rate, sales, overMed, gain };
      totalGain += gain; totalSales += sales; catGain[c] += gain;
    }
    return { cd: r.cd, name: r.name, cells, totalGain, totalSales };
  });
  rows.sort((a, b) => b.totalGain - a.totalGain);
  const catStats = {} as Record<CmCat, CcCatStat>;
  for (const c of CM_CATS) catStats[c] = { cat: c, label: CM_CAT_JP[c], median: catMed[c], stores: raws.filter((r) => r.byCat[c].sales > 0).length, totalGain: catGain[c] };
  _cache = { rows, catStats, totals: { gain: rows.reduce((s, r) => s + r.totalGain, 0), outliers, stores: rows.length } };
  return _cache;
}

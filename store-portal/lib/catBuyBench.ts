// 分類別 仕入効率ベンチマーク：Infomartの商品分類（青果/水産/畜産…）ごとに、
//   各店の「分類仕入 ÷ 税抜売上（売上比%）」を横並び比較し、分類の中央値から突出して仕入れている店を検出。
//   中央値まで下げた場合の是正余地（金額）も算出。※ABCメニュー分類の原価率マトリクスとは別軸（食材分類ベース）。
import { buildPurchaseCost } from "./purchaseCost";

export type CbCell = { cd: string; name: string; ini: boolean; yen: number; ratio: number; over: number };
export type CbCat = {
  cat: string; totalYen: number; medianRatio: number;
  cells: CbCell[];           // 店別（売上比降順）
  overYen: number;           // この分類の全社是正余地合計
};
export type CbStoreOver = { cd: string; name: string; ini: boolean; overYen: number; topCat: string };
export type CbResult = {
  periodLabel: string; collectedAt: string;
  cats: CbCat[];             // 仕入総額の大きい分類順
  storeOver: CbStoreOver[];  // 是正余地の大きい店順
  totalOver: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
let _cache: CbResult | null = null;

export function buildCatBuyBench(): CbResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const stores = pc.rows.filter((r) => r.sales > 0);

  // 分類→ 店別 {yen, ratio}
  const catMap: Record<string, CbCell[]> = {};
  const catTotal: Record<string, number> = {};
  for (const s of stores) {
    for (const c of s.cats) {
      const ratio = (c.yen / s.sales) * 100;
      (catMap[c.cat] ||= []).push({ cd: s.cd, name: s.name, ini: s.ini, yen: c.yen, ratio: r1(ratio), over: 0 });
      catTotal[c.cat] = (catTotal[c.cat] || 0) + c.yen;
    }
  }

  const storeOverAgg: Record<string, { name: string; ini: boolean; over: number; top: string; topOver: number }> = {};
  const cats: CbCat[] = Object.keys(catMap).map((cat) => {
    const cells = catMap[cat];
    const med = median(cells.map((x) => x.ratio));
    let overYen = 0;
    for (const cell of cells) {
      const store = stores.find((s) => s.cd === cell.cd)!;
      const over = Math.max(0, store.sales * (cell.ratio - med) / 100);
      cell.over = Math.round(over);
      overYen += over;
      const sa = (storeOverAgg[cell.cd] ||= { name: cell.name, ini: cell.ini, over: 0, top: cat, topOver: 0 });
      sa.over += over;
      if (over > sa.topOver) { sa.topOver = over; sa.top = cat; }
    }
    cells.sort((a, b) => b.ratio - a.ratio);
    return { cat, totalYen: catTotal[cat], medianRatio: r1(med), cells, overYen: Math.round(overYen) };
  }).sort((a, b) => b.totalYen - a.totalYen);

  const storeOver: CbStoreOver[] = Object.entries(storeOverAgg)
    .map(([cd, v]) => ({ cd, name: v.name, ini: v.ini, overYen: Math.round(v.over), topCat: v.top }))
    .sort((a, b) => b.overYen - a.overYen);

  _cache = {
    periodLabel: pc.periodLabel, collectedAt: pc.collectedAt,
    cats, storeOver, totalOver: storeOver.reduce((a, s) => a + s.overYen, 0),
  };
  return _cache;
}

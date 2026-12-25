// 実原価 vs 理論原価（棚卸ロス・歩留まり）。
//   実原価 = Infomart「分類別金額表（グループ店舗別・税抜・仕入金額）」の店舗別 実仕入額（期間通算）。
//            → lib/infomartData.json（scripts/fw-infomart.mjs で収集。店舗×商品分類×金額の集計のみ。取引先個別名・個人情報は保持しない）
//   理論原価 = FW ABC分析（lib/abcReal.ts）の 売上×原価率 を店舗別に積み上げた「レシピ上あるべき原価」（同期間・税抜）。
//   差（棚卸ロス・歩留まり）= 実原価 − 理論原価。実原価率 − 理論原価率 でも把握する。
//     正の差 = 理論より多く仕入れている（棚卸増・ロス・歩留まり悪化・値入れ違い・Infomart外取引の少なさ 等）
//   ※ 仕入≠売上原価（期末棚卸の増減・Infomart未経由の現金仕入は含まれない）。差は「原価管理の指標」であり厳密な会計ロスではない点に注意。
//   ※ 分子・分母の非対称：分母(sales/theoCost)は原価率0計上カテゴリ（飲放/お通し）を除外するが、分子(実仕入)はそれら向けの酒類仕入も含む。
//      このため actualRate/gapYen/gapRate は構造的に上方バイアス（全売上ベースだと実≒理論）。純ロスではなく原価管理の目安。UI側で明示すること。
import INFOMART from "./infomartData.json";
import { ABC_REAL } from "./abcReal";
import { FW_STORES } from "./fwStores";

const normNm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO_CD = Object.fromEntries(FW_STORES.map((s) => [normNm(s.name), s.cd] as const));
const INI_BY_CD: Record<string, boolean> = {};
for (const s of FW_STORES) INI_BY_CD[s.cd] = !!s.ini;

type CatArr = { month: number; uriage: number; genkaritsu: number }[];
type StoreYear = Record<string, CatArr>;

// ABC_REAL（店名キー）→ cd で引けるよう変換し、理論原価・税抜売上を店舗別に合算（1〜11月）
const ABC_BY_CD: Record<string, { sales: number; theoCost: number }> = {};
for (const [name, year] of Object.entries(ABC_REAL as Record<string, StoreYear>)) {
  const cd = NAME_TO_CD[normNm(name)];
  if (!cd) continue;
  let sales = 0, theoCost = 0;
  for (const cat of Object.keys(year)) {
    for (const r of year[cat]) {
      // 原価が別行計上で原価率0のカテゴリ（飲み放題プラン等）は理論原価の加重から除外（誤解防止）
      if (r.uriage > 0 && r.genkaritsu > 0.1) { sales += r.uriage; theoCost += (r.uriage * r.genkaritsu) / 100; }
    }
  }
  ABC_BY_CD[cd] = { sales, theoCost };
}

// 月別の理論原価・税抜売上（cd → m → {sales, theoCost}）。月次推移用。
const ABC_M_BY_CD: Record<string, Record<number, { sales: number; theoCost: number }>> = {};
for (const [name, year] of Object.entries(ABC_REAL as Record<string, StoreYear>)) {
  const cd = NAME_TO_CD[normNm(name)];
  if (!cd) continue;
  const byM: Record<number, { sales: number; theoCost: number }> = {};
  for (const cat of Object.keys(year)) {
    for (const r of year[cat]) {
      if (r.uriage > 0 && r.genkaritsu > 0.1) {
        (byM[r.month] ||= { sales: 0, theoCost: 0 });
        byM[r.month].sales += r.uriage;
        byM[r.month].theoCost += (r.uriage * r.genkaritsu) / 100;
      }
    }
  }
  ABC_M_BY_CD[cd] = byM;
}

export type ImStore = { cd: string; code: string; name: string; purchase: number; byCat: Record<string, number>; months?: { m: number; purchase: number }[] };
export type ImData = { period: string; periodLabel: string; source: string; collectedAt: string; storeCount: number; grandTotal: number; note?: string; stores: ImStore[]; monthlyMonths?: number[]; monthlyNote?: string; monthlyCollectedAt?: string };

export type PcRow = {
  cd: string; name: string; ini: boolean;
  sales: number;            // 税抜売上（同期間）
  theoCost: number;         // 理論原価（売上×原価率）
  actualCost: number;       // 実仕入（Infomart）
  theoRate: number;         // 理論原価率 %
  actualRate: number;       // 実原価率 %（実仕入/売上）
  gapYen: number;           // 実原価 − 理論原価
  gapRate: number;          // 実原価率 − 理論原価率（pt）
  topCats: { cat: string; yen: number; share: number }[]; // 仕入上位の商品分類
  cats: { cat: string; yen: number; share: number }[];    // 実仕入の全商品分類内訳（金額降順）
  months: PcMonth[];        // 月次（実仕入と理論が両方ある月のみ）。無ければ空配列
};
export type PcMonth = {
  m: number; sales: number; theoCost: number; actualCost: number;
  theoRate: number; actualRate: number; gapYen: number; gapRate: number;
};
export type PcTotals = {
  stores: number; sales: number; theoCost: number; actualCost: number;
  theoRate: number; actualRate: number; gapYen: number; gapRate: number;
};
export type PcCat = { cat: string; yen: number; share: number };
export type PcResult = {
  period: string; periodLabel: string; source: string; collectedAt: string; note: string;
  matched: number; imStoreCount: number; grandTotal: number;
  rows: PcRow[]; totals: PcTotals; unmatched: string[]; catTotals: PcCat[];
  hasMonthly: boolean; monthlyMonths: number[]; monthlyNote: string; totalsMonthly: PcMonth[];
};

const r1 = (n: number) => Math.round(n * 10) / 10;

let _cache: PcResult | null = null;

export function buildPurchaseCost(): PcResult {
  if (_cache) return _cache;
  const im = INFOMART as unknown as ImData;
  const rows: PcRow[] = [];
  const unmatched: string[] = [];
  const catAgg: Record<string, number> = {};

  for (const s of im.stores) {
    const abc = ABC_BY_CD[s.cd];
    if (!abc || abc.sales <= 0) { unmatched.push(`${s.name}（${s.code}）`); continue; }
    for (const [c, y] of Object.entries(s.byCat)) catAgg[c] = (catAgg[c] || 0) + y;
    const sales = abc.sales, theoCost = abc.theoCost, actualCost = s.purchase;
    const theoRate = sales > 0 ? (theoCost / sales) * 100 : 0;
    const actualRate = sales > 0 ? (actualCost / sales) * 100 : 0;
    const cats = Object.entries(s.byCat)
      .map(([cat, yen]) => ({ cat, yen, share: actualCost > 0 ? r1((yen / actualCost) * 100) : 0 }))
      .sort((a, b) => b.yen - a.yen);
    const topCats = cats.slice(0, 5);
    // 月次：実仕入(Infomart月別)と理論(ABC月別)の両方がある月のみ。
    // ABC月別売上が欠損/極小の月（店舗ごと月次売上の中央値の30%未満）は、原価率が異常化するため除外。
    const months: PcMonth[] = [];
    const abcM = ABC_M_BY_CD[s.cd] || {};
    const cand = (s.months || []).filter((mm) => abcM[mm.m] && abcM[mm.m].sales > 0);
    const salesList = cand.map((mm) => abcM[mm.m].sales).sort((a, b) => a - b);
    const med = salesList.length ? salesList[Math.floor(salesList.length / 2)] : 0;
    const floor = med * 0.3;
    for (const mm of cand) {
      const a = abcM[mm.m];
      if (a.sales < floor) continue; // ABC売上の欠損月を除外
      const mTheoRate = (a.theoCost / a.sales) * 100;
      const mActRate = (mm.purchase / a.sales) * 100;
      months.push({
        m: mm.m, sales: a.sales, theoCost: a.theoCost, actualCost: mm.purchase,
        theoRate: r1(mTheoRate), actualRate: r1(mActRate),
        gapYen: Math.round(mm.purchase - a.theoCost), gapRate: r1(mActRate - mTheoRate),
      });
    }
    months.sort((a, b) => a.m - b.m);
    rows.push({
      cd: s.cd, name: s.name, ini: INI_BY_CD[s.cd] ?? false,
      sales, theoCost, actualCost,
      theoRate: r1(theoRate), actualRate: r1(actualRate),
      gapYen: Math.round(actualCost - theoCost), gapRate: r1(actualRate - theoRate),
      topCats, cats, months,
    });
  }
  rows.sort((a, b) => b.gapYen - a.gapYen); // 棚卸ロス（＋差）が大きい順

  const sum = (f: (r: PcRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  const tSales = sum((r) => r.sales), tTheo = sum((r) => r.theoCost), tAct = sum((r) => r.actualCost);
  const totals: PcTotals = {
    stores: rows.length, sales: tSales, theoCost: tTheo, actualCost: tAct,
    theoRate: tSales > 0 ? r1((tTheo / tSales) * 100) : 0,
    actualRate: tSales > 0 ? r1((tAct / tSales) * 100) : 0,
    gapYen: Math.round(tAct - tTheo),
    gapRate: tSales > 0 ? r1(((tAct - tTheo) / tSales) * 100) : 0,
  };

  const catSum = Object.values(catAgg).reduce((a, b) => a + b, 0) || 1;
  const catTotals: PcCat[] = Object.entries(catAgg)
    .map(([cat, yen]) => ({ cat, yen, share: r1((yen / catSum) * 100) }))
    .sort((a, b) => b.yen - a.yen);

  // 全社 月次合計（各店の月次を同月で集計。実仕入と理論が両方ある店舗×月のみ加算）
  const monthlyMonths = (im.monthlyMonths || []).slice().sort((a, b) => a - b);
  const mAgg: Record<number, { sales: number; theoCost: number; actualCost: number }> = {};
  for (const r of rows) for (const mo of r.months) {
    (mAgg[mo.m] ||= { sales: 0, theoCost: 0, actualCost: 0 });
    mAgg[mo.m].sales += mo.sales; mAgg[mo.m].theoCost += mo.theoCost; mAgg[mo.m].actualCost += mo.actualCost;
  }
  const totalsMonthly: PcMonth[] = Object.keys(mAgg).map(Number).sort((a, b) => a - b).map((m) => {
    const a = mAgg[m];
    const theoRate = a.sales > 0 ? (a.theoCost / a.sales) * 100 : 0;
    const actRate = a.sales > 0 ? (a.actualCost / a.sales) * 100 : 0;
    return { m, sales: a.sales, theoCost: a.theoCost, actualCost: a.actualCost,
      theoRate: r1(theoRate), actualRate: r1(actRate),
      gapYen: Math.round(a.actualCost - a.theoCost), gapRate: r1(actRate - theoRate) };
  });
  const hasMonthly = totalsMonthly.length > 0;

  _cache = {
    period: im.period, periodLabel: im.periodLabel || im.period, source: im.source,
    collectedAt: im.collectedAt, note: im.note || "",
    matched: rows.length, imStoreCount: im.storeCount, grandTotal: im.grandTotal,
    rows, totals, unmatched, catTotals,
    hasMonthly, monthlyMonths: monthlyMonths.length ? monthlyMonths : totalsMonthly.map((x) => x.m),
    monthlyNote: im.monthlyNote || "", totalsMonthly,
  };
  return _cache;
}

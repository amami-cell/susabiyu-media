// 原価率ベンチマーク。全稼働店の原価率を比較し、全社中央値を標準ラインとして
// 改善余地（粗利換算）を算出。イニシエート店は ABC_REAL から月次推移・カテゴリ別原価率も付与。
//   改善余地 = max(0, 原価率 − 全社中央値) × 税抜売上 （中央値まで下げた時に増える粗利）
//   ※業態で自然な原価率は異なるため、順位は業態差を含む参考値。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORES, FW_STORE_BY_CD } from "@/lib/fwStores";
import { ABC_REAL } from "@/lib/abcReal";
import { ACTIVE_MIN } from "@/lib/scorecard";

export const CAT_LABELS: Record<string, string> = {
  arakaruto: "アラカルト", lunch: "ランチ", enkai: "宴会", tabehodai: "食べ放題", nomihodai: "飲み放題",
};
export const CAT_ORDER = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"] as const;

const normNm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO_CD = Object.fromEntries(FW_STORES.map((s) => [normNm(s.name), s.cd]));

type CatArr = { month: number; uriage: number; genkaritsu: number }[];
type StoreYear = Record<string, CatArr>;

// ABC_REAL（店名キー）→ cd で引けるよう変換
const ABC_BY_CD: Record<string, StoreYear> = {};
for (const [name, year] of Object.entries(ABC_REAL as Record<string, StoreYear>)) {
  const cd = NAME_TO_CD[normNm(name)];
  if (cd) ABC_BY_CD[cd] = year;
}

// 店舗の月次「全体原価率」（カテゴリ加重） 1〜11月。データ無しの月は null。
function overallMonthly(cd: string): (number | null)[] | null {
  const y = ABC_BY_CD[cd];
  if (!y) return null;
  const out: (number | null)[] = [];
  for (let mo = 1; mo <= 11; mo++) {
    let u = 0, g = 0;
    for (const cat of Object.keys(y)) {
      const r = y[cat].find((x) => x.month === mo);
      // 原価が別行計上で原価率0のカテゴリ（飲み放題プラン等）は加重から除外
      if (r && r.uriage > 0 && r.genkaritsu > 0.1) { u += r.uriage; g += (r.uriage * r.genkaritsu) / 100; }
    }
    out.push(u > 0 ? (g / u) * 100 : null);
  }
  return out;
}

// カテゴリ別の通期（1〜11月合計）原価率
function catRates(cd: string): { key: string; rate: number | null }[] | null {
  const y = ABC_BY_CD[cd];
  if (!y) return null;
  return CAT_ORDER.map((key) => {
    const arr = y[key];
    if (!arr) return { key, rate: null };
    let u = 0, g = 0;
    for (const r of arr) if (r.uriage > 0 && r.genkaritsu > 0.1) { u += r.uriage; g += (r.uriage * r.genkaritsu) / 100; }
    // 原価率0（原価が別行計上）のカテゴリは「—」扱い＝誤解防止
    return { key, rate: u > 0 ? (g / u) * 100 : null };
  });
}

export type CbTrend = { spark: (number | null)[]; delta: number; dir: "up" | "down" | "flat" };

function trendOf(spark: (number | null)[] | null): CbTrend | null {
  if (!spark) return null;
  const v = spark.filter((x): x is number => x != null);
  if (v.length < 4) return spark ? { spark, delta: 0, dir: "flat" } : null;
  const head = v.slice(0, 3), tail = v.slice(-3);
  const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const delta = avg(tail) - avg(head);
  const dir = delta > 0.5 ? "up" : delta < -0.5 ? "down" : "flat";
  return { spark, delta, dir };
}

export type CbRow = {
  cd: string; name: string; ini: boolean;
  costRate: number; sales: number; gross: number;
  overMed: number;        // 中央値との差(pt, 正=高い)
  improve: number;        // 改善余地(¥, 中央値まで)
  trend: CbTrend | null;
  cats: { key: string; rate: number | null }[] | null;
};

export type CbResult = { rows: CbRow[]; median: number; wavg: number; improveTotal: number };

export function buildCostBench(iniOnly: boolean): CbResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.costRate <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  const rates = cds.map((cd) => FW_SNAPSHOTS[cd].costRate).sort((a, b) => a - b);
  const median = rates.length ? rates[Math.floor((rates.length - 1) / 2)] : 0;
  let sumS = 0, sumG = 0, improveTotal = 0;

  const rows: CbRow[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    const sales = s.salesPretax;
    const gross = sales * (1 - s.costRate / 100);
    const overMed = s.costRate - median;
    const improve = overMed > 0 ? (overMed / 100) * sales : 0;
    sumS += sales; sumG += (sales * s.costRate) / 100; improveTotal += improve;
    return {
      cd, name: fw?.name ?? cd, ini: fw?.ini ?? false,
      costRate: s.costRate, sales, gross, overMed, improve,
      trend: trendOf(overallMonthly(cd)),
      cats: catRates(cd),
    };
  }).sort((a, b) => b.costRate - a.costRate); // 原価率が高い順（要改善が上）

  return { rows, median, wavg: sumS > 0 ? (sumG / sumS) * 100 : 0, improveTotal };
}

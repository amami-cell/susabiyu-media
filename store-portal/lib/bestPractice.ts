// ベストプラクティス・ギャップ。全イニシ店を各KPIで「上位25%店（ベストクラス）」の水準に
// 揃えた場合の改善ポテンシャルを金額化。原価率・値引き率は粗利増に直結するため金額合算、
// 客数前年比は参考ギャップとして併記。全社の「伸びしろ」を一括可視化。
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORE_BY_CD } from "./fwStores";
import { buildDiscountAnalysis } from "./discountAnalysis";

// p パーセンタイル（0..100）。昇順配列から線形補間なしの近傍値。
const pct = (xs: number[], p: number) => {
  const a = [...xs].filter((x) => Number.isFinite(x)).sort((q, r) => q - r);
  if (!a.length) return 0;
  return a[Math.min(a.length - 1, Math.max(0, Math.round((p / 100) * (a.length - 1))))];
};

export type BpRow = {
  cd: string; name: string;
  salesPretax: number;
  costRate: number | null; costGain: number;      // 原価率を上位25%水準にした粗利増
  discRate: number | null; discGain: number;       // 値引き率を上位25%水準にした粗利増
  yoyKyaku: number | null; yoyGapPt: number | null; // 客数前年比の対ベスト25%ギャップ（参考）
  totalGain: number;                                // costGain + discGain
};

export type BestPracticeResult = {
  rows: BpRow[];
  targets: { cost: number; disc: number; yoy: number };
  totals: { costGain: number; discGain: number; totalGain: number; stores: number };
};

let _cache: BestPracticeResult | null = null;

export function buildBestPractice(): BestPracticeResult {
  if (_cache) return _cache;
  const da = buildDiscountAnalysis(true);
  const discByCd = new Map(da.rows.map((r) => [r.cd, r.rate]));
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => FW_STORE_BY_CD[cd]?.ini && (FW_SNAPSHOTS[cd]?.salesPretax ?? 0) > 0);

  const costs = cds.map((cd) => FW_SNAPSHOTS[cd].costRate).filter((x) => x != null) as number[];
  const discs = cds.map((cd) => discByCd.get(cd)).filter((x) => x != null) as number[];
  const yoys = cds.map((cd) => FW_SNAPSHOTS[cd].yoyKyaku).filter((x) => x != null) as number[];
  // ベスト25%＝原価率/値引き率は小さいほう（25パーセンタイル）、客数前年比は大きいほう（75パーセンタイル）
  const tCost = pct(costs, 25), tDisc = pct(discs, 25), tYoy = pct(yoys, 75);

  const rows: BpRow[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const name = (FW_STORE_BY_CD[cd]?.name ?? cd).replace(/[\s　]/g, " ");
    const costRate = s.costRate ?? null;
    const discRate = discByCd.get(cd) ?? null;
    const yoyKyaku = s.yoyKyaku ?? null;
    const costGain = costRate != null && costRate > tCost ? ((costRate - tCost) / 100) * s.salesPretax : 0;
    const discGain = discRate != null && discRate > tDisc ? ((discRate - tDisc) / 100) * s.salesPretax : 0;
    const yoyGapPt = yoyKyaku != null ? yoyKyaku - tYoy : null;
    return { cd, name, salesPretax: s.salesPretax, costRate, costGain, discRate, discGain, yoyKyaku, yoyGapPt, totalGain: costGain + discGain };
  });
  rows.sort((a, b) => b.totalGain - a.totalGain);
  const totals = rows.reduce((t, r) => { t.costGain += r.costGain; t.discGain += r.discGain; t.totalGain += r.totalGain; return t; }, { costGain: 0, discGain: 0, totalGain: 0, stores: rows.length });
  _cache = { rows, targets: { cost: tCost, disc: tDisc, yoy: tYoy }, totals };
  return _cache;
}

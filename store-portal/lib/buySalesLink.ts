// 仕入×売上 連動診断（月次）：店舗ごとに、月次の実仕入と売上の連動（相関）を評価。
//   売上が伸びないのに仕入だけ増えた月＝仕入先行・在庫化・過剰発注として検出。
//   月次は buildPurchaseCost の rows[].months（実仕入と理論が両方ある月。ABC欠損月は除外済み）。
import { buildPurchaseCost, type PcMonth } from "./purchaseCost";

export type BlOverMonth = { m: number; buyIdx: number; salesIdx: number; gapIdx: number; actualCost: number };
export type BlRow = {
  cd: string; name: string; ini: boolean; nMonths: number;
  corr: number;              // 月次 仕入×売上 のピアソン相関（-1〜1）
  linkScore: number;         // 連動スコア 0-100（corrを0-100化）
  overMonths: BlOverMonth[]; // 仕入先行（仕入指数−売上指数 > 15pt）の月
  worstGap: number;          // 最大の先行乖離pt
};
export type BlResult = {
  periodLabel: string; collectedAt: string;
  rows: BlRow[];             // 連動スコアの低い順（＝要注意順）
  avgCorr: number; flaggedStores: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
function pearson(xs: number[], ys: number[]): number {
  const n = xs.length; if (n < 3) return NaN;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  if (sxx <= 0 || syy <= 0) return NaN;
  return sxy / Math.sqrt(sxx * syy);
}
let _cache: BlResult | null = null;

export function buildBuySalesLink(): BlResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const rows: BlRow[] = [];
  for (const s of pc.rows) {
    const ms: PcMonth[] = s.months;
    if (ms.length < 3) continue;
    const buy = ms.map((m) => m.actualCost), sal = ms.map((m) => m.sales);
    const avgBuy = buy.reduce((a, b) => a + b, 0) / buy.length;
    const avgSal = sal.reduce((a, b) => a + b, 0) / sal.length;
    const corr = pearson(buy, sal);
    const overMonths: BlOverMonth[] = ms.map((m) => {
      const buyIdx = avgBuy > 0 ? (m.actualCost / avgBuy) * 100 : 100;
      const salesIdx = avgSal > 0 ? (m.sales / avgSal) * 100 : 100;
      return { m: m.m, buyIdx: r1(buyIdx), salesIdx: r1(salesIdx), gapIdx: r1(buyIdx - salesIdx), actualCost: m.actualCost };
    }).filter((x) => x.gapIdx > 15).sort((a, b) => b.gapIdx - a.gapIdx);
    const worstGap = overMonths.length ? overMonths[0].gapIdx : 0;
    rows.push({
      cd: s.cd, name: s.name, ini: s.ini, nMonths: ms.length,
      corr: isNaN(corr) ? 0 : r1(corr),
      linkScore: isNaN(corr) ? 50 : Math.round(((corr + 1) / 2) * 100),
      overMonths, worstGap,
    });
  }
  rows.sort((a, b) => a.linkScore - b.linkScore); // 連動が弱い順＝要注意
  const corrs = rows.map((r) => r.corr);
  _cache = {
    periodLabel: pc.periodLabel, collectedAt: pc.collectedAt,
    rows,
    avgCorr: corrs.length ? r1(corrs.reduce((a, b) => a + b, 0) / corrs.length) : 0,
    flaggedStores: rows.filter((r) => r.linkScore < 60 || r.overMonths.length >= 2).length,
  };
  return _cache;
}

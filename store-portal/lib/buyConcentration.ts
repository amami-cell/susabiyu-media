// 分類集中度・仕入リスク：Infomart分類別金額から、各店の仕入が少数分類に偏っているか（集中度）を算定。
//   HHI（ハーフィンダール指数）＝Σ(分類構成比)^2 ×10000。上位分類依存度が高い＝価格変動・供給途絶の影響を受けやすい。
import { buildPurchaseCost } from "./purchaseCost";

export type BcRow = {
  cd: string; name: string; ini: boolean;
  purchase: number; catCount: number;
  top1: { cat: string; share: number }; top3Share: number; hhi: number;
  level: "high" | "mid" | "low";
  cats: { cat: string; yen: number; share: number }[];
};
export type BcResult = {
  periodLabel: string;
  rows: BcRow[];            // HHI 高い順（集中＝リスク高）
  avgHhi: number; avgTop3: number;
  catMedianShare: Record<string, number>; // 全店での各分類 構成比 中央値（偏り判定の参考）
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: BcResult | null = null;

export function buildBuyConcentration(): BcResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();

  // 全店の分類別構成比を集計し中央値を出す
  const catShares: Record<string, number[]> = {};
  for (const p of pc.rows) for (const c of p.cats) (catShares[c.cat] ||= []).push(c.share);
  const catMedianShare: Record<string, number> = {};
  for (const [cat, xs] of Object.entries(catShares)) { const a = xs.sort((x, y) => x - y); catMedianShare[cat] = r1(a[Math.floor(a.length / 2)]); }

  const rows: BcRow[] = pc.rows.filter((p) => p.cats.length > 0).map((p) => {
    const hhi = Math.round(p.cats.reduce((a, c) => a + Math.pow(c.share, 2), 0)); // share は % なので (%)^2 の和 ≒ HHI(0-10000)
    const top3Share = r1(p.cats.slice(0, 3).reduce((a, c) => a + c.share, 0));
    // 当データの実測レンジ（最大≒2435・平均≒1648）に合わせた3段階。2500固定だと該当店ゼロの死に分類になるため実効化。
    const level: "high" | "mid" | "low" = hhi >= 2000 ? "high" : hhi >= 1500 ? "mid" : "low";
    return {
      cd: p.cd, name: p.name, ini: p.ini,
      purchase: p.actualCost ?? 0, catCount: p.cats.length,
      top1: { cat: p.cats[0].cat, share: r1(p.cats[0].share) }, top3Share, hhi, level,
      cats: p.cats,
    };
  }).sort((a, b) => b.hhi - a.hhi);

  _cache = {
    periodLabel: pc.periodLabel, rows,
    avgHhi: Math.round(rows.reduce((a, r) => a + r.hhi, 0) / (rows.length || 1)),
    avgTop3: r1(rows.reduce((a, r) => a + r.top3Share, 0) / (rows.length || 1)),
    catMedianShare,
  };
  return _cache;
}

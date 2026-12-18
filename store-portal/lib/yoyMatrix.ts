// 前年比マトリックス（FW#46）。客数前年比 × 客単価前年比 で全店を4象限に配置。
// 不振が「客数（集客販促）」か「客単価（単価アップ）」かを診断し、打ち手の方向を決める。
// データ源: computeScorecard()（FW_SNAPSHOTS の yoySales / yoyKyaku）。
//   売上=客数×客単価 より 客単価前年比 = 売上前年比 ÷ 客数前年比。
import { computeScorecard } from "@/lib/scorecard";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";

export type Quad = "both" | "traffic" | "spend" | "dual";
export const QUAD_INFO: Record<Quad, { label: string; cls: string; angle: string; action: string }> = {
  both:    { label: "両輪好調",   cls: "ym-both",    angle: "客数・客単価とも前年超",       action: "好調維持。勝ち筋を横展開のお手本に" },
  traffic: { label: "集客課題",   cls: "ym-traffic", angle: "客単価は維持／上昇だが客数が減少", action: "集客販促：新規・再来店クーポン、媒体露出・口コミ強化" },
  spend:   { label: "単価課題",   cls: "ym-spend",   angle: "客数は増えたが客単価が低下",     action: "単価アップ：コース/セット誘導、もう一品・ドリンク提案、値付け見直し" },
  dual:    { label: "両面不振",   cls: "ym-dual",    angle: "客数・客単価とも前年割れ",       action: "最優先。まず集客で土台を戻し、同時に単価テコ入れ" },
};
export const QUAD_ORDER: Quad[] = ["dual", "traffic", "spend", "both"];

export type YmPoint = {
  cd: string; name: string; ini: boolean;
  kyakuYoy: number;   // 客数前年比(%)
  tankaYoy: number;   // 客単価前年比(%)
  salesYoy: number;   // 売上前年比(%)
  sales: number;      // 売上規模(税込) ＝ドットサイズ
  quad: Quad;
};

const quadOf = (k: number, t: number): Quad =>
  k >= 100 ? (t >= 100 ? "both" : "spend") : (t >= 100 ? "traffic" : "dual");

export function buildYoyMatrix(): YmPoint[] {
  const out: YmPoint[] = [];
  for (const r of computeScorecard()) {
    if (r.disc) continue; // 新店・再開など非連続店は前年比が無意味
    const salesYoy = r.raw.yoyS, kyakuYoy = r.raw.yoyK;
    if (salesYoy == null || kyakuYoy == null || kyakuYoy <= 0) continue;
    const tankaYoy = (salesYoy / kyakuYoy) * 100;
    const sales = FW_SNAPSHOTS[r.cd]?.salesTaxIncl ?? 0;
    out.push({ cd: r.cd, name: r.name, ini: r.ini, kyakuYoy, tankaYoy, salesYoy, sales, quad: quadOf(kyakuYoy, tankaYoy) });
  }
  return out.sort((a, b) => b.sales - a.sales);
}

export const quadCounts = (pts: YmPoint[]): Record<Quad, number> => {
  const c: Record<Quad, number> = { both: 0, traffic: 0, spend: 0, dual: 0 };
  for (const p of pts) c[p.quad]++;
  return c;
};

// 端数プライシング分析。品目の実効単価（売上÷出数）の下2桁分布を分析し、
// ¥X70〜¥X99（きり番のすぐ下）の高出数品目＝小幅な切り上げ（¥00化）の余地を金額化。
// 実効単価は値引き等でメニュー表示価格と異なるため、方向性の目安。
import { matrix, menuStores } from "./menuMatrix";

const MINQ = 50;
const CHARGE_RE = /お通し|付だし|付出し|突出し|席料|チャージ|サービス料|送料|消費税/;

export type PeBucket = "round" | "justBelow" | "low" | "mid";
export type PeItem = { cd: string; store: string; nm: string; price: number; mod: number; q: number; net: number; upTo: number; uplift: number };

export type PricingEndingsResult = {
  dist: Record<PeBucket, { count: number; net: number }>;
  roundUp: PeItem[];        // 切り上げ余地（¥X70〜¥X99・uplift降順）
  totals: { items: number; roundUpUplift: number; roundUpCount: number };
};

const bucketOf = (mod: number): PeBucket => (mod === 0 ? "round" : mod >= 70 ? "justBelow" : mod <= 29 ? "low" : "mid");

let _cache: PricingEndingsResult | null = null;

export function buildPricingEndings(): PricingEndingsResult {
  if (_cache) return _cache;
  const dist: Record<PeBucket, { count: number; net: number }> = {
    round: { count: 0, net: 0 }, justBelow: { count: 0, net: 0 }, low: { count: 0, net: 0 }, mid: { count: 0, net: 0 },
  };
  const roundUp: PeItem[] = [];
  let items = 0;
  for (const s of menuStores()) {
    const name = s.name.replace(/[\s　]/g, " ");
    for (const it of matrix(s.cd, { excludeOtoshi: true }).items) {
      if (CHARGE_RE.test(it.nm) || it.q < MINQ || it.net <= 0) continue;
      const price = Math.round(it.net / it.q);
      if (price < 100) continue;
      items++;
      const mod = price % 100;
      const b = bucketOf(mod);
      dist[b].count++; dist[b].net += it.net;
      if (b === "justBelow") {
        const upTo = Math.ceil(price / 100) * 100;
        const uplift = (upTo - price) * it.q;
        roundUp.push({ cd: s.cd, store: name, nm: it.nm, price, mod, q: it.q, net: it.net, upTo, uplift });
      }
    }
  }
  roundUp.sort((a, b) => b.uplift - a.uplift);
  _cache = { dist, roundUp, totals: { items, roundUpUplift: roundUp.reduce((s, x) => s + x.uplift, 0), roundUpCount: roundUp.length } };
  return _cache;
}

// 価格弾力性の実測。前年と今年の品目別 単価（売上÷出数）を突き合わせ、実際に値上げした
// 商品の出数変化を計測。値上げ率に対する出数変化率＝実測の価格弾力性。値上げシミュの
// 「需要一定」仮定を実データで裏付ける。名寄せは menuPrev の正規化（サイズ・金額表記除去）に準拠。
import { matrix, menuStores } from "./menuMatrix";
import { prevItem, hasPrevMenu, MENU_PREV_PERIOD } from "./menuPrev";

const MINQ = 50; // 両年で出数50以上の品目のみ（ノイズ除去）
const CHARGE_RE = /お通し|付だし|付出し|突出し|席料|チャージ|サービス料|送料|消費税/;

export type ElItem = {
  cd: string; store: string; nm: string;
  qPrev: number; qCur: number; pricePrev: number; priceCur: number;
  pctP: number; pctQ: number; netCur: number; elasticity: number | null;
  band: "up" | "down" | "flat";
};

export type ElStore = { cd: string; name: string; raised: number; avgPctP: number; avgPctQ: number; elasticity: number | null };

export type ElasticityResult = {
  items: ElItem[];           // 価格変化のあった品目（出数降順）
  raised: ElItem[];          // 値上げ品目
  stores: ElStore[];
  totals: { matched: number; raisedCount: number; loweredCount: number; avgPctP: number; avgPctQ: number; wElasticity: number | null };
  prevPeriod: string;
};

let _cache: ElasticityResult | null = null;

export function buildElasticity(): ElasticityResult {
  if (_cache) return _cache;
  const items: ElItem[] = [];
  const byStore = new Map<string, { name: string; items: ElItem[] }>();
  for (const s of menuStores()) {
    if (!hasPrevMenu(s.cd)) continue;
    const cur = matrix(s.cd, { excludeOtoshi: true });
    for (const it of cur.items) {
      if (CHARGE_RE.test(it.nm)) continue;
      const pv = prevItem(s.cd, it.nm);
      if (!pv || pv.q < MINQ || it.q < MINQ || pv.net <= 0) continue;
      const pricePrev = pv.net / pv.q, priceCur = it.net / it.q;
      if (pricePrev <= 0 || priceCur <= 0) continue;
      const pctP = (priceCur / pricePrev - 1) * 100;
      const pctQ = (it.q / pv.q - 1) * 100;
      if (Math.abs(pctP) > 80) continue; // 単価の付替え等の異常値を除外
      const band: ElItem["band"] = pctP >= 3 ? "up" : pctP <= -3 ? "down" : "flat";
      const elasticity = Math.abs(pctP) >= 3 ? pctQ / pctP : null;
      const row: ElItem = { cd: s.cd, store: s.name.replace(/[\s　]/g, " "), nm: it.nm, qPrev: pv.q, qCur: it.q, pricePrev, priceCur, pctP, pctQ, netCur: it.net, elasticity, band };
      items.push(row);
      if (!byStore.has(s.cd)) byStore.set(s.cd, { name: row.store, items: [] });
      byStore.get(s.cd)!.items.push(row);
    }
  }
  items.sort((a, b) => b.netCur - a.netCur);
  const raised = items.filter((x) => x.band === "up");
  const lowered = items.filter((x) => x.band === "down");
  // 売上加重の弾力性（値上げ品目のみ）
  const wP = raised.reduce((s, x) => s + x.netCur * x.pctP, 0);
  const wQ = raised.reduce((s, x) => s + x.netCur * x.pctQ, 0);
  const wElasticity = Math.abs(wP) > 1 ? wQ / wP : null;
  const avgPctP = raised.length ? raised.reduce((s, x) => s + x.pctP, 0) / raised.length : 0;
  const avgPctQ = raised.length ? raised.reduce((s, x) => s + x.pctQ, 0) / raised.length : 0;

  const stores: ElStore[] = [...byStore.entries()].map(([cd, v]) => {
    const up = v.items.filter((x) => x.band === "up");
    const sP = up.reduce((s, x) => s + x.netCur * x.pctP, 0), sQ = up.reduce((s, x) => s + x.netCur * x.pctQ, 0);
    return { cd, name: v.name, raised: up.length, avgPctP: up.length ? up.reduce((s, x) => s + x.pctP, 0) / up.length : 0, avgPctQ: up.length ? up.reduce((s, x) => s + x.pctQ, 0) / up.length : 0, elasticity: Math.abs(sP) > 1 ? sQ / sP : null };
  }).filter((x) => x.raised > 0).sort((a, b) => b.raised - a.raised);

  _cache = { items, raised, stores, totals: { matched: items.length, raisedCount: raised.length, loweredCount: lowered.length, avgPctP, avgPctQ, wElasticity }, prevPeriod: MENU_PREV_PERIOD };
  return _cache;
}

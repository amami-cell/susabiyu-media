// プライスポイント分析。商品の税抜単価(売上÷出数)を価格帯に束ね、
// 出数・品目数・売上の分布から値ごろ感・厚い/空白の価格帯を可視化。
import { matrix, menuStores, menuPeriod, hasMenuData } from "@/lib/menuMatrix";
import { prevItemMap, hasPrevMenu, MENU_PREV_PERIOD } from "@/lib/menuPrev";

export const PP_STORES = menuStores;
export const ppPeriod = menuPeriod;
export const hasPp = hasMenuData;
export const hasPpPrev = hasPrevMenu;
export const PP_PREV_PERIOD = MENU_PREV_PERIOD;
const OTOSHI_RE = /お通し|付出|チャージ|charge|table|席料|お席|テーブル/i;

// 価格帯（税抜単価・円）
const EDGES = [0, 300, 500, 700, 900, 1200, 1600, 2000, 3000, Infinity];
const LABELS = ["〜299", "300〜499", "500〜699", "700〜899", "900〜1,199", "1,200〜1,599", "1,600〜1,999", "2,000〜2,999", "3,000〜"];

export type PpBand = {
  idx: number; label: string; lo: number; hi: number;
  items: number;   // 品目数
  q: number;       // 出数合計
  net: number;     // 売上合計(税抜)
  qShare: number;  // 出数構成%
  avgPrice: number;// 帯内の加重平均単価
};
export type PpItem = { nm: string; q: number; net: number; price: number; band: number };
export type PpResult = {
  bands: PpBand[]; items: PpItem[];
  totalQ: number; totalNet: number; avgPrice: number;
  modeByQ: PpBand | null;      // 最多出数の価格帯
  modeByItems: PpBand | null;  // 品目が最も多い価格帯
  gaps: PpBand[];              // 空白価格帯（品目0だが前後に出数あり）
  maxQ: number;
};

function bandOf(p: number): number {
  for (let i = 0; i < LABELS.length; i++) if (p >= EDGES[i] && p < EDGES[i + 1]) return i;
  return LABELS.length - 1;
}

// 前年（2025）の価格帯別出数分布。お通し等は除外。無ければ null。
export type PpPrevBand = { idx: number; label: string; q: number; qShare: number };
export function prevBands(cd: string): { bands: PpPrevBand[]; totalQ: number } | null {
  if (!hasPrevMenu(cd)) return null;
  const bands: PpPrevBand[] = LABELS.map((label, i) => ({ idx: i, label, q: 0, qShare: 0 }));
  let totalQ = 0;
  for (const [k, it] of prevItemMap(cd)) {
    if (OTOSHI_RE.test(k) || !(it.q > 0) || !(it.net > 0)) continue;
    bands[bandOf(it.net / it.q)].q += it.q;
    totalQ += it.q;
  }
  for (const b of bands) b.qShare = totalQ > 0 ? (b.q / totalQ) * 100 : 0;
  return { bands, totalQ };
}

export function buildPricePoint(cd: string): PpResult {
  const m = matrix(cd, { excludeOtoshi: true });
  const items: PpItem[] = m.items
    .map((it) => { const price = it.q > 0 ? it.net / it.q : 0; return { nm: it.nm, q: it.q, net: it.net, price, band: bandOf(price) }; })
    .filter((it) => it.price > 0)
    .sort((a, b) => b.price - a.price);
  const bands: PpBand[] = LABELS.map((label, i) => ({
    idx: i, label, lo: EDGES[i], hi: EDGES[i + 1],
    items: 0, q: 0, net: 0, qShare: 0, avgPrice: 0,
  }));
  for (const it of items) { const b = bands[it.band]; b.items++; b.q += it.q; b.net += it.net; }
  let totalQ = 0, totalNet = 0;
  for (const b of bands) { totalQ += b.q; totalNet += b.net; b.avgPrice = b.q > 0 ? b.net / b.q : 0; }
  for (const b of bands) b.qShare = totalQ > 0 ? (b.q / totalQ) * 100 : 0;
  const avgPrice = totalQ > 0 ? totalNet / totalQ : 0;
  const withQ = bands.filter((b) => b.q > 0);
  const modeByQ = withQ.length ? [...withQ].sort((a, b) => b.q - a.q)[0] : null;
  const modeByItems = bands.some((b) => b.items > 0) ? [...bands].sort((a, b) => b.items - a.items)[0] : null;
  // 空白価格帯：品目0 かつ 前後いずれかに出数がある（最小〜最大の内側）
  const firstQ = bands.findIndex((b) => b.q > 0);
  const lastQ = bands.length - 1 - [...bands].reverse().findIndex((b) => b.q > 0);
  const gaps = bands.filter((b) => b.items === 0 && b.idx > firstQ && b.idx < lastQ);
  const maxQ = Math.max(1, ...bands.map((b) => b.q));
  return { bands, items, totalQ, totalNet, avgPrice, modeByQ, modeByItems, gaps, maxQ };
}

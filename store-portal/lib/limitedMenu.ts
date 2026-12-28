// 期間限定・フェアの全社効果。FW_PROMO_DETECT（通年で出ていない＝限定/フェア/季節候補）を
// 全イニシ店で横断集計・名寄せ。貢献額ランキングと、1店のみで強い「全店展開候補」を抽出。
import { FW_PROMO_DETECT } from "./promoDetect";
import { FW_STORES } from "./fwStores";

const norm = (s: string) => s.replace(/[\s　]/g, "").replace(/[0-9０-９]+円?/g, "").replace(/（.*?）|\(.*?\)/g, "").trim();
const nameOf = (cd: string) => (FW_STORES.find((x) => x.cd === cd)?.name ?? cd).replace(/[\s　]/g, " ");

export type LimitedRow = {
  key: string; nm: string;
  storeCount: number;
  stores: { cd: string; name: string; q: number; u: number }[]; // 売上降順
  q: number; u: number;
  topStore: string;
  rollout: boolean; // 1店のみで貢献大＝全店展開候補
};

export type LimitedResult = {
  rows: LimitedRow[];            // 貢献額(u)降順・全件
  rollout: LimitedRow[];        // 横展開候補
  common: LimitedRow[];         // 2店以上で展開中
  totals: { u: number; items: number; stores: number };
  uP75: number;
};

let _cache: LimitedResult | null = null;

export function buildLimitedMenu(): LimitedResult {
  if (_cache) return _cache;
  type Agg = { key: string; byStore: { cd: string; name: string; q: number; u: number }[] };
  const map = new Map<string, Agg>();
  let storeSet = new Set<string>();
  for (const cd in FW_PROMO_DETECT) {
    const d = FW_PROMO_DETECT[cd];
    if (!d?.items?.length) continue;
    storeSet.add(cd);
    for (const it of d.items) {
      const key = norm(it.nm);
      if (!key) continue;
      let a = map.get(key);
      if (!a) { a = { key, byStore: [] }; map.set(key, a); }
      const ex = a.byStore.find((x) => x.cd === cd);
      if (ex) { ex.q += it.q; ex.u += it.u; }
      else a.byStore.push({ cd, name: nameOf(cd), q: it.q, u: it.u });
    }
  }
  const rows: LimitedRow[] = [];
  for (const a of map.values()) {
    const bs = a.byStore.sort((x, y) => y.u - x.u);
    const q = bs.reduce((t, x) => t + x.q, 0);
    const u = bs.reduce((t, x) => t + x.u, 0);
    rows.push({ key: a.key, nm: bs[0].name ? (FW_PROMO_DETECT[bs[0].cd]?.items.find((i) => norm(i.nm) === a.key)?.nm ?? a.key) : a.key,
      storeCount: bs.length, stores: bs, q, u, topStore: bs[0].name, rollout: false });
  }
  rows.sort((a, b) => b.u - a.u);
  const uVals = rows.map((r) => r.u).sort((a, b) => a - b);
  const uP75 = uVals.length ? uVals[Math.floor(uVals.length * 0.75)] : 0;
  for (const r of rows) if (r.storeCount === 1 && r.u >= uP75) r.rollout = true;
  const rollout = rows.filter((r) => r.rollout).slice(0, 30);
  const common = rows.filter((r) => r.storeCount >= 2).slice(0, 30);
  const totals = { u: rows.reduce((t, r) => t + r.u, 0), items: rows.length, stores: storeSet.size };
  _cache = { rows, rollout, common, totals, uP75 };
  return _cache;
}

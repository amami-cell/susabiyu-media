// 全社メニュー横断ランキング。ABC（matrix）を全イニシ店で横断集計し、同名メニューを名寄せ。
// 「全社で稼ぐ商品（粗利合計）」と、少数店でしか出ていないが粗利効率の高い「横展開候補」を抽出。
import { matrix, menuStores } from "./menuMatrix";

const norm = (s: string) => s.replace(/[\s　]/g, "").replace(/[0-9０-９]+円?/g, "").replace(/（.*?）|\(.*?\)/g, "").trim();
// お通し・席料・チャージ等の料金行（メニューではないため横断から除外）
const CHARGE_RE = /お通し|付だし|付出し|突出し|席料|チャージ|サービス料|お席|指名|送料|消費税/;

export type MenuCrossRow = {
  key: string; nm: string;        // 代表表示名（最大粗利の店の表記）
  storeCount: number;             // 出ている店数
  storeNames: string[];           // 店名（粗利降順）
  q: number; net: number; gp: number; genka: number;
  gpRate: number;                 // 粗利率（合計ベース）
  avgGpPerStore: number;          // 1店あたり粗利
  topStore: string;               // 最も稼ぐ店
  rollout: boolean;               // 横展開候補
};

export type MenuCrossResult = {
  rows: MenuCrossRow[];           // 粗利降順（全件）
  rollout: MenuCrossRow[];        // 横展開候補（粗利効率の高い少数店メニュー）
  totals: { gp: number; items: number; stores: number };
  medGpRate: number;
};

let _cache: MenuCrossResult | null = null;

export function buildMenuCrossRank(): MenuCrossResult {
  if (_cache) return _cache;
  const stores = menuStores();
  type Agg = { key: string; byStore: { cd: string; name: string; nm: string; q: number; net: number; gp: number; genka: number }[] };
  const map = new Map<string, Agg>();
  for (const s of stores) {
    const m = matrix(s.cd, { excludeOtoshi: true });
    for (const it of m.items) {
      if (CHARGE_RE.test(it.nm)) continue; // 料金行は除外
      const key = norm(it.nm);
      if (!key) continue;
      let a = map.get(key);
      if (!a) { a = { key, byStore: [] }; map.set(key, a); }
      // 同一店内で表記ゆれが同じキーに名寄せされる場合は1店に合算（店数の水増し防止）
      const ex = a.byStore.find((x) => x.cd === s.cd);
      if (ex) { ex.q += it.q; ex.net += it.net; ex.gp += it.gp; ex.genka += it.genka; }
      else a.byStore.push({ cd: s.cd, name: s.name, nm: it.nm, q: it.q, net: it.net, gp: it.gp, genka: it.genka });
    }
  }
  const rows: MenuCrossRow[] = [];
  for (const a of map.values()) {
    const bs = a.byStore.sort((x, y) => y.gp - x.gp);
    const q = bs.reduce((t, x) => t + x.q, 0);
    const net = bs.reduce((t, x) => t + x.net, 0);
    const gp = bs.reduce((t, x) => t + x.gp, 0);
    const genka = bs.reduce((t, x) => t + x.genka, 0);
    rows.push({
      key: a.key, nm: bs[0].nm, storeCount: bs.length,
      storeNames: bs.map((x) => x.name.replace(/[\s　]/g, " ")),
      q, net, gp, genka, gpRate: net > 0 ? (gp / net) * 100 : 0,
      avgGpPerStore: gp / bs.length, topStore: bs[0].name.replace(/[\s　]/g, " "),
      rollout: false,
    });
  }
  rows.sort((a, b) => b.gp - a.gp);
  // 粗利率の中央値
  const rates = rows.map((r) => r.gpRate).filter((x) => x > 0).sort((a, b) => a - b);
  const medGpRate = rates.length ? rates[Math.floor(rates.length / 2)] : 0;
  // 横展開候補：出店数2店以下・粗利率が中央値以上・1店あたり粗利が上位（≥全体の1店あたり粗利75パーセンタイル）
  const perStoreVals = rows.map((r) => r.avgGpPerStore).sort((a, b) => a - b);
  const p75 = perStoreVals.length ? perStoreVals[Math.floor(perStoreVals.length * 0.75)] : 0;
  for (const r of rows) {
    // 原価未登録（genka=0＝粗利率100%の疑い）は横展開候補から除外し、粗利率が実在する商品に限定
    if (r.storeCount <= 2 && r.genka > 0 && r.gpRate >= medGpRate && r.gpRate < 99.5 && r.avgGpPerStore >= p75) r.rollout = true;
  }
  const rollout = rows.filter((r) => r.rollout).sort((a, b) => b.avgGpPerStore - a.avgGpPerStore).slice(0, 30);
  const totals = { gp: rows.reduce((t, r) => t + r.gp, 0), items: rows.length, stores: stores.length };
  _cache = { rows, rollout, totals, medGpRate };
  return _cache;
}

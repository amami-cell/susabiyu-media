// メニューのパレート集中度。各店の商品を売上順に累積し、売上の80%を稼ぐ品目数（集中度）と
// 死に筋（売上寄与の極小品目）の多さを指数化。メニュー絞り込み・死に筋整理の判断材料に。
import { matrix, menuStores } from "./menuMatrix";

const CHARGE_RE = /お通|付だし|付出|突出|席料|チャージ|charge|サービス料|送料|消費税/i;

export type MpRow = {
  cd: string; name: string;
  itemCount: number; totalNet: number;
  n80: number; n80Share: number;        // 売上80%を稼ぐ品目数・その構成比%
  top10Share: number;                   // 上位10品目の売上シェア%
  deadCount: number; deadShare: number; // 死に筋（寄与0.1%未満）の品目数・その品目構成比%
};

export type MenuParetoResult = {
  rows: MpRow[];
  totals: { avgN80Share: number; avgDeadShare: number; stores: number };
};

let _cache: MenuParetoResult | null = null;

export function buildMenuPareto(): MenuParetoResult {
  if (_cache) return _cache;
  const rows: MpRow[] = [];
  for (const s of menuStores()) {
    const items = matrix(s.cd, { excludeOtoshi: true }).items.filter((it) => !CHARGE_RE.test(it.nm) && it.net > 0).sort((a, b) => b.net - a.net);
    if (items.length < 5) continue;
    const totalNet = items.reduce((a, it) => a + it.net, 0);
    if (totalNet <= 0) continue;
    let cum = 0, n80 = 0;
    for (const it of items) { cum += it.net; n80++; if (cum >= totalNet * 0.8) break; }
    const top10Share = (items.slice(0, 10).reduce((a, it) => a + it.net, 0) / totalNet) * 100;
    const dead = items.filter((it) => it.net / totalNet < 0.001);
    rows.push({
      cd: s.cd, name: s.name.replace(/[\s　]/g, " "),
      itemCount: items.length, totalNet,
      n80, n80Share: (n80 / items.length) * 100, top10Share,
      deadCount: dead.length, deadShare: (dead.length / items.length) * 100,
    });
  }
  rows.sort((a, b) => b.deadShare - a.deadShare); // 死に筋比率の高い順（絞り込み余地大）
  const totals = {
    avgN80Share: rows.length ? rows.reduce((a, r) => a + r.n80Share, 0) / rows.length : 0,
    avgDeadShare: rows.length ? rows.reduce((a, r) => a + r.deadShare, 0) / rows.length : 0,
    stores: rows.length,
  };
  _cache = { rows, totals };
  return _cache;
}

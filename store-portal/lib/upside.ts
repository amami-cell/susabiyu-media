// 全社伸びしろ（業態ベンチマーク到達）。
// 各店が「自業態の上位25%水準」の営業利益率に到達した場合の営業利益の増分を金額化し、
// 打ち手別（原価率・人件費率）の内訳も試算する。P&L（売上・各率）＋業態（catmix）を統合。
//
// 方法論の注意：
//  ・あくまで到達前提の試算（上限の目安）。確定値ではない。
//  ・全社合計は営業利益率ギャップでネット計算（原価・人件費・その他を内包）。
//  ・原価率/人件費率の内訳は「打ち手の目安」で、営業利益ギャップの構成要素。
//    他要因と重複しうるため、両者を足して営業利益伸びしろにはならない。
import { buildProfitLoss } from "./profitLoss";
import { computeCatMix, CM_TYPES, type CmType } from "./catmix";

export type UpStore = {
  cd: string; name: string; ini: boolean; type: CmType; sales: number;
  opRate: number; costRate: number; laborRate: number;
  benchOp: number; benchCost: number; benchLabor: number;
  opGapPt: number; upsideOp: number;
  costGapPt: number; costUpside: number;
  laborGapPt: number; laborUpside: number;
};
export type UpType = { type: CmType; count: number; benchOp: number; benchCost: number; benchLabor: number; avgOp: number };
export type UpResult = {
  period: string; benchPctl: number;
  stores: UpStore[];
  types: UpType[];
  totals: { targetStores: number; totalStores: number; sales: number; upsideOp: number; costUpside: number; laborUpside: number };
};

// 線形補間つき分位点（0..1）。xs は昇順でなくてよい。
function quantile(xs: number[], q: number): number {
  const a = xs.slice().sort((x, y) => x - y);
  if (!a.length) return 0;
  if (a.length === 1) return a[0];
  const pos = (a.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  if (lo === hi) return a[lo];
  return a[lo] + (a[hi] - a[lo]) * (pos - lo);
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

let _cache: UpResult | null = null;

export function buildUpside(): UpResult {
  if (_cache) return _cache;
  const pl = buildProfitLoss();
  const cm = computeCatMix();
  const typeByCd: Record<string, CmType> = {};
  for (const s of cm) if (s.cd) typeByCd[s.cd] = s.type;

  // 対象：P&Lが有効（原価率・人件費率が取れている）＋売上>0＋業態が分かる店
  const base = pl.stores.filter((s) => s.dataOk && s.sales > 0 && typeByCd[s.cd]);

  // 業態ごとのベンチマーク（上位25%水準）
  const Q = 0.75; // 営業利益率は高いほど良い→上位25%＝75パーセンタイル
  const types: UpType[] = [];
  const benchByType: Record<string, { op: number; cost: number; labor: number }> = {};
  for (const type of CM_TYPES) {
    const rel = base.filter((s) => typeByCd[s.cd] === type);
    if (!rel.length) continue;
    const benchOp = r1(quantile(rel.map((s) => s.opRate), Q));
    const benchCost = r1(quantile(rel.map((s) => s.costRate), 1 - Q)); // 原価率は低いほど良い
    const benchLabor = r1(quantile(rel.map((s) => s.laborRate), 1 - Q)); // 人件費率は低いほど良い
    benchByType[type] = { op: benchOp, cost: benchCost, labor: benchLabor };
    types.push({ type, count: rel.length, benchOp, benchCost, benchLabor, avgOp: r1(avg(rel.map((s) => s.opRate))) });
  }

  const stores: UpStore[] = base.map((s) => {
    const b = benchByType[typeByCd[s.cd]];
    const opGapPt = Math.max(0, r1(b.op - s.opRate));
    const costGapPt = Math.max(0, r1(s.costRate - b.cost));
    const laborGapPt = Math.max(0, r1(s.laborRate - b.labor));
    return {
      cd: s.cd, name: s.name, ini: s.ini, type: typeByCd[s.cd], sales: s.sales,
      opRate: s.opRate, costRate: s.costRate, laborRate: s.laborRate,
      benchOp: b.op, benchCost: b.cost, benchLabor: b.labor,
      opGapPt, upsideOp: Math.round((opGapPt / 100) * s.sales),
      costGapPt, costUpside: Math.round((costGapPt / 100) * s.sales),
      laborGapPt, laborUpside: Math.round((laborGapPt / 100) * s.sales),
    };
  }).sort((a, b) => b.upsideOp - a.upsideOp);

  const totals = {
    targetStores: stores.filter((s) => s.upsideOp > 0).length,
    totalStores: stores.length,
    sales: stores.reduce((a, s) => a + s.sales, 0),
    upsideOp: stores.reduce((a, s) => a + s.upsideOp, 0),
    costUpside: stores.reduce((a, s) => a + s.costUpside, 0),
    laborUpside: stores.reduce((a, s) => a + s.laborUpside, 0),
  };

  _cache = { period: pl.period, benchPctl: 25, stores, types, totals };
  return _cache;
}

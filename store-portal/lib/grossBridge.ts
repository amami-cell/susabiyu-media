// 粗利ブリッジ（前年→今年）。全社の粗利変化を「客数要因・客単価要因・原価率要因」に厳密分解。
// 粗利=売上×(1−原価率)。Δ粗利 = 客数要因 + 客単価要因 + 原価率要因（完全分解・残差なし）。
// 前年実績のある店のみ対象。客数はアラカルト基準（店客数の近似）。
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "./abcReal";
import { CM_CATS } from "./catmix";
import { prevMonth, hasPrev, ABC_PREV_YEAR } from "./abcPrev";
import { FW_STORES } from "./fwStores";

const normName = (s: string) => s.replace(/[\s　]/g, " ");
type Row = { month: number; uriage: number; genkaritsu: number; kyakusu: number };
const curRows = (name: string, cat: string): Row[] => ((ABC_REAL[name] as unknown as Record<string, Row[]>)[cat] ?? []);

type Agg = { sales: number; cost: number; kyaku: number };
function storeAgg(name: string, year: "cur" | "prev"): Agg {
  let sales = 0, cost = 0, kyaku = 0;
  for (let m = 1; m <= ABC_MONTHS_WITH_DATA; m++) {
    if (year === "cur") {
      for (const c of CM_CATS) { const r = curRows(name, c).find((x) => x.month === m); if (r) { sales += r.uriage || 0; cost += (r.uriage || 0) * ((r.genkaritsu || 0) / 100); } }
      const a = curRows(name, "arakaruto").find((x) => x.month === m); if (a) kyaku += a.kyakusu || 0;
    } else {
      for (const c of CM_CATS) { const r = prevMonth(name, c, m); if (r) { sales += r.uriage || 0; cost += (r.uriage || 0) * ((r.genkaritsu || 0) / 100); } }
      const a = prevMonth(name, "arakaruto", m); if (a) kyaku += a.kyakusu || 0;
    }
  }
  return { sales, cost, kyaku };
}

// 1店の粗利要因分解（前年→今年）
function decompose(cur: Agg, prev: Agg) {
  const mPrev = prev.sales > 0 ? 1 - prev.cost / prev.sales : 0;       // 前年 粗利率
  const mCur = cur.sales > 0 ? 1 - cur.cost / cur.sales : 0;           // 今年 粗利率
  const tPrev = prev.kyaku > 0 ? prev.sales / prev.kyaku : 0;          // 前年 客単価
  const tCur = cur.kyaku > 0 ? cur.sales / cur.kyaku : 0;              // 今年 客単価
  const kFactor = (cur.kyaku - prev.kyaku) * tPrev * mPrev;            // 客数要因
  const tFactor = cur.kyaku * (tCur - tPrev) * mPrev;                  // 客単価要因
  const cFactor = cur.sales * (mCur - mPrev);                          // 原価率要因
  return { kFactor, tFactor, cFactor, grossPrev: prev.sales * mPrev, grossCur: cur.sales * mCur };
}

export type GbStore = { cd: string | null; name: string; kFactor: number; tFactor: number; cFactor: number; delta: number };
export type GrossBridgeResult = {
  grossPrev: number; grossCur: number;
  kFactor: number; tFactor: number; cFactor: number; delta: number;
  stores: GbStore[];
  prevYear: number;
};

let _cache: GrossBridgeResult | null = null;

export function buildGrossBridge(): GrossBridgeResult {
  if (_cache) return _cache;
  let gp = 0, gc = 0, kF = 0, tF = 0, cF = 0;
  const stores: GbStore[] = [];
  const cdOf = (name: string) => FW_STORES.find((s) => s.name.replace(/[\s　]/g, "") === name.replace(/[\s　]/g, ""))?.cd ?? null;
  for (const name of ABC_STORES) {
    if (!hasPrev(name)) continue;
    const cur = storeAgg(name, "cur"), prev = storeAgg(name, "prev");
    if (prev.sales <= 0 || cur.sales <= 0) continue;
    const d = decompose(cur, prev);
    gp += d.grossPrev; gc += d.grossCur; kF += d.kFactor; tF += d.tFactor; cF += d.cFactor;
    stores.push({ cd: cdOf(name), name: normName(name), kFactor: d.kFactor, tFactor: d.tFactor, cFactor: d.cFactor, delta: d.kFactor + d.tFactor + d.cFactor });
  }
  stores.sort((a, b) => a.delta - b.delta); // マイナス寄与の大きい順
  _cache = { grossPrev: gp, grossCur: gc, kFactor: kF, tFactor: tF, cFactor: cF, delta: gc - gp, stores, prevYear: ABC_PREV_YEAR };
  return _cache;
}

// 業態別 利益・生産性ベンチマーク。業態（catmix）ごとに、FL・利益率・人時売上高・客単価の
// 標準値と各店の乖離を集計。P&L＋人時＋客単価の実データを統合（イニシエート店）。
import { computeCatMix, CM_TYPES, type CmType } from "./catmix";
import { buildProfitLoss } from "./profitLoss";
import { buildLaborMetrics } from "./laborMetrics";
import { buildBillMetrics } from "./billMetrics";

export type TpStore = {
  cd: string; name: string; type: CmType;
  flRate: number; opRate: number; costRate: number; laborRate: number;
  jiUriage: number; tanka: number;
  flVsType: number; opVsType: number; // 業態平均との差（ポイント）
};
export type TpType = {
  type: CmType; count: number;
  avgFl: number; avgOp: number; avgCost: number; avgLabor: number; avgJiUriage: number; avgTanka: number;
};
export type TpResult = { period: string; types: TpType[]; stores: TpStore[] };

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

let _cache: TpResult | null = null;

export function buildTypeProfitBench(): TpResult {
  if (_cache) return _cache;
  const cm = computeCatMix();
  const typeByCd: Record<string, CmType> = {};
  for (const s of cm) if (s.cd) typeByCd[s.cd] = s.type;

  const pl = buildProfitLoss();
  const plByCd: Record<string, any> = {}; for (const s of pl.stores) plByCd[s.cd] = s;
  const labor = buildLaborMetrics();
  const jiByCd: Record<string, number> = {}; for (const s of labor.stores) jiByCd[s.cd] = s.jiUriage;
  const bill = buildBillMetrics();
  const tankaByCd: Record<string, number> = {}; for (const s of bill.stores) tankaByCd[s.cd] = s.avgPerCover;

  const stores0: Omit<TpStore, "flVsType" | "opVsType">[] = [];
  for (const [cd, type] of Object.entries(typeByCd)) {
    const p = plByCd[cd]; if (!p) continue;
    stores0.push({
      cd, name: p.name, type,
      flRate: p.flRate, opRate: p.opRate, costRate: p.costRate, laborRate: p.laborRate,
      jiUriage: jiByCd[cd] || 0, tanka: tankaByCd[cd] || 0,
    });
  }

  const types: TpType[] = CM_TYPES.map((type) => {
    const rel = stores0.filter((s) => s.type === type);
    return {
      type, count: rel.length,
      avgFl: r1(avg(rel.map((s) => s.flRate))), avgOp: r1(avg(rel.map((s) => s.opRate))),
      avgCost: r1(avg(rel.map((s) => s.costRate))), avgLabor: r1(avg(rel.map((s) => s.laborRate))),
      avgJiUriage: Math.round(avg(rel.filter((s) => s.jiUriage > 0).map((s) => s.jiUriage))),
      avgTanka: Math.round(avg(rel.filter((s) => s.tanka > 0).map((s) => s.tanka))),
    };
  }).filter((t) => t.count > 0);

  const typeMap: Record<string, TpType> = {}; for (const t of types) typeMap[t.type] = t;
  const stores: TpStore[] = stores0.map((s) => ({
    ...s,
    flVsType: r1(s.flRate - (typeMap[s.type]?.avgFl ?? s.flRate)),
    opVsType: r1(s.opRate - (typeMap[s.type]?.avgOp ?? s.opRate)),
  })).sort((a, b) => (a.type === b.type ? b.opRate - a.opRate : CM_TYPES.indexOf(a.type) - CM_TYPES.indexOf(b.type)));

  _cache = { period: pl.period, types, stores };
  return _cache;
}

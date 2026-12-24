// 原価率 月次アラート：店舗×月の実原価率（Infomart実仕入÷ABC月次売上）を、その店の基準（中央値）と比較し、
//   急騰した月を異常として検知・ランキング。仕入ロス・過剰仕入・歩留まり悪化の発生タイミングを特定。
import { buildPurchaseCost } from "./purchaseCost";

export type CaFlag = { cd: string; name: string; ini: boolean; m: number; rate: number; base: number; dev: number; sev: "crit" | "warn"; impactYen: number };
export type CaStore = { cd: string; name: string; ini: boolean; base: number; months: { m: number; rate: number; dev: number; sev: "crit" | "warn" | "ok" }[]; worstDev: number; flagCount: number };
export type CaResult = {
  periodLabel: string;
  warnPt: number; critPt: number;
  stores: CaStore[];     // 最大乖離の大きい順
  flags: CaFlag[];       // 全異常月、影響額の大きい順
  totImpact: number;
};

const WARN = 3.0, CRIT = 6.0;
const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: CaResult | null = null;

export function buildCostAlert(): CaResult {
  if (_cache) return _cache;
  const pc = buildPurchaseCost();
  const stores: CaStore[] = [];
  const flags: CaFlag[] = [];

  for (const p of pc.rows) {
    if (!p.months || p.months.length < 3) continue; // 月数が少ない店は基準が不安定なため除外
    const rates = p.months.map((m) => m.actualRate).filter((x) => x > 0).sort((a, b) => a - b);
    if (!rates.length) continue;
    const base = rates[Math.floor(rates.length / 2)]; // 中央値
    const months = p.months.map((m) => {
      const dev = r1(m.actualRate - base);
      const sev: "crit" | "warn" | "ok" = dev >= CRIT ? "crit" : dev >= WARN ? "warn" : "ok";
      if (sev !== "ok") {
        const impactYen = Math.round((dev / 100) * m.sales);
        flags.push({ cd: p.cd, name: p.name, ini: p.ini, m: m.m, rate: m.actualRate, base: r1(base), dev, sev, impactYen });
      }
      return { m: m.m, rate: m.actualRate, dev, sev };
    });
    const devs = months.map((m) => m.dev);
    stores.push({ cd: p.cd, name: p.name, ini: p.ini, base: r1(base), months, worstDev: Math.max(0, ...devs), flagCount: months.filter((m) => m.sev !== "ok").length });
  }

  stores.sort((a, b) => b.worstDev - a.worstDev);
  flags.sort((a, b) => b.impactYen - a.impactYen);
  _cache = {
    periodLabel: pc.periodLabel, warnPt: WARN, critPt: CRIT,
    stores, flags, totImpact: flags.reduce((a, f) => a + Math.max(0, f.impactYen), 0),
  };
  return _cache;
}

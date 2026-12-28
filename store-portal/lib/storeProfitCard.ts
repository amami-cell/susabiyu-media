// 店舗カルテ 利益版。1店の利益・FL・人時・客単価・損益分岐・前年比・予実を統合。追加収集なし。
import { buildProfitLoss } from "./profitLoss";
import { buildLaborMetrics } from "./laborMetrics";
import { buildBreakeven } from "./breakeven";
import { buildBudgetActualFw } from "./budgetActualFw";
import { buildProfitLossYoy } from "./profitLossYoy";
import { buildBillMetrics } from "./billMetrics";
import { buildDailyTrend } from "./dailyTrend";
import { buildProfitDriver } from "./profitDriver";

export type StoreCard = {
  cd: string; name: string; ini: boolean; period: string;
  pl: { sales: number; costRate: number; laborRate: number; flRate: number; sgaTotal: number; opProfit: number; opRate: number; food: number; drink: number; grossProfit: number } | null;
  labor: { jiUriage: number; jiSeisan: number; roudouBunpai: number; hours: number } | null;
  bill: { avgPerCover: number; avgGroupSpend: number; avgParty: number; itemsPerCover: number } | null;
  be: { bep: number; safetyMargin: number; status: string } | null;
  yoy: { salesYoy: number | null; opYoy: number | null; flPt: number; opPt: number } | null;
  bud: { salesAchv: number; budSales: number; actSales: number } | null;
  daily: { bestDow: string; worstDow: string; lowCount: number; yoy: number | null } | null;
  driver: { topLabel: string; topImpact: number; topAction: string } | null;
};

export function storeCardList(): { cd: string; name: string; ini: boolean }[] {
  return buildProfitLoss().stores.map((s) => ({ cd: s.cd, name: s.name, ini: s.ini }));
}

const _cache: Record<string, StoreCard> = {};

export function buildStoreCard(cd: string): StoreCard {
  if (_cache[cd]) return _cache[cd];
  const pl = buildProfitLoss();
  const p = pl.stores.find((s) => s.cd === cd);
  const lab = buildLaborMetrics().stores.find((s) => s.cd === cd);
  const bl = buildBillMetrics().stores.find((s) => s.cd === cd);
  const be = buildBreakeven().stores.find((s) => s.cd === cd);
  let yoyS: any = null; try { yoyS = buildProfitLossYoy().stores.find((s) => s.cd === cd); } catch {}
  let budS: any = null; try { budS = buildBudgetActualFw().stores.find((s) => s.cd === cd); } catch {}
  const dl = buildDailyTrend().stores.find((s) => s.cd === cd);
  const dv = buildProfitDriver().stores.find((s) => s.cd === cd);

  const card: StoreCard = {
    cd, name: p?.name || dl?.name || cd, ini: p?.ini ?? false, period: pl.period,
    pl: p ? { sales: p.sales, costRate: p.costRate, laborRate: p.laborRate, flRate: p.flRate, sgaTotal: p.sgaTotal, opProfit: p.opProfit, opRate: p.opRate, food: p.food, drink: p.drink, grossProfit: p.grossProfit } : null,
    labor: lab ? { jiUriage: lab.jiUriage, jiSeisan: lab.jiSeisan, roudouBunpai: lab.roudouBunpai, hours: lab.hours } : null,
    bill: bl ? { avgPerCover: bl.avgPerCover, avgGroupSpend: bl.avgGroupSpend, avgParty: bl.avgParty, itemsPerCover: bl.itemsPerCover } : null,
    be: be ? { bep: be.bep, safetyMargin: be.safetyMargin, status: be.status } : null,
    yoy: yoyS ? { salesYoy: yoyS.salesYoy, opYoy: yoyS.opYoy, flPt: yoyS.flPt, opPt: yoyS.opPt } : null,
    bud: budS ? { salesAchv: budS.salesAchv, budSales: budS.budSales, actSales: budS.actSales } : null,
    daily: dl ? { bestDow: Object.entries(dl.byDow).sort((a, b) => b[1] - a[1])[0]?.[0] || "", worstDow: Object.entries(dl.byDow).filter(([, v]) => v > 0).sort((a, b) => a[1] - b[1])[0]?.[0] || "", lowCount: dl.lowCount, yoy: dl.yoy } : null,
    driver: dv ? { topLabel: dv.top.lab, topImpact: dv.top.impact, topAction: dv.top.action } : null,
  };
  _cache[cd] = card;
  return card;
}

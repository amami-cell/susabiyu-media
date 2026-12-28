// 経営ダッシュボード（役員1枚）。今セッションで作った全社KPIを集約。追加収集なし。
import { buildProfitLoss } from "./profitLoss";
import { buildLaborMetrics } from "./laborMetrics";
import { buildBreakeven } from "./breakeven";
import { buildBudgetActualFw } from "./budgetActualFw";
import { buildProfitLossYoy } from "./profitLossYoy";
import { buildProfitTrend } from "./profitTrend";
import { buildBillMetrics } from "./billMetrics";
import { buildDailyTrend } from "./dailyTrend";
import { buildProfitDriver } from "./profitDriver";
import { buildResty } from "./restyReserve";

export type ExecKpi = { key: string; label: string; value: string; sub?: string; tone?: "ok" | "warn" | "crit" | "fg"; page?: string };
export type ExecAlert = { cd: string; name: string; reason: string; detail: string; page: string };
export type ExecResult = {
  period: string;
  groups: { title: string; kpis: ExecKpi[] }[];
  alerts: ExecAlert[];
  driverTotals: { lab: string; total: number }[];
  grandUpside: number;
};

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

let _cache: ExecResult | null = null;

export function buildExecDashboard(): ExecResult {
  if (_cache) return _cache;
  const pl = buildProfitLoss();
  const labor = buildLaborMetrics();
  const be = buildBreakeven();
  let bud: any = null; try { bud = buildBudgetActualFw(); } catch {}
  let yoy: any = null; try { yoy = buildProfitLossYoy(); } catch {}
  const trend = buildProfitTrend();
  const bill = buildBillMetrics();
  const daily = buildDailyTrend();
  const driver = buildProfitDriver();
  let resty: any = null; try { resty = buildResty(); } catch {}

  const groups: ExecResult["groups"] = [
    {
      title: "売上・利益（1〜11月・税抜）", kpis: [
        { key: "sales", label: "全社売上", value: oku(pl.totals.sales), tone: "fg", page: "pl" },
        { key: "op", label: "店舗利益", value: oku(pl.totals.opProfit), sub: `利益率${pl.totals.opRate}%`, tone: "ok", page: "pl" },
        { key: "fl", label: "FL比率", value: `${pl.totals.flRate}%`, sub: `原価${pl.totals.costRate}%／人件費${pl.totals.laborRate}%`, tone: pl.totals.flRate <= 60 ? "ok" : "warn", page: "pl" },
        { key: "opyoy", label: "店舗利益 前年比", value: yoy ? `${yoy.totals.opYoy}%` : "–", sub: yoy ? `売上前年比${yoy.totals.salesYoy}%` : "", tone: yoy && yoy.totals.opYoy >= 100 ? "ok" : "warn", page: "plyoy" },
      ],
    },
    {
      title: "生産性・単価", kpis: [
        { key: "ji", label: "人時売上高", value: yen(labor.totals.jiUriage), sub: `労働分配率${labor.totals.roudouBunpai}%`, tone: "fg", page: "labor" },
        { key: "tanka", label: "客単価（税込）", value: yen(bill.totals.avgPerCover), sub: `組単価${yen(bill.totals.avgGroupSpend)}`, tone: "fg", page: "billspend" },
        { key: "trend", label: "利益率トレンド", value: `${trend.company[trend.company.length - 1]?.opRate ?? "–"}%`, sub: `失速店${trend.worsenCount}店`, tone: trend.worsenCount > 30 ? "warn" : "fg", page: "pltrend" },
        { key: "resty", label: "翌日 来店見込み", value: resty ? `${resty.totals.covers.toLocaleString()}名` : "–", sub: resty ? `予約${resty.totals.resCount}組` : "", tone: "fg", page: "restyreserve" },
      ],
    },
    {
      title: "健全性・予実", kpis: [
        { key: "safety", label: "安全余裕率", value: `${be.totals.safetyMargin}%`, sub: `損益分岐点 ${oku(be.totals.bep)}`, tone: be.totals.safetyMargin >= 15 ? "ok" : "warn", page: "breakeven" },
        { key: "loss", label: "赤字店／要注意店", value: `${be.crit}／${be.warn}`, sub: `全${be.totals.stores}店中`, tone: be.crit > 0 ? "crit" : "ok", page: "breakeven" },
        { key: "budget", label: "売上予算達成率", value: bud ? `${bud.totals.salesAchv}%` : "–", sub: bud ? `未達${bud.missSales}店` : "", tone: bud && bud.totals.salesAchv >= 100 ? "ok" : "warn", page: "budgetfw" },
        { key: "daily", label: "最強／最弱曜日", value: `${daily.totals.bestDow}／${daily.totals.worstDow}`, sub: `急落日 延べ${daily.totals.low}`, tone: "fg", page: "dailytrend" },
      ],
    },
  ];

  // 重点店：赤字(breakeven crit) ＋ 失速(trend worst) ＋ 利益改善余地(driver top) を統合
  const alertMap: Record<string, ExecAlert> = {};
  for (const s of be.stores.filter((x) => x.status === "crit").slice(0, 8)) alertMap[s.cd] = { cd: s.cd, name: s.name, reason: "赤字", detail: `店舗利益率 ${s.safetyMargin <= -900 ? "赤字" : s.opProfit < 0 ? "マイナス" : s.safetyMargin + "%"}`, page: "breakeven" };
  for (const s of trend.worst.filter((x) => x.opDelta < -8).slice(0, 8)) if (!alertMap[s.cd]) alertMap[s.cd] = { cd: s.cd, name: s.name, reason: "失速", detail: `利益率 ${s.opEarly}%→${s.opLate}%（${s.opDelta}pt）`, page: "pltrend" };
  for (const s of driver.stores.slice(0, 6)) if (!alertMap[s.cd]) alertMap[s.cd] = { cd: s.cd, name: s.name, reason: "改善余地", detail: `${s.top.lab}で ${man(s.top.impact)}`, page: "profitdriver" };
  const alerts = Object.values(alertMap).slice(0, 12);

  _cache = {
    period: pl.period,
    groups, alerts,
    driverTotals: driver.driverTotals.map((d) => ({ lab: d.lab, total: d.total })),
    grandUpside: driver.grandUpside,
  };
  return _cache;
}

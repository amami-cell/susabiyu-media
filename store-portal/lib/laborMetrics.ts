// FW レイバーコントロール（lib/laborData.json）をアプリ用に整形。
// 人件費・労働時間(人時)の実データから、人時売上高・人時生産性・人件費率・労働分配率を算出。
// イニシエート店・通期（税抜ベース）。
import RAW from "./laborData.json";

export type LaborStore = {
  cd: string; name: string; ini: boolean;
  sales: number; jinkenhi: number; genka: number; kyaku: number; hours: number; gross: number;
  laborRate: number; costRate: number; flRate: number;
  jiUriage: number; jiSeisan: number; roudouBunpai: number;
  months: { m: number; sales: number; jinkenhi: number; genka: number; kyaku: number; hours: number }[];
};
export type LaborTotals = {
  stores: number; sales: number; jinkenhi: number; gross: number; hours: number; kyaku: number;
  jiUriage: number; jiSeisan: number; laborRate: number; roudouBunpai: number;
};
export type LaborResult = {
  period: string; year: string; collectedAt: string;
  stores: LaborStore[]; totals: LaborTotals;
  medJiUriage: number; medLaborRate: number; medBunpai: number;
  maxJiUriage: number;
};

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: LaborResult | null = null;

export function buildLaborMetrics(): LaborResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const stores: LaborStore[] = (raw.stores || []).map((s: any) => ({
    cd: s.cd, name: s.name, ini: !!s.ini,
    sales: s.sales || 0, jinkenhi: s.jinkenhi || 0, genka: s.genka || 0, kyaku: s.kyaku || 0, hours: s.hours || 0, gross: s.gross || 0,
    laborRate: s.laborRate || 0, costRate: s.costRate || 0, flRate: s.flRate || 0,
    jiUriage: s.jiUriage || 0, jiSeisan: s.jiSeisan || 0, roudouBunpai: s.roudouBunpai || 0,
    months: s.months || [],
  })).filter((s: LaborStore) => s.sales > 0 && s.hours > 0)
    .sort((a: LaborStore, b: LaborStore) => b.jiUriage - a.jiUriage);

  const sum = (f: (s: LaborStore) => number) => stores.reduce((acc, s) => acc + f(s), 0);
  const tSales = sum((s) => s.sales), tLabor = sum((s) => s.jinkenhi), tGross = sum((s) => s.gross), tHours = sum((s) => s.hours), tKyaku = sum((s) => s.kyaku);
  const totals: LaborTotals = {
    stores: stores.length, sales: tSales, jinkenhi: tLabor, gross: tGross, hours: tHours, kyaku: tKyaku,
    jiUriage: tHours > 0 ? Math.round(tSales / tHours) : 0,
    jiSeisan: tHours > 0 ? Math.round(tGross / tHours) : 0,
    laborRate: tSales > 0 ? Math.round((tLabor / tSales) * 1000) / 10 : 0,
    roudouBunpai: tGross > 0 ? Math.round((tLabor / tGross) * 1000) / 10 : 0,
  };
  _cache = {
    period: raw.period || "", year: String(raw.year || ""), collectedAt: raw.collectedAt || "",
    stores, totals,
    medJiUriage: median(stores.map((s) => s.jiUriage)),
    medLaborRate: median(stores.map((s) => s.laborRate)),
    medBunpai: median(stores.map((s) => s.roudouBunpai)),
    maxJiUriage: Math.max(1, ...stores.map((s) => s.jiUriage)),
  };
  return _cache;
}

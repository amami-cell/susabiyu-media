// 曜日別 底上げ機会（全社）。各店の曜日別客数を店平均と比較し、弱い曜日を店平均並みに
// 引き上げた場合の客数・売上の底上げ余地を金額化。平日クーポン・予約導線の優先先を提示。
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORE_BY_CD } from "./fwStores";

const DOW = ["月", "火", "水", "木", "金", "土", "日"];

export type WuDay = { d: string; kyaku: number; ratio: number; weak: boolean; upKyaku: number };
export type WuRow = {
  cd: string; name: string; ini: boolean;
  kyakutanka: number; days: WuDay[];
  worst: string; worstRatio: number;
  upKyaku: number;      // 弱曜日を店平均まで上げた場合の追加客数（期間）
  upSales: number;      // 追加売上（税込）
};

export type WeekdayUpliftResult = {
  rows: WuRow[];
  totals: { upKyaku: number; upSales: number; stores: number };
};

let _cache: WeekdayUpliftResult | null = null;

export function buildWeekdayUplift(iniOnly = true): WeekdayUpliftResult {
  if (_cache) return _cache;
  const rows: WuRow[] = [];
  for (const cd in FW_SNAPSHOTS) {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    if (iniOnly && !fw?.ini) continue;
    if (!s.dow || (s.salesPretax ?? 0) <= 0) continue;
    const vals = DOW.map((d) => s.dow?.[d] ?? 0);
    const tot = vals.reduce((a, b) => a + b, 0);
    if (tot <= 0) continue;
    const avg = tot / 7;
    if (avg <= 0) continue;
    const days: WuDay[] = DOW.map((d, i) => {
      const k = vals[i];
      const ratio = k / avg;
      const weak = ratio < 0.85;
      return { d, kyaku: k, ratio, weak, upKyaku: weak ? avg - k : 0 };
    });
    const upKyaku = days.reduce((a, x) => a + x.upKyaku, 0);
    if (upKyaku <= 0) continue;
    const worstDay = days.reduce((m, x) => (x.ratio < m.ratio ? x : m));
    const kyakutanka = s.kyakutanka || 0;
    rows.push({ cd, name: (fw?.name ?? cd).replace(/[\s　]/g, " "), ini: !!fw?.ini, kyakutanka, days, worst: worstDay.d, worstRatio: worstDay.ratio, upKyaku, upSales: upKyaku * kyakutanka });
  }
  rows.sort((a, b) => b.upSales - a.upSales);
  const totals = rows.reduce((t, r) => { t.upKyaku += r.upKyaku; t.upSales += r.upSales; return t; }, { upKyaku: 0, upSales: 0, stores: rows.length });
  _cache = { rows, totals };
  return _cache;
}

export const WU_DOW = DOW;

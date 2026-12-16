// 着地予測（月末着地見込み）。FW fn27 日別実測を集計。
// データ構造: { month:"2026-12", prevMonth:"2025-12", collectedAt, stores:{ cd:{ name, cur:DayRow[], prev:DayRow[] } } }
// DayRow: { d(日), net(税抜), gross(税込), kyaku(客数) }
// 手法: 前年同期間進捗率法を主軸、日割り法を補助。
import RAW from "./forecastData.json";

export type DayRow = { d: number; net: number; gross: number; kyaku: number };
type FStore = { name: string; cur: DayRow[]; prev: DayRow[] };
const DATA = RAW as unknown as { month: string; prevMonth: string; collectedAt: string; stores: Record<string, FStore> };

export const FC_MONTH = DATA.month;            // "2026-12"
export const FC_PREV_MONTH = DATA.prevMonth;   // "2025-12"
export const FC_COLLECTED = DATA.collectedAt;
const [FY, FM] = DATA.month.split("-").map(Number);
export const FC_MONTH_DAYS = new Date(FY, FM, 0).getDate(); // 当月日数
export const FC_YEAR = FY, FC_MON = FM;

const sum = (rows: DayRow[], key: keyof DayRow, upto = Infinity) =>
  rows.reduce((s, r) => (r.d <= upto ? s + (r[key] as number) : s), 0);

export type Forecast = {
  cd: string; name: string;
  lastDay: number;            // 当月データのある最終日（経過日）
  openDays: number;           // 当月 売上のあった日数
  // 当月実績（経過分）
  curNet: number; curGross: number; curKyaku: number;
  // 前年
  prevSameNet: number;        // 前年 同日(1..lastDay)累計(税抜)
  prevFullNet: number; prevFullGross: number; prevFullKyaku: number;
  // 進捗率・着地
  progressRate: number | null;   // 前年同期間/前年同月（税抜ベース）
  fcNet: number | null; fcGross: number | null; fcKyaku: number | null; // 進捗率法 着地
  dayPaceNet: number | null;     // 日割り法 着地（参考）
  yoyPct: number | null;         // 着地(税抜)/前年同月
  hasPrev: boolean;              // 前年データ有無
};

export function forecastStore(cd: string): Forecast | null {
  const s = DATA.stores[cd]; if (!s) return null;
  const lastDay = s.cur.reduce((m, r) => (r.net > 0 ? Math.max(m, r.d) : m), 0);
  const openDays = s.cur.filter((r) => r.net > 0).length;
  const curNet = sum(s.cur, "net", lastDay), curGross = sum(s.cur, "gross", lastDay), curKyaku = sum(s.cur, "kyaku", lastDay);
  const prevSameNet = sum(s.prev, "net", lastDay);
  const prevSameGross = sum(s.prev, "gross", lastDay), prevSameKyaku = sum(s.prev, "kyaku", lastDay);
  const prevFullNet = sum(s.prev, "net"), prevFullGross = sum(s.prev, "gross"), prevFullKyaku = sum(s.prev, "kyaku");
  const hasPrev = prevFullNet > 0;

  const progressRate = hasPrev && prevSameNet > 0 ? prevSameNet / prevFullNet : null;
  const rateGross = prevSameGross > 0 ? prevSameGross / prevFullGross : progressRate;
  const rateKyaku = prevSameKyaku > 0 ? prevSameKyaku / prevFullKyaku : progressRate;
  const fcNet = progressRate ? curNet / progressRate : null;
  const fcGross = rateGross ? curGross / rateGross : null;
  const fcKyaku = rateKyaku ? curKyaku / rateKyaku : null;
  const dayPaceNet = lastDay > 0 ? (curNet / lastDay) * FC_MONTH_DAYS : null;
  const yoyPct = hasPrev && fcNet ? (fcNet / prevFullNet) * 100 : null;

  return { cd, name: s.name, lastDay, openDays, curNet, curGross, curKyaku, prevSameNet, prevFullNet, prevFullGross, prevFullKyaku, progressRate, fcNet, fcGross, fcKyaku, dayPaceNet, yoyPct, hasPrev };
}

// 当月データの最終日（全社で最も進んでいる日）＝「〜N日時点」表示用
export const FC_AS_OF_DAY = (() => {
  let mx = 0;
  for (const s of Object.values(DATA.stores)) for (const r of s.cur) if (r.net > 0) mx = Math.max(mx, r.d);
  return mx;
})();

export const FC_STORES: Forecast[] = Object.keys(DATA.stores)
  .map((cd) => forecastStore(cd)!)
  .filter(Boolean)
  .sort((a, b) => (b.fcNet ?? 0) - (a.fcNet ?? 0));

// 全社合計の着地
export type GroupFc = {
  curNet: number; prevFullNet: number; prevSameNet: number;
  fcNet: number; dayPaceNet: number; yoyPct: number | null; asOf: number;
};
export const groupForecast = (): GroupFc => {
  let curNet = 0, prevFullNet = 0, prevSameNet = 0, fcNet = 0, dayPaceNet = 0;
  for (const f of FC_STORES) {
    curNet += f.curNet; prevFullNet += f.prevFullNet; prevSameNet += f.prevSameNet;
    fcNet += f.fcNet ?? f.curNet; dayPaceNet += f.dayPaceNet ?? f.curNet;
  }
  const yoyPct = prevFullNet > 0 ? (fcNet / prevFullNet) * 100 : null;
  return { curNet, prevFullNet, prevSameNet, fcNet, dayPaceNet, yoyPct, asOf: FC_AS_OF_DAY };
};

// 日別 累積（チャート用）。当月は lastDay まで、前年は全日。
export function cumulative(cd: string): { day: number; cur: number | null; prev: number }[] {
  const s = DATA.stores[cd]; if (!s) return [];
  const lastDay = s.cur.reduce((m, r) => (r.net > 0 ? Math.max(m, r.d) : m), 0);
  const curBy: Record<number, number> = {}, prevBy: Record<number, number> = {};
  for (const r of s.cur) curBy[r.d] = r.net;
  for (const r of s.prev) prevBy[r.d] = r.net;
  const out = []; let ca = 0, pa = 0;
  for (let d = 1; d <= FC_MONTH_DAYS; d++) {
    pa += prevBy[d] || 0;
    if (d <= lastDay) { ca += curBy[d] || 0; out.push({ day: d, cur: ca, prev: pa }); }
    else out.push({ day: d, cur: null, prev: pa });
  }
  return out;
}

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

// 曜日（0=日..6=土）。当月/前年の同月の日付から算出。
const dowCur = (d: number) => new Date(FY, FM - 1, d).getDay();
const dowPrev = (d: number) => new Date(FY - 1, FM - 1, d).getDay();
export const DOW_LABELS = ["日", "月", "火", "水", "木", "金", "土"];
// 表示順（月→日）
export const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];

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
  fcNet: number | null; fcGross: number | null; fcKyaku: number | null; // 進捗率法 着地（日付ベース）
  fcNetWd: number | null;        // 曜日補正法 着地（税抜）＝残日を曜日構成で加重
  dayPaceNet: number | null;     // 日割り法 着地（参考）
  yoyPct: number | null;         // 着地(税抜)/前年同月（主軸＝曜日補正があればそれ）
  yoyPctDate: number | null;     // 日付ベース着地/前年同月
  hasPrev: boolean;              // 前年データ有無
};

// 前年の曜日別 平均日販（税抜）。残日の加重に用いる。
function prevDowAvg(prev: DayRow[]): Record<number, number> {
  const sumByDow: Record<number, number> = {}, cntByDow: Record<number, number> = {};
  for (const r of prev) { const w = dowPrev(r.d); sumByDow[w] = (sumByDow[w] || 0) + r.net; cntByDow[w] = (cntByDow[w] || 0) + 1; }
  const avg: Record<number, number> = {};
  for (let w = 0; w < 7; w++) avg[w] = cntByDow[w] ? sumByDow[w] / cntByDow[w] : 0;
  return avg;
}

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

  // 曜日補正法：日付ベースの進捗率を土台に、残り日数の「曜日構成ズレ」のみ補正。
  //   fcWd = 当月累計 + 前年残日実績 × (当月累計/前年同期間) × 曜日補正係数
  //   曜日補正係数 = Σ当月残日の前年曜日別日販 / Σ前年残日(同日付)の前年曜日別日販
  //   ※ 曜日が一致すれば係数=1 で日付ベースと一致（年末の山＝月内トレンドは保持）。
  let fcNetWd: number | null = null;
  if (hasPrev && prevSameNet > 0 && lastDay > 0) {
    const avg = prevDowAvg(s.prev);
    let curRemW = 0, priRemW = 0;
    for (let d = lastDay + 1; d <= FC_MONTH_DAYS; d++) { curRemW += avg[dowCur(d)] || 0; priRemW += avg[dowPrev(d)] || 0; }
    const adj = priRemW > 0 ? curRemW / priRemW : 1;
    const level = curNet / prevSameNet;
    fcNetWd = curNet + (prevFullNet - prevSameNet) * level * adj;
  }
  // 主軸の前年比は曜日補正を優先、無ければ日付ベース
  const yoyPctDate = hasPrev && fcNet ? (fcNet / prevFullNet) * 100 : null;
  const yoyPct = hasPrev && (fcNetWd ?? fcNet) ? ((fcNetWd ?? fcNet)! / prevFullNet) * 100 : null;

  return { cd, name: s.name, lastDay, openDays, curNet, curGross, curKyaku, prevSameNet, prevFullNet, prevFullGross, prevFullKyaku, progressRate, fcNet, fcGross, fcKyaku, fcNetWd, dayPaceNet, yoyPct, yoyPctDate, hasPrev };
}

// 当月データの最終日（全社で最も進んでいる日）＝「〜N日時点」表示用
export const FC_AS_OF_DAY = (() => {
  let mx = 0;
  for (const s of Object.values(DATA.stores)) for (const r of s.cur) if (r.net > 0) mx = Math.max(mx, r.d);
  return mx;
})();

// 着地（主軸）＝曜日補正があればそれ、無ければ日付ベース、無ければ日割り
export const fcMain = (f: Forecast): number | null => f.fcNetWd ?? f.fcNet ?? f.dayPaceNet;

export const FC_STORES: Forecast[] = Object.keys(DATA.stores)
  .map((cd) => forecastStore(cd)!)
  .filter(Boolean)
  .sort((a, b) => (fcMain(b) ?? 0) - (fcMain(a) ?? 0));

// 全社合計の着地
export type GroupFc = {
  curNet: number; prevFullNet: number; prevSameNet: number;
  fcNet: number; fcNetWd: number; dayPaceNet: number; yoyPct: number | null; yoyPctDate: number | null; asOf: number;
};
export const groupForecast = (): GroupFc => {
  let curNet = 0, prevFullNet = 0, prevSameNet = 0, fcNet = 0, fcNetWd = 0, dayPaceNet = 0;
  for (const f of FC_STORES) {
    curNet += f.curNet; prevFullNet += f.prevFullNet; prevSameNet += f.prevSameNet;
    // 前年ゼロの新店は fcNet/fcNetWd が null。各店着地 fcMain と同じく日割り着地へフォールバックし、
    // 全社着地が「各店着地の合計」と一致するようにする（curNet=月途中実績への誤フォールバックを是正）。
    fcNet += f.fcNet ?? f.dayPaceNet ?? f.curNet; fcNetWd += f.fcNetWd ?? f.fcNet ?? f.dayPaceNet ?? f.curNet; dayPaceNet += f.dayPaceNet ?? f.curNet;
  }
  const yoyPct = prevFullNet > 0 ? (fcNetWd / prevFullNet) * 100 : null;
  const yoyPctDate = prevFullNet > 0 ? (fcNet / prevFullNet) * 100 : null;
  return { curNet, prevFullNet, prevSameNet, fcNet, fcNetWd, dayPaceNet, yoyPct, yoyPctDate, asOf: FC_AS_OF_DAY };
};

// 曜日別の着地内訳。各曜日の当月実績と、同曜日の前年進捗から着地を推定。
export type DowFc = { w: number; label: string; curNet: number; days: number; prevFull: number; fcNet: number | null; yoyPct: number | null };
export function weekdayBreakdown(cd: string): DowFc[] {
  const s = DATA.stores[cd]; if (!s) return [];
  const lastDay = s.cur.reduce((m, r) => (r.net > 0 ? Math.max(m, r.d) : m), 0);
  const curBy: Record<number, { net: number; days: number }> = {};
  const prevSame: Record<number, number> = {}, prevFull: Record<number, number> = {};
  for (const r of s.cur) if (r.d <= lastDay) { const w = dowCur(r.d); (curBy[w] ||= { net: 0, days: 0 }); curBy[w].net += r.net; if (r.net > 0) curBy[w].days++; }
  for (const r of s.prev) { const w = dowPrev(r.d); prevFull[w] = (prevFull[w] || 0) + r.net; if (r.d <= lastDay) prevSame[w] = (prevSame[w] || 0) + r.net; }
  return DOW_ORDER.map((w) => {
    const cur = curBy[w]?.net || 0, days = curBy[w]?.days || 0;
    const ps = prevSame[w] || 0, pf = prevFull[w] || 0;
    const fcNet = ps > 0 ? cur * (pf / ps) : null;
    const yoyPct = pf > 0 && fcNet != null ? (fcNet / pf) * 100 : null;
    return { w, label: DOW_LABELS[w], curNet: cur, days, prevFull: pf, fcNet, yoyPct };
  });
}

// 着地アラート：前年割れ見込みの店舗を重大度つきで抽出。
export type FcAlert = { cd: string; name: string; fcNet: number; prevFull: number; yoyPct: number; gap: number; needRemain: number; sev: "crit" | "warn" };
export function forecastAlerts(): FcAlert[] {
  const out: FcAlert[] = [];
  for (const f of FC_STORES) {
    if (!f.hasPrev || f.yoyPct == null) continue;
    const fc = fcMain(f); if (fc == null) continue;
    if (f.yoyPct >= 97) continue; // 前年比97%以上は許容
    const gap = fc - f.prevFullNet;            // 着地と前年の差（マイナス＝割れ）
    const needRemain = f.prevFullNet - f.curNet; // 前年に並ぶのに残り期間で必要な売上
    out.push({ cd: f.cd, name: f.name, fcNet: fc, prevFull: f.prevFullNet, yoyPct: f.yoyPct, gap, needRemain, sev: f.yoyPct < 90 ? "crit" : "warn" });
  }
  return out.sort((a, b) => a.yoyPct - b.yoyPct);
}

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

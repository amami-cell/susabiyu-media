// 稼働ヒートマップ用の曜日プロファイル／時間帯バンドを、曜日×時刻データ(dowtime)から
// 当年(2026)・前年(2025)で導出し、前年比を付ける。両年とも1〜11月で窓を揃える。
// 1日平均＝期間内のその曜日合計 ÷ 期間内のその曜日日数（暦から算出）で、期間長差を吸収。
import RAW from "./dowtimeData.json";
import PREV from "./dowtimePrev2025.json";
import { FW_STORE_BY_CD } from "@/lib/fwStores";

type HourRow = { h: number; kyaku: number; kumi: number; net: number; gross: number };
const CUR = RAW as unknown as Record<string, { name: string; years: Record<string, Record<string, HourRow[]>> }>;
const PREV_D = (PREV as unknown as { period: string; stores: Record<string, { name: string; byWk: Record<string, HourRow[]> }> }).stores;

// 表示順＝月→日。weekCd: 1=日..7=土。
export const WD = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Wd = (typeof WD)[number];
export const WJ: Record<string, string> = { mon: "月", tue: "火", wed: "水", thu: "木", fri: "金", sat: "土", sun: "日" };
const WCD: Record<Wd, string> = { mon: "2", tue: "3", wed: "4", thu: "5", fri: "6", sat: "7", sun: "1" };
// JS getDay(): 0=日..6=土 → weekCd
const JS_TO_WD: Record<number, Wd> = { 0: "sun", 1: "mon", 2: "tue", 3: "wed", 4: "thu", 5: "fri", 6: "sat" };

// 期間内の曜日別日数
function dayCounts(y: number): Record<Wd, number> {
  const c: Record<Wd, number> = { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 };
  const d = new Date(Date.UTC(y, 0, 1)), end = new Date(Date.UTC(y, 10, 30)); // 1/1〜11/30
  for (; d <= end; d.setUTCDate(d.getUTCDate() + 1)) c[JS_TO_WD[d.getUTCDay()]]++;
  return c;
}
const DC_CUR = dayCounts(2026), DC_PREV = dayCounts(2025);

type Rows = (wk: string) => HourRow[];
const curRows = (cd: string): Rows => (wk) => CUR[cd]?.years?.["2026"]?.[wk] ?? [];
const prevRows = (cd: string): Rows => (wk) => PREV_D[cd]?.byWk?.[wk] ?? [];

export type DowCell = { sales: number; kyaku: number; tanka: number }; // 1日平均 sales/kyaku ＋ 客単価(税込)
function byDowFrom(rows: Rows, dc: Record<Wd, number>): Record<string, DowCell> {
  const out: Record<string, DowCell> = {};
  for (const w of WD) {
    let net = 0, kyaku = 0, gross = 0;
    for (const r of rows(WCD[w])) { net += r.net; kyaku += r.kyaku; gross += r.gross; }
    const days = dc[w] || 1;
    out[w] = { sales: net / days, kyaku: kyaku / days, tanka: kyaku > 0 ? gross / kyaku : 0 };
  }
  return out;
}

export type DowMetric = "sales" | "kyaku" | "tanka";
export const DOW_METRICS: { key: DowMetric; label: string; cell: (v: number) => string; fmt: (v: number) => string }[] = [
  { key: "sales", label: "1日平均売上", cell: (v) => Math.round(v / 1e4) + "万", fmt: (v) => "¥" + Math.round(v).toLocaleString() },
  { key: "kyaku", label: "1日平均客数", cell: (v) => Math.round(v).toString(), fmt: (v) => Math.round(v).toLocaleString() + "人" },
  { key: "tanka", label: "客単価", cell: (v) => Math.round(v).toLocaleString(), fmt: (v) => "¥" + Math.round(v).toLocaleString() },
];

export type DowStore = { cd: string; nm: string; ini: boolean; byDow: Record<string, DowCell>; byDowPrev: Record<string, DowCell> | null; best: string; worst: string; avgSales: number };
const CDS = Object.keys(CUR).filter((cd) => { const y = CUR[cd]?.years?.["2026"]; return y && Object.values(y).some((rows) => rows.some((r) => r.net > 0)); });

export const DOW_STORES: DowStore[] = CDS.map((cd) => {
  const byDow = byDowFrom(curRows(cd), DC_CUR);
  const hasPrev = !!PREV_D[cd] && Object.values(PREV_D[cd].byWk).some((rows) => rows.some((r) => r.net > 0));
  const byDowPrev = hasPrev ? byDowFrom(prevRows(cd), DC_PREV) : null;
  const sByW = WD.map((w) => ({ w, s: byDow[w].sales }));
  const sorted = [...sByW].sort((a, b) => a.s - b.s);
  const avg = sByW.reduce((t, x) => t + x.s, 0) / 7;
  return { cd, nm: CUR[cd].name, ini: FW_STORE_BY_CD[cd]?.ini ?? true, byDow, byDowPrev, best: sorted[6].w, worst: sorted[0].w, avgSales: avg };
}).sort((a, b) => b.avgSales - a.avgSales);

export const DOW_PERIOD = "2026年1〜11月";
export const DOW_PREV_PERIOD = "2025年1〜11月";
export const hasDowPrev = (cd: string): boolean => (DOW_STORES.find((s) => s.cd === cd)?.byDowPrev ?? null) !== null;
export const dowYoy = (cur: number, prev: number | null | undefined): number | null => (prev != null && prev > 0 && cur != null ? (cur / prev) * 100 : null);

// 全社 曜日プロファイル。棒＝全店の1日平均売上。前年比＝前年実績のある店だけで当年/前年を合算し比較
// （新店が当年だけに乗って前年比が過大になるのを防ぐ）。
export function groupDowSummary() {
  const curAll: Record<string, number> = {}, curM: Record<string, number> = {}, prevM: Record<string, number> = {};
  for (const w of WD) { curAll[w] = 0; curM[w] = 0; prevM[w] = 0; }
  for (const s of DOW_STORES) for (const w of WD) {
    curAll[w] += s.byDow[w].sales;
    if (s.byDowPrev) { curM[w] += s.byDow[w].sales; prevM[w] += s.byDowPrev[w].sales; }
  }
  const bars = WD.map((w) => ({ w, jp: WJ[w], sales: curAll[w], prevSales: prevM[w], yoy: dowYoy(curM[w], prevM[w]) }));
  const sorted = [...bars].sort((a, b) => a.sales - b.sales);
  const avg = bars.reduce((s, b) => s + b.sales, 0) / bars.length;
  return { bars, weakest: sorted[0], strongest: sorted[sorted.length - 1], avg };
}

// ===== 時間帯バンド（客数ベース） =====
// 帯定義は timeband.ts と統一（昼11-13 / アイドル14-16 / ディナー17-22 / 深夜23-翌10）。
export const BAND_KEYS = ["lunch", "idle", "dinner", "late"] as const;
export type BandKey = (typeof BAND_KEYS)[number];
export const BAND_LAB: Record<BandKey, string> = { lunch: "ランチ(11-13)", idle: "アイドル(14-16)", dinner: "ディナー(17-22)", late: "深夜(23-10)" };
const bandOf = (h: number): BandKey => { const hh = ((h % 24) + 24) % 24; return hh >= 11 && hh <= 13 ? "lunch" : hh >= 14 && hh <= 16 ? "idle" : hh >= 17 && hh <= 22 ? "dinner" : "late"; };
function bandCount(rows: Rows): Record<BandKey, number> {
  const c: Record<BandKey, number> = { lunch: 0, idle: 0, dinner: 0, late: 0 };
  for (const w of WD) for (const r of rows(WCD[w])) c[bandOf(r.h)] += r.kyaku;
  return c;
}
export type BandStore = { cd: string; nm: string; ini: boolean; total: number; share: Record<BandKey, number>; count: Record<BandKey, number>; sharePrev: Record<BandKey, number> | null };
const bandTot = (c: Record<BandKey, number>) => c.lunch + c.idle + c.dinner + c.late;
export const BAND_STORES: BandStore[] = DOW_STORES.map((s) => {
  const cnt = bandCount(curRows(s.cd)); const tot = bandTot(cnt);
  const share = (c: Record<BandKey, number>, t: number) => ({ lunch: t ? (c.lunch / t) * 100 : 0, idle: t ? (c.idle / t) * 100 : 0, dinner: t ? (c.dinner / t) * 100 : 0, late: t ? (c.late / t) * 100 : 0 });
  let sharePrev: Record<BandKey, number> | null = null;
  if (s.byDowPrev) { const pc = bandCount(prevRows(s.cd)); const pt = bandTot(pc); if (pt > 0) sharePrev = share(pc, pt); }
  return { cd: s.cd, nm: s.nm, ini: s.ini, total: tot, share: share(cnt, tot), count: cnt, sharePrev };
});
export const BAND_PERIOD = "2026年1〜11月・客数ベース";

// ===== 打ち所サジェスト =====
export type Suggestion = { cd: string; nm: string; ini: boolean; worstJp: string; ratio: number; bestJp: string; worstSales: number; thinBand: BandKey | null; thinShare: number };
export function buildSuggestions(): Suggestion[] {
  const bandByCd = Object.fromEntries(BAND_STORES.map((b) => [b.cd, b]));
  return DOW_STORES.map((st) => {
    const vals = WD.map((w) => st.byDow[w].sales);
    const avg = vals.reduce((a, b) => a + b, 0) / 7;
    let mi = 0; vals.forEach((v, i) => { if (v < vals[mi]) mi = i; });
    const b = bandByCd[st.cd];
    let thinBand: BandKey | null = null, thinShare = 0;
    if (b) { const cand = BAND_KEYS.filter((k) => b.share[k] > 3 && b.share[k] < 28).sort((x, y) => b.share[x] - b.share[y]); if (cand.length) { thinBand = cand[0]; thinShare = b.share[cand[0]]; } }
    return { cd: st.cd, nm: st.nm, ini: st.ini, worstJp: WJ[WD[mi]], ratio: avg > 0 ? vals[mi] / avg : 1, bestJp: WJ[st.best], worstSales: vals[mi], thinBand, thinShare };
  }).sort((a, b) => a.ratio - b.ratio);
}

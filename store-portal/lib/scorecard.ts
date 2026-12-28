// 全店スコアカード：FW_SNAPSHOTS の各指標を偏差値化して総合スコア化。
// 前年比は新店/再開（非連続店）だと巨大値になり標準化を壊すため、
//   ・標準化の母集団は「継続店（前年比≤160かつ非null）」に限定
//   ・非連続店の前年比偏差値は中立50扱い（★新店バッジ）
import { FW_SNAPSHOTS, type FwSnapshot } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD, FW_STORES } from "@/lib/fwStores";
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "@/lib/abcReal";

export const ACTIVE_MIN = 3e7;
export const YOY_DISC = 160; // 前年比がこれを超える＝非連続店（新店/再開）

export type ScMetricKey = "sales" | "yoyS" | "yoyK" | "cost" | "tanka";
export type ScMetric = {
  key: ScMetricKey; label: string; short: string; better: 1 | -1;
  cont: boolean; // 前年比系（継続店で標準化）
  raw: (s: FwSnapshot) => number | null;
  fmt: (v: number) => string;
};
export const SC_METRICS: ScMetric[] = [
  { key: "sales", label: "売上規模", short: "売上", better: 1, cont: false, raw: (s) => s.salesTaxIncl, fmt: (v) => "¥" + Math.round(v).toLocaleString() },
  { key: "yoyS", label: "前年比売上", short: "成長", better: 1, cont: true, raw: (s) => s.yoySales, fmt: (v) => v.toFixed(1) + "%" },
  { key: "yoyK", label: "前年比客数", short: "集客", better: 1, cont: true, raw: (s) => s.yoyKyaku, fmt: (v) => v.toFixed(1) + "%" },
  { key: "cost", label: "収益性（原価率）", short: "収益", better: -1, cont: false, raw: (s) => s.costRate, fmt: (v) => v.toFixed(1) + "%" },
  { key: "tanka", label: "単価力（客単価）", short: "単価", better: 1, cont: false, raw: (s) => s.kyakutanka, fmt: (v) => "¥" + Math.round(v).toLocaleString() },
];
export const SC_METRIC_BY: Record<ScMetricKey, ScMetric> = Object.fromEntries(SC_METRICS.map((m) => [m.key, m])) as Record<ScMetricKey, ScMetric>;

export type ScRow = {
  cd: string; name: string; ini: boolean; disc: boolean;
  raw: Record<ScMetricKey, number | null>;
  dev: Record<ScMetricKey, number>; // 偏差値（20〜80にクランプ）
};

const isDisc = (s: FwSnapshot) => s.yoySales == null || s.yoyKyaku == null || s.yoySales > YOY_DISC || s.yoyKyaku > YOY_DISC;
const clampDev = (d: number) => Math.max(20, Math.min(80, d));

function meanSd(vals: number[]) {
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length) || 1;
  return { m, sd };
}

export function computeScorecard(): ScRow[] {
  const cds = Object.keys(FW_SNAPSHOTS);
  const active = cds.filter((cd) => { const s = FW_SNAPSHOTS[cd]; return s.salesTaxIncl >= ACTIVE_MIN && s.costRate > 0 && s.kyakutanka > 0; });
  const cont = active.filter((cd) => !isDisc(FW_SNAPSHOTS[cd]));
  const stat = {} as Record<ScMetricKey, { m: number; sd: number }>;
  for (const met of SC_METRICS) {
    const pop = met.cont ? cont : active;
    const vals = pop.map((cd) => met.raw(FW_SNAPSHOTS[cd])).filter((v): v is number => v != null);
    stat[met.key] = meanSd(vals);
  }
  return active.map((cd) => {
    const s = FW_SNAPSHOTS[cd]; const disc = isDisc(s);
    const raw = {} as Record<ScMetricKey, number | null>;
    const dev = {} as Record<ScMetricKey, number>;
    for (const met of SC_METRICS) {
      const v = met.raw(s); raw[met.key] = v;
      if (met.cont && disc) dev[met.key] = 50;
      else if (v == null) dev[met.key] = 50;
      else dev[met.key] = clampDev(50 + 10 * met.better * (v - stat[met.key].m) / stat[met.key].sd);
    }
    const fw = FW_STORE_BY_CD[cd];
    return { cd, name: fw?.name ?? cd, ini: fw?.ini ?? false, disc, raw, dev };
  });
}

export function composite(row: ScRow, keys: ScMetricKey[]): number {
  if (!keys.length) return 50;
  return keys.reduce((a, k) => a + row.dev[k], 0) / keys.length;
}

// ===== 月次スコアの前月比（ABC実データ・イニシエート店） =====
// 月次で追える3指標（売上規模・収益性(原価率逆)・単価力）だけで各月の偏差値を算出し、
// 直近月 vs 前月の月次スコア差を返す。本体の5指標総合偏差値とは別物。
export type MoMEntry = { cur: number; prev: number; delta: number };
const normNm = (s: string) => s.replace(/[\s　]/g, "");
const ABC_NAME_TO_CD = Object.fromEntries(FW_STORES.map((s) => [normNm(s.name), s.cd]));

type MonthAgg = { sales: number; genritsu: number; tanka: number };
function abcMonth(name: string, mIdx: number): MonthAgg | null {
  const sy = ABC_REAL[name] as unknown as Record<string, { month: number; uriage: number; kyakusu: number; genkaritsu: number }[]>;
  if (!sy) return null;
  let u = 0, k = 0, costYen = 0;
  for (const cat of Object.keys(sy)) {
    const r = sy[cat]?.[mIdx];
    if (r && r.uriage > 0) { u += r.uriage; k += r.kyakusu; costYen += r.uriage * (r.genkaritsu / 100); }
  }
  if (u <= 0 || k <= 0) return null;
  return { sales: u, genritsu: (costYen / u) * 100, tanka: u / k };
}

function monthScores(mIdx: number): Map<string, number> {
  const rows = ABC_STORES.map((name) => ({ name, a: abcMonth(name, mIdx) })).filter((x): x is { name: string; a: MonthAgg } => x.a != null);
  const col = (f: (a: MonthAgg) => number) => meanSd(rows.map((r) => f(r.a)));
  const sS = col((a) => a.sales), sG = col((a) => a.genritsu), sT = col((a) => a.tanka);
  const dev = (x: number, st: { m: number; sd: number }, better: 1 | -1) => clampDev(50 + 10 * better * (x - st.m) / st.sd);
  const out = new Map<string, number>();
  for (const r of rows) {
    const comp = (dev(r.a.sales, sS, 1) + dev(r.a.genritsu, sG, -1) + dev(r.a.tanka, sT, 1)) / 3;
    out.set(r.name, comp);
  }
  return out;
}

// 月次スコアの系列（各月の月次偏差値、データ無しは null）。cd キー。
export function monthlyScoreSeries(): Record<string, (number | null)[]> {
  const N = ABC_MONTHS_WITH_DATA;
  const perMonth: Map<string, number>[] = [];
  for (let m = 0; m < N; m++) perMonth.push(monthScores(m));
  const out: Record<string, (number | null)[]> = {};
  for (const name of ABC_STORES) {
    const cd = ABC_NAME_TO_CD[normNm(name)];
    if (!cd) continue;
    out[cd] = perMonth.map((mm) => mm.get(name) ?? null);
  }
  return out;
}

export function monthlyScoreMoM(): Record<string, MoMEntry> {
  const last = ABC_MONTHS_WITH_DATA - 1; // 11月 index
  if (last < 1) return {};
  const cur = monthScores(last), prev = monthScores(last - 1);
  const out: Record<string, MoMEntry> = {};
  for (const name of ABC_STORES) {
    const c = cur.get(name), p = prev.get(name);
    if (c == null || p == null) continue;
    const cd = ABC_NAME_TO_CD[normNm(name)];
    if (!cd) continue;
    out[cd] = { cur: c, prev: p, delta: c - p };
  }
  return out;
}

// 強み・弱み（対象指標の中で偏差値が最大・最小）
export function strengthWeak(row: ScRow, keys: ScMetricKey[]): { best: ScMetricKey; worst: ScMetricKey } | null {
  const usable = keys.filter((k) => !(SC_METRIC_BY[k].cont && row.disc)); // 非連続店の前年比は除外
  if (usable.length < 2) return null;
  const sorted = [...usable].sort((a, b) => row.dev[b] - row.dev[a]);
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

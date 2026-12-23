// 季節需要カーブ（弱月検出）。ABC実績の月別売上/客数を店別に指数化し、構造的に弱い月を検出。
// 限定/フェアメニュー（promoDetect）の出現月と突き合わせ、弱月に限定投入が無い＝販促の空白を抽出。
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "./abcReal";
import { CM_CATS } from "./catmix";
import { FW_STORES } from "./fwStores";
import { FW_PROMO_DETECT } from "./promoDetect";

const norm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s]));
export const SC_MONTHS = Array.from({ length: ABC_MONTHS_WITH_DATA }, (_, i) => i + 1);

export type MonthPt = { month: number; uriage: number; kyaku: number; idx: number | null; weak: boolean; hasLimited: boolean; gap: boolean };
export type SeasonRow = {
  cd: string | null; name: string;
  months: MonthPt[];
  avgUriage: number;
  weakMonths: number[];      // 指数<90 の月
  gapMonths: number[];       // 弱月かつ限定投入なし
  peakMonth: number | null; troughMonth: number | null;
};

export type SeasonResult = {
  rows: SeasonRow[];
  company: MonthPt[];        // 全社の季節カーブ
  totalGapStores: number;
};

let _cache: SeasonResult | null = null;

export function buildSeasonCurve(): SeasonResult {
  if (_cache) return _cache;
  const rows: SeasonRow[] = [];
  const compU: Record<number, number> = {}, compK: Record<number, number> = {};
  for (const name of ABC_STORES) {
    const sy = ABC_REAL[name] as unknown as Record<string, { month: number; uriage: number; kyakusu: number }[]>;
    const fw = NAME_TO[norm(name)];
    const cd = fw?.cd ?? null;
    const limitedMonths = new Set<number>();
    if (cd && FW_PROMO_DETECT[cd]) for (const it of FW_PROMO_DETECT[cd].items) for (const m of it.months) limitedMonths.add(m);
    const uByM: Record<number, number> = {}, kByM: Record<number, number> = {};
    for (const c of CM_CATS) {
      for (const r of sy[c] ?? []) {
        if (r.month < 1 || r.month > ABC_MONTHS_WITH_DATA) continue;
        uByM[r.month] = (uByM[r.month] ?? 0) + (r.uriage || 0);
        kByM[r.month] = (kByM[r.month] ?? 0) + (r.kyakusu || 0);
        compU[r.month] = (compU[r.month] ?? 0) + (r.uriage || 0);
        compK[r.month] = (compK[r.month] ?? 0) + (r.kyakusu || 0);
      }
    }
    const active = SC_MONTHS.filter((m) => (uByM[m] ?? 0) > 0);
    if (active.length < 3) continue; // データ不足店は除外
    const avgU = active.reduce((s, m) => s + uByM[m], 0) / active.length;
    const months: MonthPt[] = SC_MONTHS.map((m) => {
      const uriage = uByM[m] ?? 0;
      const has = uriage > 0;
      const idx = has && avgU > 0 ? (uriage / avgU) * 100 : null;
      const weak = idx != null && idx < 90;
      const hasLimited = limitedMonths.has(m);
      return { month: m, uriage, kyaku: kByM[m] ?? 0, idx, weak, hasLimited, gap: weak && !hasLimited };
    });
    const weakMonths = months.filter((x) => x.weak).map((x) => x.month);
    const gapMonths = months.filter((x) => x.gap).map((x) => x.month);
    const withData = months.filter((x) => x.idx != null);
    const peakMonth = withData.length ? withData.reduce((a, b) => (b.idx! > a.idx! ? b : a)).month : null;
    const troughMonth = withData.length ? withData.reduce((a, b) => (b.idx! < a.idx! ? b : a)).month : null;
    rows.push({ cd, name: name.replace(/[\s　]/g, " "), months, avgUriage: avgU, weakMonths, gapMonths, peakMonth, troughMonth });
  }
  // 全社カーブ
  const compAvg = SC_MONTHS.filter((m) => (compU[m] ?? 0) > 0);
  const avgC = compAvg.length ? compAvg.reduce((s, m) => s + compU[m], 0) / compAvg.length : 0;
  const company: MonthPt[] = SC_MONTHS.map((m) => {
    const uriage = compU[m] ?? 0; const idx = avgC > 0 && uriage > 0 ? (uriage / avgC) * 100 : null;
    return { month: m, uriage, kyaku: compK[m] ?? 0, idx, weak: idx != null && idx < 95, hasLimited: false, gap: false };
  });
  rows.sort((a, b) => b.gapMonths.length - a.gapMonths.length || a.name.localeCompare(b.name));
  _cache = { rows, company, totalGapStores: rows.filter((r) => r.gapMonths.length > 0).length };
  return _cache;
}

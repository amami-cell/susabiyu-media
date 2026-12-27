// 部門別ABC（丼込みに再分類済み）から、店舗の前年同期比(2025 vs 2026, 1〜11月)を算出。
// 当年=lib/abcReal.ts（ABC_REAL）、前年=lib/abcReal2025.json（abcPrev経由）。両年とも同じ数え方。
// 粗利貢献額・原価率ベンチ・カテゴリミックス・飲放/放題などのページ前年比に使う共通ヘルパ。
// ※前年比は「両年ともに売上のある月」だけで比較（例: 期中開業店の前年少月数による過大な前年比を防ぐ）。
import { ABC_REAL } from "@/lib/abcReal";
import { prevRows, hasPrev as hasPrevStore } from "@/lib/abcPrev";

const CATS = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"] as const;
export type YoyCat = (typeof CATS)[number];
const MMAX = 11; // 当年データの到達月
const norm = (s: string) => s.replace(/[\s　]/g, "");

type Row = { month: number; uriage: number; genkaritsu: number; kyakusu: number };
type Year = Record<string, Row[]>;
const CUR_BY_NORM: Record<string, Year> = Object.fromEntries(
  Object.entries(ABC_REAL as unknown as Record<string, Year>).map(([k, v]) => [norm(k), v])
);

export type CatAgg = { sales: number; gp: number; kyakusu: number; rateU: number; rateG: number };
export type PeriodAgg = { sales: number; gp: number; byCat: Record<string, CatAgg>; rateU: number; rateG: number };

// その月の店舗合計売上（全カテゴリ・税抜）
function monthU(year: Year, m: number): number {
  let u = 0;
  for (const cat of CATS) { const r = (year[cat] || []).find((x) => x.month === m); if (r) u += r.uriage; }
  return u;
}
function activeMonths(year: Year | null): number[] {
  if (!year) return [];
  const out: number[] = [];
  for (let m = 1; m <= MMAX; m++) if (monthU(year, m) > 0) out.push(m);
  return out;
}

// 指定した月集合だけで集計
function aggMonths(year: Year, months: Set<number>): PeriodAgg {
  const byCat: Record<string, CatAgg> = {};
  let sales = 0, gp = 0, rateU = 0, rateG = 0;
  for (const cat of CATS) {
    const arr = year[cat] || [];
    let s = 0, g = 0, k = 0, ru = 0, rg = 0;
    for (const r of arr) {
      if (!months.has(r.month)) continue;
      s += r.uriage; k += r.kyakusu;
      if (r.uriage > 0 && r.genkaritsu > 0.1) { ru += r.uriage; rg += (r.uriage * r.genkaritsu) / 100; }
    }
    // 原価率0計上月（飲み放題/ドリンクを¥0原価で計上する既知アーチファクト）は、
    // 原価率0月を除いた blended 原価率を適用して粗利を推計（100%粗利での過大計上を是正）。
    // これにより粗利=売上×(1−原価率) と表示原価率が整合する。原価シグナルが全く無いカテゴリ(ru=0)のみ従来どおり。
    const cr = ru > 0 ? rg / ru : 0;
    g = s * (1 - cr);
    byCat[cat] = { sales: s, gp: g, kyakusu: k, rateU: ru, rateG: rg };
    sales += s; gp += g; rateU += ru; rateG += rg;
  }
  return { sales, gp, byCat, rateU, rateG };
}

function curYear(store: string): Year | null { return CUR_BY_NORM[norm(store)] ?? null; }
function prevYear(store: string): Year | null {
  if (!hasPrevStore(store)) return null;
  const year: Year = {};
  for (const cat of CATS) { const r = prevRows(store, cat); if (r) year[cat] = r as Row[]; }
  return Object.keys(year).length ? year : null;
}

export const hasPrev = (store: string): boolean => hasPrevStore(store);

export const pct = (cur: number | null | undefined, prev: number | null | undefined): number | null =>
  cur == null || prev == null || prev <= 0 ? null : (cur / prev) * 100;

const rateOf = (a: PeriodAgg, cat?: YoyCat): number | null => {
  const u = cat ? a.byCat[cat].rateU : a.rateU;
  const g = cat ? a.byCat[cat].rateG : a.rateG;
  return u > 0 ? (g / u) * 100 : null;
};

export type StoreYoy = {
  hasPrev: boolean;
  months: number;        // 比較に使った共通月数
  partial: boolean;      // 当年の稼働月より少ない月数でしか比較できない（期中開業等）
  salesYoY: number | null;
  gpYoY: number | null;
  rateDeltaPt: number | null;
  prevSales: number | null; prevGp: number | null; prevRate: number | null;
};

type Pair = { c: PeriodAgg; p: PeriodAgg; months: Set<number>; partial: boolean } | null;
function pair(store: string): Pair {
  const cy = curYear(store), py = prevYear(store);
  if (!cy || !py) return null;
  const curA = activeMonths(cy), prevA = new Set(activeMonths(py));
  const common = new Set(curA.filter((m) => prevA.has(m)));
  if (common.size === 0) return null;
  return { c: aggMonths(cy, common), p: aggMonths(py, common), months: common, partial: common.size < curA.length };
}

export function storeYoy(store: string): StoreYoy {
  const pr = pair(store);
  if (!pr) return { hasPrev: hasPrevStore(store), months: 0, partial: false, salesYoY: null, gpYoY: null, rateDeltaPt: null, prevSales: null, prevGp: null, prevRate: null };
  const cr = rateOf(pr.c), prate = rateOf(pr.p);
  return {
    hasPrev: true, months: pr.months.size, partial: pr.partial,
    salesYoY: pct(pr.c.sales, pr.p.sales),
    gpYoY: pct(pr.c.gp, pr.p.gp),
    rateDeltaPt: cr != null && prate != null ? cr - prate : null,
    prevSales: pr.p.sales, prevGp: pr.p.gp, prevRate: prate,
  };
}

export function catSalesYoy(store: string, cat: YoyCat): number | null {
  const pr = pair(store); return pr ? pct(pr.c.byCat[cat].sales, pr.p.byCat[cat].sales) : null;
}
export function catsSalesYoy(store: string, cats: YoyCat[]): number | null {
  const pr = pair(store); if (!pr) return null;
  const cs = cats.reduce((s, k) => s + pr.c.byCat[k].sales, 0);
  const ps = cats.reduce((s, k) => s + pr.p.byCat[k].sales, 0);
  return pct(cs, ps);
}
// 期中開業等で前年が揃わない店かどうか（UIで注記用）
export function yoyPartial(store: string): boolean { const pr = pair(store); return pr ? pr.partial : false; }

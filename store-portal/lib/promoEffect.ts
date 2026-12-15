// 施策効果測定：ABC月次（2026/1〜11月）で、対象店の「実施前→実施中」の変化を算出し、
// 全店の同期間変化を差し引いた“実質増分（DiD: 差分の差分）”で季節性・市況を補正する。
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA, ABC_PERIOD_LABELS } from "@/lib/abcReal";

const norm = (s: string) => s.replace(/[\s　]/g, "");
export const PE_ABC_STORES = ABC_STORES;
export const PE_MONTHS = ABC_MONTHS_WITH_DATA; // 11
export const PE_MLABELS = ABC_PERIOD_LABELS;

type Mon = { month: number; uriage: number; kyakusu: number; genkaritsu: number };

// 店の指定月（1始まり）の集計（全カテゴリ合算）。データ無しは null。
export function storeMonth(name: string, month: number): { sales: number; kyaku: number; cost: number } | null {
  const sy = ABC_REAL[name] as unknown as Record<string, Mon[]> | undefined;
  if (!sy) return null;
  let u = 0, k = 0, c = 0, any = false;
  for (const cat of Object.keys(sy)) {
    const r = sy[cat]?.find((x) => x.month === month);
    if (r && r.uriage > 0) { u += r.uriage; k += r.kyakusu; c += r.uriage * (r.genkaritsu / 100); any = true; }
  }
  return any ? { sales: u, kyaku: k, cost: c } : null;
}

export type Agg = { sales: number; kyaku: number; tanka: number | null; cost: number; genritsu: number | null; nMonths: number };
// 店群×月群の「1ヶ月平均」集計（店横断合算→月平均）
export function aggregate(stores: string[], months: number[]): Agg {
  let totSales = 0, totKyaku = 0, totCost = 0, cnt = 0;
  const monthTotals: { s: number }[] = [];
  for (const m of months) {
    let ms = 0, present = false;
    for (const st of stores) { const v = storeMonth(st, m); if (v) { ms += v.sales; totSales += v.sales; totKyaku += v.kyaku; totCost += v.cost; present = true; } }
    if (present) { monthTotals.push({ s: ms }); cnt++; }
  }
  const avgSales = cnt ? monthTotals.reduce((a, b) => a + b.s, 0) / cnt : 0;
  return {
    sales: avgSales,
    kyaku: cnt ? totKyaku / cnt : 0,
    tanka: totKyaku > 0 ? totSales / totKyaku : null,
    cost: totCost,
    genritsu: totSales > 0 ? (totCost / totSales) * 100 : null,
    nMonths: cnt,
  };
}

export type EffectMetric = { key: "sales" | "kyaku" | "tanka"; label: string; before: number | null; during: number | null; liftPct: number | null; ctrlPct: number | null; didPct: number | null };
export type Effect = {
  stores: string[]; resolvedStores: string[]; duringMonths: number[]; beforeMonths: number[];
  ok: boolean; reason?: string;
  metrics: EffectMetric[];
  incrementalSales: number | null; // 実質増分売上（月平均・DiDベース）
  verdict: "positive" | "flat" | "negative" | "insufficient";
};

// 対象店名を解決（「全店」→ ABC全店、店名→部分一致）
export function resolveStores(spec: string): string[] {
  const s = norm(spec);
  if (!s || /全店|全社/.test(s)) return [...PE_ABC_STORES];
  return PE_ABC_STORES.filter((n) => norm(n).includes(s) || s.includes(norm(n)));
}

export function measureEffect(targetStores: string[], duringMonths: number[], beforeMonths: number[]): Effect {
  const resolved = targetStores.filter((s) => ABC_REAL[s]);
  const dM = duringMonths.filter((m) => m >= 1 && m <= PE_MONTHS);
  const bM = beforeMonths.filter((m) => m >= 1 && m <= PE_MONTHS);
  const base: Effect = { stores: targetStores, resolvedStores: resolved, duringMonths: dM, beforeMonths: bM, ok: false, metrics: [], incrementalSales: null, verdict: "insufficient" };
  if (!resolved.length) return { ...base, reason: "対象店がABC月次データにありません" };
  if (!dM.length) return { ...base, reason: "実施期間がABC月次（1〜11月）の範囲外です" };
  if (!bM.length) return { ...base, reason: "比較前の期間がありません（施策が年初から継続等）" };

  const tgtBefore = aggregate(resolved, bM), tgtDuring = aggregate(resolved, dM);
  const ctrlStores = PE_ABC_STORES.filter((s) => !resolved.includes(s));
  const ctrlBefore = aggregate(ctrlStores, bM), ctrlDuring = aggregate(ctrlStores, dM);
  if (!tgtBefore.nMonths || !tgtDuring.nMonths) return { ...base, reason: "対象月に売上データが不足しています" };

  const pct = (b: number | null, d: number | null) => (b != null && d != null && b !== 0 ? (d - b) / b * 100 : null);
  const isAllStores = ctrlStores.length === 0;
  const mk = (key: "sales" | "kyaku" | "tanka", label: string, b: number | null, d: number | null, cb: number | null, cd: number | null): EffectMetric => {
    const liftPct = pct(b, d);
    const ctrlPct = isAllStores ? null : pct(cb, cd);
    const didPct = liftPct != null && ctrlPct != null ? liftPct - ctrlPct : null;
    return { key, label, before: b, during: d, liftPct, ctrlPct, didPct };
  };
  const metrics: EffectMetric[] = [
    mk("sales", "売上", tgtBefore.sales, tgtDuring.sales, ctrlBefore.sales, ctrlDuring.sales),
    mk("kyaku", "客数", tgtBefore.kyaku, tgtDuring.kyaku, ctrlBefore.kyaku, ctrlDuring.kyaku),
    mk("tanka", "客単価", tgtBefore.tanka, tgtDuring.tanka, ctrlBefore.tanka, ctrlDuring.tanka),
  ];
  const salesM = metrics[0];
  // 実質増分売上（月平均）：DiDがあればDiD%、無ければ生lift% を before売上に適用
  const effPct = salesM.didPct ?? salesM.liftPct;
  const incrementalSales = effPct != null && tgtBefore.sales ? tgtBefore.sales * (effPct / 100) : null;
  const judgePct = salesM.didPct ?? salesM.liftPct;
  const verdict: Effect["verdict"] = judgePct == null ? "insufficient" : judgePct >= 3 ? "positive" : judgePct <= -3 ? "negative" : "flat";
  return { ...base, ok: true, metrics, incrementalSales, verdict };
}

export const VERDICT_LABEL: Record<Effect["verdict"], string> = { positive: "効果あり", flat: "横ばい", negative: "マイナス", insufficient: "測定不可" };

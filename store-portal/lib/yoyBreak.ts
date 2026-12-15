// 売上前年差の要因分解（客数要因 × 客単価要因）。FW_SNAPSHOTS の前年比から厳密分解。
// 売上 S = 客数 K × 客単価 T。
//   客数要因 = (K1-K0)*T0 ：前年単価のまま客数が動いた分
//   客単価要因 = (T1-T0)*K1 ：今年客数のもとで単価が動いた分
//   → 客数要因 + 客単価要因 = S1 - S0（残差ゼロ）
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";

export type YoyRow = {
  cd: string;
  name: string;
  ini: boolean;
  S1: number; // 今年売上（税込）
  S0: number; // 前年売上
  dS: number; // 売上前年差
  K1: number; // 今年客数
  K0: number; // 前年客数
  T1: number; // 今年客単価
  T0: number; // 前年客単価
  kFactor: number; // 客数要因
  tFactor: number; // 客単価要因
  yoySales: number; // 前年比%（売上）
  yoyKyaku: number; // 前年比%（客数）
};

export type YoyTotals = { dS: number; kFactor: number; tFactor: number; S1: number; S0: number; n: number };

export const ACTIVE_MIN = 3e7; // 税込売上がこの値以上を「稼働店」とみなす

export function computeYoyRows(opts?: { activeOnly?: boolean }): YoyRow[] {
  const activeOnly = opts?.activeOnly ?? true;
  const out: YoyRow[] = [];
  for (const cd of Object.keys(FW_SNAPSHOTS)) {
    const s = FW_SNAPSHOTS[cd];
    if (s.yoySales == null || s.yoyKyaku == null) continue;
    const S1 = s.salesTaxIncl, K1 = s.kyaku;
    if (!(S1 > 0) || !(K1 > 0) || !(s.yoySales > 0) || !(s.yoyKyaku > 0)) continue;
    if (activeOnly && S1 < ACTIVE_MIN) continue;
    const T1 = S1 / K1;
    const S0 = S1 / (s.yoySales / 100);
    const K0 = K1 / (s.yoyKyaku / 100);
    const T0 = S0 / K0;
    const dS = S1 - S0;
    const kFactor = (K1 - K0) * T0;
    const tFactor = (T1 - T0) * K1;
    const st = FW_STORE_BY_CD[cd];
    out.push({ cd, name: st?.name ?? cd, ini: st?.ini ?? false, S1, S0, dS, K1, K0, T1, T0, kFactor, tFactor, yoySales: s.yoySales, yoyKyaku: s.yoyKyaku });
  }
  return out.sort((a, b) => b.dS - a.dS);
}

export function yoyTotals(rows: YoyRow[]): YoyTotals {
  return rows.reduce(
    (t, r) => ({ dS: t.dS + r.dS, kFactor: t.kFactor + r.kFactor, tFactor: t.tFactor + r.tFactor, S1: t.S1 + r.S1, S0: t.S0 + r.S0, n: t.n + 1 }),
    { dS: 0, kFactor: 0, tFactor: 0, S1: 0, S0: 0, n: 0 } as YoyTotals,
  );
}

// 店の「型」判定：どちらの要因が勝っているか＋方向
export type YoyType = "both-up" | "both-down" | "kyaku-driven" | "tanka-driven" | "kyaku-loss" | "tanka-loss" | "flat";
export function yoyType(r: YoyRow): YoyType {
  const k = r.kFactor, t = r.tFactor;
  const tiny = Math.max(Math.abs(r.S0) * 0.01, 1);
  if (Math.abs(k) < tiny && Math.abs(t) < tiny) return "flat";
  if (k >= 0 && t >= 0) return "both-up";
  if (k < 0 && t < 0) return "both-down";
  // 片方プラス片方マイナス：純額の符号と、どちらが足を引っ張るか
  if (k >= 0 && t < 0) return r.dS >= 0 ? "kyaku-driven" : "tanka-loss";
  return r.dS >= 0 ? "tanka-driven" : "kyaku-loss";
}
export const YOY_TYPE_LABEL: Record<YoyType, string> = {
  "both-up": "客数・単価とも増",
  "both-down": "客数・単価とも減",
  "kyaku-driven": "客数で増（単価は減）",
  "tanka-driven": "単価で増（客数は減）",
  "kyaku-loss": "客数減が主因",
  "tanka-loss": "単価減が主因",
  flat: "ほぼ横ばい",
};

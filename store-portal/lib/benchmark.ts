// 店舗間ベンチマークのデータ層。全23店を主要KPIで横比較。
import raw from "./benchmarkData.json";

export interface BenchRow {
  cd: string; nm: string;
  getsusho: number;   // 月商（期間実売上・税抜）
  ninTanka: number;   // 客単価（人単価）
  perItem: number;    // 一人当たり品数
  cost: number;       // 原価率（%）
  aShare: number;     // A品集中度（A品数/全品数, %）
  drinkRatio: number; // ドリンク比率（%）
}
const DATA = raw as unknown as { period: string; note: string; rows: BenchRow[]; group: BenchRow };

export const BM_PERIOD = DATA.period;
export const BM_NOTE = DATA.note;
export const BM_ROWS = DATA.rows;
export const BM_GROUP = DATA.group;

export type MetricKey = "getsusho" | "ninTanka" | "perItem" | "cost" | "aShare" | "drinkRatio";
export interface Metric { key: MetricKey; label: string; unit: string; fmt: (n: number) => string; lowerBetter?: boolean; color: string }

export const BM_METRICS: Metric[] = [
  { key: "getsusho", label: "月商", unit: "", fmt: (n) => "¥" + (n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万"), color: "#257de0" },
  { key: "ninTanka", label: "客単価", unit: "円", fmt: (n) => "¥" + Math.round(n).toLocaleString(), color: "#8a5cf6" },
  { key: "perItem", label: "一人品数", unit: "点", fmt: (n) => n.toFixed(2), color: "#00b894" },
  { key: "cost", label: "原価率", unit: "%", fmt: (n) => n.toFixed(1) + "%", lowerBetter: true, color: "#f47230" },
  { key: "aShare", label: "A品集中度", unit: "%", fmt: (n) => n.toFixed(1) + "%", lowerBetter: true, color: "#f2a600" },
  { key: "drinkRatio", label: "ドリンク比率", unit: "%", fmt: (n) => n.toFixed(1) + "%", color: "#ee7fac" },
];

export const yen = (n: number): string => "¥" + Math.round(n).toLocaleString();

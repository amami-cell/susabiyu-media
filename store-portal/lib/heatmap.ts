// 稼働ヒートマップ（時間帯・曜日）の共有ロジック。
// 注意：曜日別＝dowData（1日平均・売上実データ）、時間帯別＝menuHourlyData（出数・時刻別→正準4帯）。
// 「時間帯×曜日」のクロス実データは存在しないため、両軸を別々の実データヒートマップとして扱う（推計しない）。
import dowData from "@/lib/dowData.json";
import menuHourly from "@/lib/menuHourlyData.json";
import { FW_STORE_BY_CD } from "@/lib/fwStores";

export const WD = dowData.wd as string[]; // ["mon",..,"sun"]
export const WJ = dowData.wdjp as Record<string, string>;

export type DowCell = { n: number; sales: number; kyaku: number; kumi: number; tanka: number };
export type DowStore = { cd: string; nm: string; ini: boolean; byDow: Record<string, DowCell>; best: string; worst: string; avgSales: number; period: string };

export const DOW_STORES: DowStore[] = (dowData.stores as Omit<DowStore, "ini">[]).map((s) => ({
  cd: s.cd, nm: s.nm, ini: FW_STORE_BY_CD[s.cd]?.ini ?? true, byDow: s.byDow, best: s.best, worst: s.worst, avgSales: s.avgSales, period: s.period,
}));
export const DOW_GROUP = dowData.group as Record<string, DowCell>;
export const DOW_NOTE = dowData.note as string;
export const DOW_GENERATED = dowData.generated as string;

export type DowMetric = "sales" | "kyaku" | "tanka";
export const DOW_METRICS: { key: DowMetric; label: string; cell: (v: number) => string; fmt: (v: number) => string }[] = [
  { key: "sales", label: "1日平均売上", cell: (v) => Math.round(v / 1e4) + "万", fmt: (v) => "¥" + Math.round(v).toLocaleString() },
  { key: "kyaku", label: "1日平均客数", cell: (v) => Math.round(v).toString(), fmt: (v) => Math.round(v).toLocaleString() + "人" },
  { key: "tanka", label: "客単価", cell: (v) => Math.round(v).toLocaleString(), fmt: (v) => "¥" + Math.round(v).toLocaleString() },
];

// ===== 時間帯（出数） =====
// 帯定義は timeband.ts と統一（昼11-13 / アイドル14-16 / ディナー17-22 / 深夜23-翌10）。
// 出数の時刻別(menuHourlyData.hourlyTotal 0-23時)から正準4帯で再集計する
// （旧 menuTimebandData の3帯 ランチ10-17=アイドル内包 を是正。再収集なしで時刻別から直接算出）。
export const BAND_KEYS = ["lunch", "idle", "dinner", "late"] as const;
export type BandKey = (typeof BAND_KEYS)[number];
export const BAND_LAB: Record<BandKey, string> = { lunch: "ランチ(11-13)", idle: "アイドル(14-16)", dinner: "ディナー(17-22)", late: "深夜(23-10)" };
const bandOfHour = (h: number): BandKey => { const hh = ((h % 24) + 24) % 24; return hh >= 11 && hh <= 13 ? "lunch" : hh >= 14 && hh <= 16 ? "idle" : hh >= 17 && hh <= 22 ? "dinner" : "late"; };
export type BandStore = { cd: string; nm: string; ini: boolean; total: number; share: Record<BandKey, number>; count: Record<BandKey, number> };
export const BAND_STORES: BandStore[] = (menuHourly.stores as { cd: string; nm: string; hourlyTotal: number[] }[]).map((s) => {
  const cnt: Record<BandKey, number> = { lunch: 0, idle: 0, dinner: 0, late: 0 };
  (s.hourlyTotal || []).forEach((v, h) => { cnt[bandOfHour(h)] += v || 0; });
  const tot = cnt.lunch + cnt.idle + cnt.dinner + cnt.late;
  const sh = (v: number) => (tot ? (v / tot) * 100 : 0);
  return {
    cd: s.cd, nm: s.nm, ini: FW_STORE_BY_CD[s.cd]?.ini ?? true, total: tot,
    share: { lunch: sh(cnt.lunch), idle: sh(cnt.idle), dinner: sh(cnt.dinner), late: sh(cnt.late) },
    count: cnt,
  };
});
export const BAND_PERIOD = menuHourly.period as string;
export const BAND_NOTE = menuHourly.note as string;

// ===== 全社 曜日プロファイル =====
export function groupDowSummary() {
  const bars = WD.map((w) => ({ w, jp: WJ[w], sales: DOW_GROUP[w].sales, kyaku: DOW_GROUP[w].kyaku, tanka: DOW_GROUP[w].tanka }));
  const sorted = [...bars].sort((a, b) => a.sales - b.sales);
  const avg = bars.reduce((s, b) => s + b.sales, 0) / bars.length;
  return { bars, weakest: sorted[0], strongest: sorted[sorted.length - 1], avg };
}

// ===== 打ち所サジェスト：店ごとの最弱曜日（店平均比）＋薄い時間帯 =====
export type Suggestion = { cd: string; nm: string; ini: boolean; worstJp: string; ratio: number; bestJp: string; worstSales: number; thinBand: BandKey | null; thinShare: number };
export function buildSuggestions(): Suggestion[] {
  const bandByCd = Object.fromEntries(BAND_STORES.map((b) => [b.cd, b]));
  return DOW_STORES.map((st) => {
    const vals = WD.map((w) => st.byDow[w].sales);
    const avg = vals.reduce((a, b) => a + b, 0) / 7;
    let mi = 0;
    vals.forEach((v, i) => { if (v < vals[mi]) mi = i; });
    const b = bandByCd[st.cd];
    let thinBand: BandKey | null = null, thinShare = 0;
    if (b) {
      const cand = BAND_KEYS.filter((k) => b.share[k] > 3 && b.share[k] < 28).sort((x, y) => b.share[x] - b.share[y]);
      if (cand.length) { thinBand = cand[0]; thinShare = b.share[cand[0]]; }
    }
    return { cd: st.cd, nm: st.nm, ini: st.ini, worstJp: WJ[WD[mi]], ratio: avg > 0 ? vals[mi] / avg : 1, bestJp: WJ[st.best], worstSales: vals[mi], thinBand, thinShare };
  }).sort((a, b) => a.ratio - b.ratio);
}

// マゼンタ等は使わず青シーケンシャル。テーマ別の端点はコンポーネント側で定義。

// FL悪化 要因分解。plMonthly（2026/2025 月別）から、各店のFL比率の前年差を
// 原価率の差・人件費率の差に分解し、悪化の主因（原価起因/人件費起因）を判定。共通月で比較。
import PLM from "./plMonthly.json";

type MRow = { m: number; sales: number; gross: number; labor: number; fl: number };
export type FlStore = {
  cd: string; name: string; ini: boolean;
  flRate26: number; flPt: number; costPt: number; laborPt: number;
  costRate26: number; laborRate26: number; costRate25: number; laborRate25: number;
  cause: "原価" | "人件費" | "両方" | "改善";
};
export type FlResult = {
  stores: FlStore[];
  totals: { stores: number; flPt: number; costPt: number; laborPt: number; costCause: number; laborCause: number; improved: number };
};

const sum = (rows: MRow[], f: (r: MRow) => number) => rows.reduce((a, r) => a + f(r), 0);
const rate = (x: number, s: number) => (s > 0 ? Math.round((x / s) * 1000) / 10 : 0);

let _cache: FlResult | null = null;

export function buildFlDecomp(): FlResult {
  if (_cache) return _cache;
  const raw: any = PLM;
  const stores: FlStore[] = [];
  for (const st of raw.stores || []) {
    const a26: MRow[] = st["2026"] || [], a25: MRow[] = st["2025"] || [];
    const m25 = new Set(a25.map((r) => r.m));
    const common = new Set(a26.map((r) => r.m).filter((m) => m25.has(m)));
    if (common.size < 3) continue;
    const r26 = a26.filter((r) => common.has(r.m)), r25 = a25.filter((r) => common.has(r.m));
    const s26 = sum(r26, (r) => r.sales), s25 = sum(r25, (r) => r.sales);
    const g26 = sum(r26, (r) => r.gross), g25 = sum(r25, (r) => r.gross);
    if (s26 <= 0 || s25 <= 0 || g26 <= 0 || g25 <= 0) continue;
    const costRate26 = rate(s26 - g26, s26), costRate25 = rate(s25 - g25, s25);
    const laborRate26 = rate(sum(r26, (r) => r.labor), s26), laborRate25 = rate(sum(r25, (r) => r.labor), s25);
    const flRate26 = rate(sum(r26, (r) => r.fl), s26);
    const costPt = Math.round((costRate26 - costRate25) * 10) / 10;
    const laborPt = Math.round((laborRate26 - laborRate25) * 10) / 10;
    const flPt = Math.round((costPt + laborPt) * 10) / 10;
    let cause: FlStore["cause"];
    if (flPt <= 0) cause = "改善";
    else if (costPt > 0 && laborPt > 0 && Math.min(costPt, laborPt) >= flPt * 0.35) cause = "両方";
    else cause = Math.abs(costPt) >= Math.abs(laborPt) ? "原価" : "人件費";
    stores.push({ cd: st.cd, name: st.name, ini: !!st.ini, flRate26, flPt, costPt, laborPt, costRate26, laborRate26, costRate25, laborRate25, cause });
  }
  stores.sort((a, b) => b.flPt - a.flPt); // FL悪化が大きい順

  const T = (f: (s: FlStore) => number) => stores.reduce((a, s) => a + f(s), 0);
  _cache = {
    stores,
    totals: {
      stores: stores.length,
      flPt: stores.length ? Math.round((T((s) => s.flPt) / stores.length) * 10) / 10 : 0,
      costPt: stores.length ? Math.round((T((s) => s.costPt) / stores.length) * 10) / 10 : 0,
      laborPt: stores.length ? Math.round((T((s) => s.laborPt) / stores.length) * 10) / 10 : 0,
      costCause: stores.filter((s) => s.cause === "原価").length,
      laborCause: stores.filter((s) => s.cause === "人件費").length,
      improved: stores.filter((s) => s.cause === "改善").length,
    },
  };
  return _cache;
}

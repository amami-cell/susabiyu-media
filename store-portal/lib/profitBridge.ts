// 全社 利益ブリッジ：前年(2025)→今年(2026)の営業利益増減を要因分解するウォーターフォール。
//   利益 = 粗利 − 人件費 − その他(SGA)。粗利増減をさらに「売上効果」と「粗利率(原価率)効果」に分解。
//   ΔProfit = [Δ売上×前年粗利率] + [(今年粗利率−前年粗利率)×今年売上] − Δ人件費 − Δその他（厳密分解）。
import PLM from "./plMonthly.json";

type Mo = { m: number; sales: number; gross: number; labor: number; sga: number; profit: number };
type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: Mo[]; "2026"?: Mo[] };

export type PbStep = { label: string; value: number; kind: "base" | "up" | "down" | "total" };
export type PbStoreRow = { cd: string; name: string; ini: boolean; profit25: number; profit26: number; delta: number };
export type PbResult = {
  storeCount: number; monthsNote: string;
  sales25: number; sales26: number; gm25: number; gm26: number;
  profit25: number; profit26: number;
  salesEffect: number; marginEffect: number; laborEffect: number; sgaEffect: number;
  steps: PbStep[];
  movers: PbStoreRow[];   // 利益増減の大きい順（絶対値）
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: PbResult | null = null;

export function buildProfitBridge(): PbResult {
  if (_cache) return _cache;
  const stores = (PLM as { stores: PlmStore[] }).stores;

  let s25 = 0, s26 = 0, g25 = 0, g26 = 0, l25 = 0, l26 = 0, sg25 = 0, sg26 = 0, p25 = 0, p26 = 0, n = 0;
  const movers: PbStoreRow[] = [];

  for (const st of stores) {
    const y25 = st["2025"] || [], y26 = st["2026"] || [];
    if (!y25.length || !y26.length) continue;
    const m25 = new Map(y25.map((r) => [r.m, r]));
    let a25 = { s: 0, g: 0, l: 0, sg: 0, p: 0 }, a26 = { s: 0, g: 0, l: 0, sg: 0, p: 0 };
    for (const r of y26) {
      const prev = m25.get(r.m); if (!prev) continue; // 共通月のみ
      a26 = { s: a26.s + r.sales, g: a26.g + r.gross, l: a26.l + r.labor, sg: a26.sg + r.sga, p: a26.p + r.profit };
      a25 = { s: a25.s + prev.sales, g: a25.g + prev.gross, l: a25.l + prev.labor, sg: a25.sg + prev.sga, p: a25.p + prev.profit };
    }
    if (a26.s === 0 && a25.s === 0) continue;
    s25 += a25.s; s26 += a26.s; g25 += a25.g; g26 += a26.g; l25 += a25.l; l26 += a26.l; sg25 += a25.sg; sg26 += a26.sg; p25 += a25.p; p26 += a26.p; n++;
    movers.push({ cd: st.cd, name: st.name, ini: st.ini, profit25: Math.round(a25.p), profit26: Math.round(a26.p), delta: Math.round(a26.p - a25.p) });
  }

  const gm25 = s25 > 0 ? g25 / s25 : 0, gm26 = s26 > 0 ? g26 / s26 : 0;
  const salesEffect = Math.round((s26 - s25) * gm25);
  const marginEffect = Math.round((gm26 - gm25) * s26);
  const laborEffect = Math.round(-(l26 - l25));
  const sgaEffect = Math.round(-(sg26 - sg25));

  const steps: PbStep[] = [
    { label: "前年 営業利益", value: Math.round(p25), kind: "base" },
    { label: "売上増減効果", value: salesEffect, kind: salesEffect >= 0 ? "up" : "down" },
    { label: "粗利率(原価)効果", value: marginEffect, kind: marginEffect >= 0 ? "up" : "down" },
    { label: "人件費増減", value: laborEffect, kind: laborEffect >= 0 ? "up" : "down" },
    { label: "その他(販管費)増減", value: sgaEffect, kind: sgaEffect >= 0 ? "up" : "down" },
    { label: "今年 営業利益", value: Math.round(p26), kind: "total" },
  ];

  movers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  _cache = {
    storeCount: n, monthsNote: "前年と共通の月のみで比較",
    sales25: Math.round(s25), sales26: Math.round(s26), gm25: r1(gm25 * 100), gm26: r1(gm26 * 100),
    profit25: Math.round(p25), profit26: Math.round(p26),
    salesEffect, marginEffect, laborEffect, sgaEffect, steps, movers,
  };
  return _cache;
}

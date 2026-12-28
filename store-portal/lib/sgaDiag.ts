// 販管費(SGA)診断：利益ブリッジで最大の引き下げ要因だった販管費を深掘り。
//   plMonthly 2025 vs 2026（共通月）で、店別のSGA率・前年比・増加額（＝利益への寄与）をランキング。
import PLM from "./plMonthly.json";

type Mo = { m: number; sales: number; sga: number; profit: number };
type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: Mo[]; "2026"?: Mo[] };

export type SgRow = {
  cd: string; name: string; ini: boolean;
  sales25: number; sales26: number; sga25: number; sga26: number;
  rate25: number; rate26: number; rateGap: number;   // SGA率(%)と差(pt)
  deltaYen: number;                                   // SGA増減額（＋＝利益押し下げ）
};
export type SgResult = {
  storeCount: number;
  totSga25: number; totSga26: number; totRate25: number; totRate26: number;
  rows: SgRow[];          // SGA増加額の大きい順（利益押し下げ順）
  totIncrease: number;    // 増加店の増加額合計
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: SgResult | null = null;

export function buildSgaDiag(): SgResult {
  if (_cache) return _cache;
  const stores = (PLM as { stores: PlmStore[] }).stores;
  const rows: SgRow[] = [];
  let tS25 = 0, tS26 = 0, tG25 = 0, tG26 = 0;

  for (const st of stores) {
    const y25 = st["2025"] || [], y26 = st["2026"] || [];
    if (!y25.length || !y26.length) continue;
    const m25 = new Map(y25.map((r) => [r.m, r]));
    let s25 = 0, s26 = 0, g25 = 0, g26 = 0;
    for (const r of y26) {
      const p = m25.get(r.m); if (!p) continue;
      s26 += r.sales; g26 += r.sga; s25 += p.sales; g25 += p.sga;
    }
    if (s25 === 0 && s26 === 0) continue;
    const rate25 = s25 > 0 ? (g25 / s25) * 100 : 0, rate26 = s26 > 0 ? (g26 / s26) * 100 : 0;
    rows.push({
      cd: st.cd, name: st.name, ini: st.ini,
      sales25: Math.round(s25), sales26: Math.round(s26), sga25: Math.round(g25), sga26: Math.round(g26),
      rate25: r1(rate25), rate26: r1(rate26), rateGap: r1(rate26 - rate25),
      deltaYen: Math.round(g26 - g25),
    });
    tS25 += s25; tS26 += s26; tG25 += g25; tG26 += g26;
  }

  rows.sort((a, b) => b.deltaYen - a.deltaYen);
  _cache = {
    storeCount: rows.length,
    totSga25: Math.round(tG25), totSga26: Math.round(tG26),
    totRate25: tS25 > 0 ? r1((tG25 / tS25) * 100) : 0, totRate26: tS26 > 0 ? r1((tG26 / tS26) * 100) : 0,
    rows, totIncrease: rows.filter((r) => r.deltaYen > 0).reduce((a, r) => a + r.deltaYen, 0),
  };
  return _cache;
}

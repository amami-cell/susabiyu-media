// 粗利率リカバリー試算：利益ブリッジの「粗利率(原価)悪化」を「どこまで戻せばいくら戻るか」に転換。
//   目標粗利率を指定すると、各店 uplift＝max(0,(目標−今年粗利率))×今年売上 を算出（粗利=利益に直結）。
//   既定の目標は全社・前年の粗利率（＝前年水準への復元）。lib は素データを返し、目標値は画面で可変。
import PLM from "./plMonthly.json";

type Mo = { m: number; sales: number; gross: number };
type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: Mo[]; "2026"?: Mo[] };

export type GrRow = {
  cd: string; name: string; ini: boolean;
  sales26: number; gm25: number; gm26: number; gmGap: number; // 粗利率(前/今)と差(今-前)
};
export type GrResult = {
  storeCount: number;
  companyGm25: number; companyGm26: number; // 全社 前年/今年 粗利率（売上加重）
  totalSales26: number;
  rows: GrRow[]; // 今年粗利率が前年より悪化した度合いの大きい順
};

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: GrResult | null = null;

export function buildGrossRecovery(): GrResult {
  if (_cache) return _cache;
  const stores = (PLM as { stores: PlmStore[] }).stores;
  const rows: GrRow[] = [];
  let tS25 = 0, tG25 = 0, tS26 = 0, tG26 = 0;

  for (const st of stores) {
    const y25 = st["2025"] || [], y26 = st["2026"] || [];
    if (!y25.length || !y26.length) continue;
    const m25 = new Map(y25.map((r) => [r.m, r]));
    let s25 = 0, g25 = 0, s26 = 0, g26 = 0;
    for (const r of y26) {
      const p = m25.get(r.m); if (!p) continue;
      s26 += r.sales; g26 += r.gross; s25 += p.sales; g25 += p.gross;
    }
    if (s26 === 0) continue;
    const gm25 = s25 > 0 ? (g25 / s25) * 100 : 0, gm26 = (g26 / s26) * 100;
    rows.push({ cd: st.cd, name: st.name, ini: st.ini, sales26: Math.round(s26), gm25: r1(gm25), gm26: r1(gm26), gmGap: r1(gm26 - gm25) });
    tS25 += s25; tG25 += g25; tS26 += s26; tG26 += g26;
  }

  rows.sort((a, b) => a.gmGap - b.gmGap); // 悪化(マイナス)が大きい順
  _cache = {
    storeCount: rows.length,
    companyGm25: tS25 > 0 ? r1((tG25 / tS25) * 100) : 0,
    companyGm26: tS26 > 0 ? r1((tG26 / tS26) * 100) : 0,
    totalSales26: Math.round(tS26),
    rows,
  };
  return _cache;
}

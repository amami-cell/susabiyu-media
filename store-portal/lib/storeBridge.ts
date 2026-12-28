// 店舗別 利益ブリッジ：全社ブリッジの店舗版。各店の前年→今年 営業利益を
//   売上効果／粗利率(原価)効果／人件費増減／その他(販管費)増減に厳密分解（plMonthly 共通月）。
import PLM from "./plMonthly.json";

type Mo = { m: number; sales: number; gross: number; labor: number; sga: number; profit: number };
type PlmStore = { cd: string; name: string; ini: boolean; "2025"?: Mo[]; "2026"?: Mo[] };

export type SbRow = {
  cd: string; name: string; ini: boolean;
  sales25: number; sales26: number; gm25: number; gm26: number;
  profit25: number; profit26: number; delta: number;
  salesEffect: number; marginEffect: number; laborEffect: number; sgaEffect: number;
};
export type SbResult = { rows: SbRow[] }; // 利益増減の絶対値が大きい順

const r1 = (n: number) => Math.round(n * 10) / 10;
let _cache: SbResult | null = null;

export function buildStoreBridge(): SbResult {
  if (_cache) return _cache;
  const stores = (PLM as { stores: PlmStore[] }).stores;
  const rows: SbRow[] = [];

  for (const st of stores) {
    const y25 = st["2025"] || [], y26 = st["2026"] || [];
    if (!y25.length || !y26.length) continue;
    const m25 = new Map(y25.map((r) => [r.m, r]));
    let s25 = 0, s26 = 0, g25 = 0, g26 = 0, l25 = 0, l26 = 0, sg25 = 0, sg26 = 0, p25 = 0, p26 = 0;
    for (const r of y26) {
      const p = m25.get(r.m); if (!p) continue;
      s26 += r.sales; g26 += r.gross; l26 += r.labor; sg26 += r.sga; p26 += r.profit;
      s25 += p.sales; g25 += p.gross; l25 += p.labor; sg25 += p.sga; p25 += p.profit;
    }
    if (s25 === 0 && s26 === 0) continue;
    const gm25 = s25 > 0 ? g25 / s25 : 0, gm26 = s26 > 0 ? g26 / s26 : 0;
    rows.push({
      cd: st.cd, name: st.name, ini: st.ini,
      sales25: Math.round(s25), sales26: Math.round(s26), gm25: r1(gm25 * 100), gm26: r1(gm26 * 100),
      profit25: Math.round(p25), profit26: Math.round(p26), delta: Math.round(p26 - p25),
      salesEffect: Math.round((s26 - s25) * gm25),
      marginEffect: Math.round((gm26 - gm25) * s26),
      laborEffect: Math.round(-(l26 - l25)),
      sgaEffect: Math.round(-(sg26 - sg25)),
    });
  }

  rows.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  _cache = { rows };
  return _cache;
}

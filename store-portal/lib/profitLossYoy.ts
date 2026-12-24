// 前年比P&L。lib/plMonthly.json（2026・2025の月別P&L）から、店舗別に通期合算して前年比を算出。
import RAW from "./plMonthly.json";

type MRow = { m: number; sales: number; kyaku: number; gross: number; labor: number; fl: number; sga: number; profit: number };
export type YoyStore = {
  cd: string; name: string; ini: boolean;
  sales26: number; sales25: number; salesYoy: number | null;
  gross26: number; opProfit26: number; opProfit25: number; opYoy: number | null;
  flRate26: number; flRate25: number; flPt: number;        // FL比率と前年差(pt)
  opRate26: number; opRate25: number; opPt: number;        // 利益率と前年差(pt)
  costRate26: number; laborRate26: number;
};
export type YoyResult = {
  stores: YoyStore[];
  totals: { stores: number; sales26: number; sales25: number; salesYoy: number; op26: number; op25: number; opYoy: number; flRate26: number; flRate25: number; flPt: number; opRate26: number; opRate25: number; opPt: number };
  improved: number; worsened: number; // 利益率が前年より改善/悪化した店数
};

const sum = (rows: MRow[], f: (r: MRow) => number) => (rows || []).reduce((a, r) => a + f(r), 0);
const rate = (x: number, s: number) => (s > 0 ? Math.round((x / s) * 1000) / 10 : 0);

let _cache: YoyResult | null = null;

export function buildProfitLossYoy(): YoyResult {
  if (_cache) return _cache;
  const raw: any = RAW;
  const stores: YoyStore[] = [];
  for (const st of raw.stores || []) {
    const a26: MRow[] = st["2026"] || [], a25: MRow[] = st["2025"] || [];
    // 公平な前年比のため、両年に共通して存在する月だけで比較（期中オープン店の歪みを除く）
    const m26 = new Set(a26.map((r) => r.m)), m25 = new Set(a25.map((r) => r.m));
    const common = new Set([...m26].filter((m) => m25.has(m)));
    if (common.size < 3) continue; // 共通月が3ヶ月未満は比較しない
    const r26 = a26.filter((r) => common.has(r.m)), r25 = a25.filter((r) => common.has(r.m));
    const s26 = sum(r26, (r) => r.sales), s25 = sum(r25, (r) => r.sales);
    if (s26 <= 0 || s25 <= 0) continue; // 両年データのある店のみ
    const g26 = sum(r26, (r) => r.gross), l26 = sum(r26, (r) => r.labor), f26 = sum(r26, (r) => r.fl), p26 = sum(r26, (r) => r.profit);
    const g25 = sum(r25, (r) => r.gross), f25 = sum(r25, (r) => r.fl), p25 = sum(r25, (r) => r.profit);
    // データ健全性：両年とも原価・人件費が入っている店のみ
    if (g26 <= 0 || l26 <= 0 || g25 <= 0) continue;
    const flRate26 = rate(f26, s26), flRate25 = rate(f25, s25);
    const opRate26 = rate(p26, s26), opRate25 = rate(p25, s25);
    stores.push({
      cd: st.cd, name: st.name, ini: !!st.ini,
      sales26: s26, sales25: s25, salesYoy: s25 > 0 ? Math.round((s26 / s25) * 1000) / 10 : null,
      gross26: g26, opProfit26: p26, opProfit25: p25, opYoy: p25 > 0 ? Math.round((p26 / p25) * 1000) / 10 : null,
      flRate26, flRate25, flPt: Math.round((flRate26 - flRate25) * 10) / 10,
      opRate26, opRate25, opPt: Math.round((opRate26 - opRate25) * 10) / 10,
      costRate26: rate(s26 - g26, s26), laborRate26: rate(l26, s26),
    });
  }
  stores.sort((a, b) => a.opPt - b.opPt); // 利益率が最も悪化した店を上に

  const T = (f: (s: YoyStore) => number) => stores.reduce((a, s) => a + f(s), 0);
  const tS26 = T((s) => s.sales26), tS25 = T((s) => s.sales25), tOp26 = T((s) => s.opProfit26), tOp25 = T((s) => s.opProfit25);
  const tF26 = stores.reduce((a, s) => a + s.flRate26 * s.sales26, 0), tF25 = stores.reduce((a, s) => a + s.flRate25 * s.sales25, 0);
  const flR26 = tS26 > 0 ? Math.round((tF26 / tS26) * 10) / 10 : 0, flR25 = tS25 > 0 ? Math.round((tF25 / tS25) * 10) / 10 : 0;
  const opR26 = rate(tOp26, tS26), opR25 = rate(tOp25, tS25);
  _cache = {
    stores,
    totals: {
      stores: stores.length, sales26: tS26, sales25: tS25, salesYoy: tS25 > 0 ? Math.round((tS26 / tS25) * 1000) / 10 : 0,
      op26: tOp26, op25: tOp25, opYoy: tOp25 > 0 ? Math.round((tOp26 / tOp25) * 1000) / 10 : 0,
      flRate26: flR26, flRate25: flR25, flPt: Math.round((flR26 - flR25) * 10) / 10,
      opRate26: opR26, opRate25: opR25, opPt: Math.round((opR26 - opR25) * 10) / 10,
    },
    improved: stores.filter((s) => s.opPt > 0).length,
    worsened: stores.filter((s) => s.opPt < 0).length,
  };
  return _cache;
}

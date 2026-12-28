// 売上集中度・依存リスク。全収集店の売上をパレート集計し、上位店への集中度（上位5/10店の
// シェア、HHI）を算出。大規模かつ前年割れの店＝ポートフォリオの依存リスクとして抽出。
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORE_BY_CD } from "./fwStores";

export type ConcRow = {
  cd: string; name: string; ini: boolean;
  sales: number; share: number; cumShare: number; rank: number;
  yoySales: number | null; riskFlag: boolean;
};

export type ConcentrationResult = {
  rows: ConcRow[];
  total: number; stores: number;
  top5Share: number; top10Share: number; top20Share: number;
  hhi: number;                 // ハーフィンダール指数（0-10000）
  risk: ConcRow[];             // 大規模×前年割れ
};

let _cache: ConcentrationResult | null = null;

export function buildConcentration(): ConcentrationResult {
  if (_cache) return _cache;
  const arr = Object.keys(FW_SNAPSHOTS)
    .map((cd) => ({ cd, s: FW_SNAPSHOTS[cd], fw: FW_STORE_BY_CD[cd] }))
    .filter((x) => (x.s?.salesPretax ?? 0) > 0)
    .sort((a, b) => b.s.salesPretax - a.s.salesPretax);
  const total = arr.reduce((a, x) => a + x.s.salesPretax, 0);
  let cum = 0;
  const rows: ConcRow[] = arr.map((x, i) => {
    const share = total > 0 ? (x.s.salesPretax / total) * 100 : 0;
    cum += share;
    const yoySales = x.s.yoySales ?? null;
    // 依存リスク：上位20%規模（シェア大）かつ前年割れ
    const riskFlag = share >= 1.2 && yoySales != null && yoySales < 98;
    return { cd: x.cd, name: (x.fw?.name ?? x.cd).replace(/[\s　]/g, " "), ini: !!x.fw?.ini, sales: x.s.salesPretax, share, cumShare: cum, rank: i + 1, yoySales, riskFlag };
  });
  const shareAt = (n: number) => rows.slice(0, n).reduce((a, r) => a + r.share, 0);
  const hhi = rows.reduce((a, r) => a + r.share * r.share, 0);
  const risk = rows.filter((r) => r.riskFlag).sort((a, b) => b.sales - a.sales);
  _cache = { rows, total, stores: rows.length, top5Share: shareAt(5), top10Share: shareAt(10), top20Share: shareAt(20), hhi, risk };
  return _cache;
}

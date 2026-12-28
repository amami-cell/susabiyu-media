// 宴会ポテンシャル（送客機会）。CatMix の宴会構成比を全イニシ店で比較し、業態中央値まで
// 引き上げた場合の宴会売上の底上げ余地を金額化。忘新年会シーズンの送客優先先をランキング。
import { computeCatMix } from "./catmix";
import { FW_SNAPSHOTS } from "./fwSnapshots";

const median = (xs: number[]) => {
  const a = xs.filter((x) => Number.isFinite(x) && x > 0).sort((p, q) => p - q);
  return a.length ? a[Math.floor((a.length - 1) / 2)] : 0;
};

export type EnkaiRow = {
  cd: string; name: string; type: string;
  total: number;              // 総売上（税抜）
  enkaiSales: number;         // 現 宴会売上
  enkaiShare: number;         // 宴会構成比%
  peerShare: number;          // 業態中央値 宴会構成比%
  potential: number;          // 底上げ余地（中央値まで引き上げた場合の増分売上）
  hasEnkai: boolean;
  yoyKyaku: number | null;
};

export type EnkaiResult = {
  rows: EnkaiRow[];
  totals: { enkaiSales: number; potential: number; targetStores: number; stores: number };
  overallMedianShare: number;
};

let _cache: EnkaiResult | null = null;

export function buildEnkaiPotential(): EnkaiResult {
  if (_cache) return _cache;
  const cm = computeCatMix().filter((s) => s.ini && s.cd && s.total > 0);
  // 業態タイプごとの宴会構成比 中央値（宴会実績のある店のみ）
  const byType = new Map<string, number[]>();
  for (const s of cm) {
    if ((s.share.enkai ?? 0) > 0) { if (!byType.has(s.type)) byType.set(s.type, []); byType.get(s.type)!.push(s.share.enkai); }
  }
  const typeMed = new Map<string, number>();
  for (const [t, arr] of byType) typeMed.set(t, median(arr));
  const overallMedianShare = median(cm.map((s) => s.share.enkai).filter((x) => x > 0));

  const rows: EnkaiRow[] = cm.map((s) => {
    const cd = s.cd as string;
    const enkaiShare = s.share.enkai ?? 0;
    const enkaiSales = s.uriage.enkai ?? 0;
    // ピア＝同業態の中央値（宴会型は自グループ、それ以外は全体中央値を下限に採用）
    const peerShare = Math.max(typeMed.get(s.type) ?? 0, overallMedianShare);
    const potential = enkaiShare < peerShare ? ((peerShare - enkaiShare) / 100) * s.total : 0;
    return {
      cd, name: s.name.replace(/[\s　]/g, " "), type: s.type, total: s.total,
      enkaiSales, enkaiShare, peerShare, potential, hasEnkai: enkaiShare > 0,
      yoyKyaku: FW_SNAPSHOTS[cd]?.yoyKyaku ?? null,
    };
  });
  rows.sort((a, b) => b.potential - a.potential);
  const totals = rows.reduce((t, r) => {
    t.enkaiSales += r.enkaiSales; t.potential += r.potential; if (r.potential > 0) t.targetStores++;
    return t;
  }, { enkaiSales: 0, potential: 0, targetStores: 0, stores: rows.length });
  _cache = { rows, totals, overallMedianShare };
  return _cache;
}

// 客単価コンポーネント分解。客単価（税抜）をABCカテゴリ別の「一人あたり金額」に分解し、
// 同業態ピアの中央値と比較。業態平均より低いカテゴリ＝客単価の取りこぼし余地を金額化。
import { computeCatMix, CM_CATS, CM_CAT_JP, type CmCat, type CmType } from "./catmix";
import { FW_SNAPSHOTS } from "./fwSnapshots";

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

export type ScComp = { cat: CmCat; label: string; perHead: number; peer: number; gap: number; gapYen: number };
export type ScRow = {
  cd: string; name: string; type: CmType;
  kyaku: number; perHeadTotal: number;      // 客単価（税抜）
  comps: ScComp[];
  topGapCat: CmCat | null; topGapYen: number; // 最大の取りこぼしカテゴリ
  totalGapYen: number;                        // 全カテゴリの取りこぼし合計（期間）
};

export type SpendComponentsResult = {
  rows: ScRow[];
  peerByType: Record<string, Record<CmCat, number>>;
  totals: { gapYen: number; stores: number };
};

let _cache: SpendComponentsResult | null = null;

export function buildSpendComponents(): SpendComponentsResult {
  if (_cache) return _cache;
  const cm = computeCatMix().filter((s) => s.ini && s.cd && (FW_SNAPSHOTS[s.cd]?.kyaku ?? 0) > 0);
  // 業態タイプ別 カテゴリ一人単価の中央値
  const byType = new Map<CmType, { cd: string; per: Record<CmCat, number> }[]>();
  const perOf = (s: typeof cm[number]) => {
    const kyaku = FW_SNAPSHOTS[s.cd as string].kyaku;
    const per = {} as Record<CmCat, number>;
    for (const c of CM_CATS) per[c] = kyaku > 0 ? (s.uriage[c] ?? 0) / kyaku : 0;
    return { kyaku, per };
  };
  const pers = cm.map((s) => ({ s, ...perOf(s) }));
  for (const x of pers) { if (!byType.has(x.s.type)) byType.set(x.s.type, []); byType.get(x.s.type)!.push({ cd: x.s.cd as string, per: x.per }); }
  const peerByType = {} as Record<string, Record<CmCat, number>>;
  for (const [t, arr] of byType) {
    const p = {} as Record<CmCat, number>;
    for (const c of CM_CATS) p[c] = median(arr.map((a) => a.per[c]));
    peerByType[t] = p;
  }

  const rows: ScRow[] = pers.map(({ s, kyaku, per }) => {
    const peer = peerByType[s.type];
    const comps: ScComp[] = CM_CATS.map((c) => {
      const perHead = per[c], pr = peer[c] ?? 0;
      const gap = pr - perHead;             // プラス＝業態平均より低い（取りこぼし）
      const gapYen = gap > 0 ? gap * kyaku : 0;
      return { cat: c, label: CM_CAT_JP[c], perHead, peer: pr, gap, gapYen };
    });
    const totalGapYen = comps.reduce((a, x) => a + x.gapYen, 0);
    const top = comps.filter((x) => x.gapYen > 0).sort((a, b) => b.gapYen - a.gapYen)[0] ?? null;
    return {
      cd: s.cd as string, name: s.name.replace(/[\s　]/g, " "), type: s.type,
      kyaku, perHeadTotal: CM_CATS.reduce((a, c) => a + per[c], 0),
      comps, topGapCat: top?.cat ?? null, topGapYen: top?.gapYen ?? 0, totalGapYen,
    };
  });
  rows.sort((a, b) => b.totalGapYen - a.totalGapYen);
  _cache = { rows, peerByType, totals: { gapYen: rows.reduce((s, r) => s + r.totalGapYen, 0), stores: rows.length } };
  return _cache;
}

export { CM_CATS, CM_CAT_JP };

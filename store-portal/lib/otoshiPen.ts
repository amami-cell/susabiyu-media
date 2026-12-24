// お通し浸透率の最適化。FWの「お通し提供数÷客数」で浸透率を算出し、付与漏れ（低浸透店）を抽出。
// 浸透率を目標まで引き上げた場合のお通し収益の上乗せを金額化（お通し単価は前提スライダー）。
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORE_BY_CD } from "./fwStores";

export type OpRow = {
  cd: string; name: string; ini: boolean;
  otoshi: number; kyaku: number; pen: number;   // お通し提供数・客数・浸透率%
  salesPretax: number;
};

export type OtoshiPenResult = {
  rows: OpRow[];
  median: number;
  stores: number;
};

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: OtoshiPenResult | null = null;

export function buildOtoshiPen(iniOnly = true): OtoshiPenResult {
  if (_cache) return _cache;
  const rows: OpRow[] = [];
  for (const cd in FW_SNAPSHOTS) {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    if (iniOnly && !fw?.ini) continue;
    if (!s || s.kyaku <= 0 || (s.otoshi ?? 0) <= 0) continue;
    const pen = Math.min(100, (s.otoshi / s.kyaku) * 100);
    rows.push({ cd, name: (fw?.name ?? cd).replace(/[\s　]/g, " "), ini: !!fw?.ini, otoshi: s.otoshi, kyaku: s.kyaku, pen, salesPretax: s.salesPretax });
  }
  rows.sort((a, b) => a.pen - b.pen); // 低浸透（付与漏れ）が上
  _cache = { rows, median: median(rows.map((r) => r.pen)), stores: rows.length };
  return _cache;
}

// 浸透率を targetPen まで引き上げた場合のお通し収益上乗せ（単価 unitYen・税抜換算なしの概算）
export function otoshiUplift(r: OpRow, targetPen: number, unitYen: number): number {
  if (r.pen >= targetPen) return 0;
  const addPersons = ((targetPen - r.pen) / 100) * r.kyaku;
  return addPersons * unitYen;
}

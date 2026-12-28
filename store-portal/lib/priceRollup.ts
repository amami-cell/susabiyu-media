// 全社値上げロールアップ（チェーン一括値上げシミュ）。
// 各イニシ店のプライスポイント「値ごろ帯（最多出数の価格帯）」を +¥50/+¥100 値上げした場合の
// 粗利増（＝値上げ幅×出数、原価不変なので全額が粗利に乗る短期試算）を全店で集約・ランキング。
import { PP_STORES, buildPricePoint, ppPeriod } from "./pricePoint";

export type PriceRollupRow = {
  cd: string; name: string;
  vzLabel: string;       // 値ごろ帯ラベル（例「〜299」）
  vzQ: number;           // 値ごろ帯の出数
  vzShare: number;       // 値ごろ帯の出数構成比%
  avgPrice: number;      // 値ごろ帯の平均単価
  up50: number;          // +¥50 粗利増
  up100: number;         // +¥100 粗利増
  totalQ: number;        // 全出数
};

export type PriceRollupResult = {
  rows: PriceRollupRow[];
  totals: { up50: number; up100: number; vzQ: number; stores: number };
  period: string;
};

let _cache: PriceRollupResult | null = null;

export function buildPriceRollup(): PriceRollupResult {
  if (_cache) return _cache;
  const rows: PriceRollupRow[] = [];
  for (const s of PP_STORES()) {
    const r = buildPricePoint(s.cd);
    const vz = r.modeByQ;
    if (!vz || vz.q <= 0) continue;
    rows.push({
      cd: s.cd, name: s.name,
      vzLabel: vz.label, vzQ: vz.q, vzShare: vz.qShare, avgPrice: vz.avgPrice,
      up50: vz.q * 50, up100: vz.q * 100, totalQ: r.totalQ,
    });
  }
  rows.sort((a, b) => b.up50 - a.up50);
  const totals = rows.reduce((t, r) => { t.up50 += r.up50; t.up100 += r.up100; t.vzQ += r.vzQ; t.stores++; return t; },
    { up50: 0, up100: 0, vzQ: 0, stores: 0 });
  _cache = { rows, totals, period: rows.length ? ppPeriod(rows[0].cd) : "" };
  return _cache;
}

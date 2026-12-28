// 全社 男女客層マップ。FW実測の男女客数を全社集計し、女性比率ランキングと時間帯別の男女構成を可視化。
// 客層入力のある店（カバー率70%以上）のみ対象。女性比率が低い店＝女性集客の余地。
import { GENDER_STORES, genderAgg, womanPct, manPct, usable, total, MONTHS_1_11, ALL_HOURS, type GAgg } from "./gender";
import { FW_STORE_BY_CD } from "./fwStores";

export const GH_BANDS: { key: string; lab: string; hours: Set<number> }[] = [
  { key: "lunch", lab: "ランチ (11-16時)", hours: new Set([11, 12, 13, 14, 15, 16]) },
  { key: "dinner", lab: "ディナー (17-22時)", hours: new Set([17, 18, 19, 20, 21, 22]) },
  { key: "late", lab: "深夜 (23-10時)", hours: new Set([23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) },
];

export type GhRow = { cd: string; name: string; ini: boolean; man: number; woman: number; womanPct: number; total: number };
export type GhBand = { key: string; lab: string; man: number; woman: number; womanPct: number };
export type GenderHubResult = {
  rows: GhRow[];
  totals: { man: number; woman: number; womanPct: number; stores: number };
  bands: GhBand[];
  medianWomanPct: number;
};

const median = (xs: number[]) => { const a = [...xs].sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: GenderHubResult | null = null;

export function buildGenderHub(): GenderHubResult {
  if (_cache) return _cache;
  const rows: GhRow[] = [];
  let tMan = 0, tWoman = 0;
  for (const st of GENDER_STORES) {
    const a = genderAgg(st.cd, "2026", MONTHS_1_11, ALL_HOURS);
    if (!usable(a)) continue;
    const t = total(a);
    rows.push({ cd: st.cd, name: st.name.replace(/[\s　]/g, " "), ini: !!FW_STORE_BY_CD[st.cd]?.ini, man: a.man, woman: a.woman, womanPct: womanPct(a), total: t });
    tMan += a.man; tWoman += a.woman;
  }
  rows.sort((a, b) => b.womanPct - a.womanPct);
  const bands: GhBand[] = GH_BANDS.map((b) => {
    let man = 0, woman = 0;
    for (const st of GENDER_STORES) { const a = genderAgg(st.cd, "2026", MONTHS_1_11, b.hours); if (usable(genderAgg(st.cd, "2026", MONTHS_1_11, ALL_HOURS))) { man += a.man; woman += a.woman; } }
    const tt = man + woman;
    return { key: b.key, lab: b.lab, man, woman, womanPct: tt > 0 ? (woman / tt) * 100 : 0 };
  });
  const tt = tMan + tWoman;
  _cache = {
    rows, bands,
    totals: { man: tMan, woman: tWoman, womanPct: tt > 0 ? (tWoman / tt) * 100 : 0, stores: rows.length },
    medianWomanPct: median(rows.map((r) => r.womanPct)),
  };
  return _cache;
}

// カテゴリミックス分析の共有ロジック。ABC_REAL（店名キー・税抜・1〜11月）から
// カテゴリ別の売上構成・原価率を集計し、店舗を「型」に分類する。
import { ABC_REAL, ABC_STORES } from "@/lib/abcReal";
import { FW_STORES } from "@/lib/fwStores";

export const CM_CATS = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"] as const;
export type CmCat = (typeof CM_CATS)[number];
export const CM_CAT_JP: Record<CmCat, string> = { arakaruto: "アラカルト", lunch: "ランチ", enkai: "宴会", tabehodai: "食べ放題", nomihodai: "飲み放題" };
export const CM_CAT_CLS: Record<CmCat, string> = { arakaruto: "cm-ala", lunch: "cm-lun", enkai: "cm-enk", tabehodai: "cm-tab", nomihodai: "cm-nom" };

export type CmType = "アラカルト型" | "ランチ強化型" | "宴会型" | "食べ放題型" | "飲み放題型";
const TYPE_OF: Record<Exclude<CmCat, "arakaruto">, CmType> = { lunch: "ランチ強化型", enkai: "宴会型", tabehodai: "食べ放題型", nomihodai: "飲み放題型" };
export const CM_TYPES: CmType[] = ["アラカルト型", "ランチ強化型", "宴会型", "食べ放題型", "飲み放題型"];

export type CmStore = {
  name: string; cd: string | null; ini: boolean;
  uriage: Record<CmCat, number>; kyaku: Record<CmCat, number>; cost: Record<CmCat, number>;
  total: number; share: Record<CmCat, number>; nonAlaShare: number; type: CmType;
};

const norm = (s: string) => s.replace(/[\s　]/g, "");
const NAME_TO = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s]));

type MRow = { month: number; uriage: number; kyakusu: number; genkaritsu: number };

export function computeCatMix(): CmStore[] {
  const out: CmStore[] = [];
  for (const name of ABC_STORES) {
    const sy = ABC_REAL[name] as unknown as Record<string, MRow[]>;
    const uriage = {} as Record<CmCat, number>, kyaku = {} as Record<CmCat, number>, cost = {} as Record<CmCat, number>;
    for (const c of CM_CATS) {
      const arr = sy[c] ?? [];
      uriage[c] = arr.reduce((s, r) => s + (r.uriage || 0), 0);
      kyaku[c] = arr.reduce((s, r) => s + (r.kyakusu || 0), 0);
      // 原価率0計上月（飲み放題/ドリンクを¥0原価で計上する既知アーチファクト）は、
      // 原価率0月を除いた blended 原価率を全売上に適用して原価を推計（¥0月で原価率が過小表示されるのを是正）。
      let vu = 0, vc = 0;
      for (const r of arr) { if ((r.uriage || 0) > 0 && (r.genkaritsu || 0) > 0.1) { vu += r.uriage; vc += r.uriage * (r.genkaritsu / 100); } }
      cost[c] = uriage[c] * (vu > 0 ? vc / vu : 0);
    }
    const total = CM_CATS.reduce((a, c) => a + uriage[c], 0);
    const share = {} as Record<CmCat, number>;
    for (const c of CM_CATS) share[c] = total ? (uriage[c] / total) * 100 : 0;
    const nonAlaShare = 100 - share.arakaruto;
    let type: CmType;
    if (nonAlaShare < 5) type = "アラカルト型";
    else {
      const nonAla = (CM_CATS.filter((c) => c !== "arakaruto") as Exclude<CmCat, "arakaruto">[]).sort((a, b) => uriage[b] - uriage[a]);
      type = TYPE_OF[nonAla[0]];
    }
    const fw = NAME_TO[norm(name)];
    out.push({ name, cd: fw?.cd ?? null, ini: fw?.ini ?? true, uriage, kyaku, cost, total, share, nonAlaShare, type });
  }
  return out;
}

export type CmCatStat = { cat: CmCat; uriage: number; share: number; genritsu: number; tanka: number };
export function groupCatStats(rows: CmStore[]): CmCatStat[] {
  const u = {} as Record<CmCat, number>, k = {} as Record<CmCat, number>, c = {} as Record<CmCat, number>;
  for (const cat of CM_CATS) { u[cat] = 0; k[cat] = 0; c[cat] = 0; }
  for (const r of rows) for (const cat of CM_CATS) { u[cat] += r.uriage[cat]; k[cat] += r.kyaku[cat]; c[cat] += r.cost[cat]; }
  const tot = CM_CATS.reduce((a, cat) => a + u[cat], 0);
  return CM_CATS.map((cat) => ({ cat, uriage: u[cat], share: tot ? (u[cat] / tot) * 100 : 0, genritsu: u[cat] ? (c[cat] / u[cat]) * 100 : 0, tanka: k[cat] ? u[cat] / k[cat] : 0 }));
}

export function typeCounts(rows: CmStore[]): Record<CmType, number> {
  const o = {} as Record<CmType, number>;
  for (const t of CM_TYPES) o[t] = 0;
  for (const r of rows) o[r.type]++;
  return o;
}

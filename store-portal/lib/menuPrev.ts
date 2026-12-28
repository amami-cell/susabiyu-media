// 前年（2025年1〜11月）の商品明細ローダ。menuPrev2025.json（fn28実測）を店×品名で引く。
// メニュー分析・戦略商品比較・週別メニュー推移の前年比に使う。名寄せは norm（末尾連番除去）。
import PREV from "@/lib/menuPrev2025.json";

export type PrevMenu = { nm: string; q: number; net: number; genka: number; dept: string };
const DATA = PREV as unknown as { period: string; collectedAt: string; stores: Record<string, { name: string; menus: PrevMenu[] }> };
export const MENU_PREV_PERIOD: string = DATA.period;

export const hasPrevMenu = (cd: string): boolean => !!DATA.stores[cd] && (DATA.stores[cd].menus?.length ?? 0) > 0;

const norm = (nm: string) => (nm || "").trim().replace(/\s+\d+$/, "");

type Agg = { q: number; net: number; genka: number };
const CACHE: Record<string, Map<string, Agg>> = {};
// 店の前年品目を名寄せして集計（同名は合算）
export function prevItemMap(cd: string): Map<string, Agg> {
  if (CACHE[cd]) return CACHE[cd];
  const m = new Map<string, Agg>();
  for (const it of DATA.stores[cd]?.menus ?? []) {
    const k = norm(it.nm); if (!k) continue;
    const cur = m.get(k) || { q: 0, net: 0, genka: 0 };
    cur.q += it.q; cur.net += it.net; cur.genka += it.genka; m.set(k, cur);
  }
  CACHE[cd] = m; return m;
}
// 店×品名の前年実績（無ければ null）
export function prevItem(cd: string, nm: string): Agg | null { return prevItemMap(cd).get(norm(nm)) ?? null; }
// 店の前年 総出数（構成比の分母）
export function prevStoreTotalQ(cd: string): number {
  let t = 0; for (const it of DATA.stores[cd]?.menus ?? []) t += it.q; return t;
}
// 前年比(%)。cur/prev×100。prev<=0/欠損は null。
export function yoy(cur: number | null | undefined, prev: number | null | undefined): number | null {
  if (cur == null || prev == null || prev <= 0) return null;
  return (cur / prev) * 100;
}

export const PREV_CDS: string[] = Object.keys(DATA.stores);
export const anyPrevMenu: boolean = PREV_CDS.some((cd) => hasPrevMenu(cd));
// 前年同期の期間週数（2025/01/01〜11/30 ＝ 334日 ≒ 47.7週）
export const PREV_WEEKS = 334 / 7;
// 全店合算の前年出数（品名）。全社スコープの基準に。
export function prevItemAllStores(nm: string): number {
  let q = 0; for (const cd of PREV_CDS) q += prevItem(cd, nm)?.q ?? 0; return q;
}

// メニューマトリックス（出数×粗利の4象限）。FW fn28 ABC明細の実測。
// データ構造: { cd: { name, period, menus: [{nm,q,net,genka,dept}] } }
import RAW from "./menuMatrixData.json";

export type MenuRaw = { nm: string; q: number; net: number; genka: number; dept: string };
type StoreData = { name: string; period: string; menus: MenuRaw[] };
const DATA = RAW as unknown as Record<string, StoreData>;

// 4象限（販促の観点）
export type Quadrant = "star" | "cash" | "puzzle" | "dog";
export const QUAD: Record<Quadrant, { label: string; short: string; cls: string; action: string }> = {
  star: { label: "花形", short: "売れる×高粗利", cls: "mm-star", action: "看板商品。欠品防止・一番目立つ位置で訴求、販促の主役に" },
  cash: { label: "定番（金のなる木）", short: "売れる×低粗利", cls: "mm-cash", action: "集客商材。値上げ/セット化・高粗利商品との組合せで粗利改善" },
  puzzle: { label: "問題児（隠れ高収益）", short: "売れない×高粗利", cls: "mm-puzzle", action: "儲かるのに売れていない。おすすめ表示・クーポン・コース組込で出数を上げる" },
  dog: { label: "負け犬", short: "売れない×低粗利", cls: "mm-dog", action: "削除・差し替え候補。メニュー簡素化で回転と原価を改善" },
};
export const QUAD_ORDER: Quadrant[] = ["star", "cash", "puzzle", "dog"];

export type MenuItem = MenuRaw & { gp: number; gpRate: number; quad: Quadrant };
export type MatrixResult = {
  items: MenuItem[]; medQ: number; medGP: number;
  counts: Record<Quadrant, number>; totalGp: number;
  maxQ: number; minQ: number;
};

const median = (arr: number[]): number => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b); const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function matrix(cd: string, opts?: { excludeOtoshi?: boolean }): MatrixResult {
  const raw = (DATA[cd]?.menus || []).filter((m) => m.net > 0 && m.q > 0);
  const filtered = opts?.excludeOtoshi ? raw.filter((m) => !/お通し|付出|チャージ|charge|table|席料|お席|テーブル/i.test(m.nm)) : raw;
  const items0 = filtered.map((m) => { const gp = m.net - m.genka; return { ...m, gp, gpRate: m.net > 0 ? (gp / m.net) * 100 : 0 }; });
  const medQ = median(items0.map((m) => m.q));
  const medGP = median(items0.map((m) => m.gpRate));
  const counts: Record<Quadrant, number> = { star: 0, cash: 0, puzzle: 0, dog: 0 };
  const items: MenuItem[] = items0.map((m) => {
    const hiQ = m.q >= medQ, hiG = m.gpRate >= medGP;
    const quad: Quadrant = hiQ && hiG ? "star" : hiQ && !hiG ? "cash" : !hiQ && hiG ? "puzzle" : "dog";
    counts[quad]++;
    return { ...m, quad };
  });
  const totalGp = items.reduce((s, m) => s + m.gp, 0);
  const qs = items.map((m) => m.q);
  return { items, medQ, medGP, counts, totalGp, maxQ: Math.max(1, ...qs), minQ: Math.min(...qs, 1) };
}

export function menuStores(): { cd: string; name: string }[] {
  return Object.entries(DATA).map(([cd, s]) => ({ cd, name: s.name, _n: (s.menus || []).reduce((a, m) => a + (m.net - m.genka), 0) }))
    .sort((a, b) => b._n - a._n).map(({ cd, name }) => ({ cd, name }));
}
export function menuPeriod(cd: string): string { return DATA[cd]?.period || ""; }
export function hasMenuData(cd: string): boolean { return !!DATA[cd] && (DATA[cd].menus || []).length > 0; }

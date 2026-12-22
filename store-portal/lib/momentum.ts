// モメンタム・ボード。前年比(通期)×直近トレンド(直近3ヶ月 vs 前3ヶ月)で
// 伸びている店・失速している店を4象限に分類し、要注目店を自動抽出する。
import { ABC_REAL, ABC_STORES } from "@/lib/abcReal";
import { FW_STORE_BY_CD, FW_STORES } from "@/lib/fwStores";
import { storeYoy } from "@/lib/yoyAbc";

const CATS = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"];
const normNm = (s: string) => s.replace(/[\s　]/g, "");
const CD_BY_NORM = Object.fromEntries(FW_STORES.map((s) => [normNm(s.name), s.cd]));

function monthlySales(store: string): number[] {
  const y = ABC_REAL[store] as unknown as Record<string, { month: number; uriage: number }[]>;
  const out: number[] = [];
  for (let m = 1; m <= 11; m++) {
    let u = 0;
    if (y) for (const c of CATS) { const r = (y[c] || []).find((x) => x.month === m); if (r) u += r.uriage; }
    out.push(u);
  }
  return out;
}
const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

export type MoClass = "accel" | "recover" | "slow" | "decel";
export const MO_INFO: Record<MoClass, { label: string; cls: string; note: string }> = {
  accel: { label: "加速", cls: "mo-accel", note: "前年比↑×直近↑。好調の勝ち筋を横展開のお手本に" },
  recover: { label: "回復", cls: "mo-recover", note: "前年割れだが直近は改善。施策が効き始め＝継続支援" },
  slow: { label: "鈍化", cls: "mo-slow", note: "前年比は良いが直近は失速。早めにテコ入れ" },
  decel: { label: "失速", cls: "mo-decel", note: "前年比↓×直近↓。最優先で集客施策・原因究明" },
};
export const MO_ORDER: MoClass[] = ["decel", "slow", "recover", "accel"];

export type MoRow = {
  cd: string; name: string; ini: boolean;
  salesYoY: number | null; trendPct: number; recent: number; prior: number;
  cls: MoClass; score: number;
};

export function buildMomentum(): { rows: MoRow[]; counts: Record<MoClass, number> } {
  const rows: MoRow[] = ABC_STORES.map((name) => {
    const cd = CD_BY_NORM[normNm(name)] ?? name;
    const ms = monthlySales(name);
    const recent = avg(ms.slice(8, 11)), prior = avg(ms.slice(5, 8));
    const trendPct = prior > 0 ? (recent / prior - 1) * 100 : 0;
    const y = storeYoy(name);
    const yoy = y.salesYoY;
    const yoyUp = yoy != null ? yoy >= 100 : trendPct >= 0;
    const trendUp = trendPct >= -0.5;
    const cls: MoClass = yoyUp ? (trendUp ? "accel" : "slow") : (trendUp ? "recover" : "decel");
    // スコア＝前年比(偏差)＋直近トレンドの合成（ランキング用）
    const score = (yoy != null ? yoy - 100 : 0) + trendPct;
    return { cd, name, ini: FW_STORE_BY_CD[cd]?.ini ?? true, salesYoY: yoy, trendPct, recent, prior, cls, score };
  });
  const counts: Record<MoClass, number> = { accel: 0, recover: 0, slow: 0, decel: 0 };
  for (const r of rows) counts[r.cls]++;
  return { rows: rows.sort((a, b) => b.score - a.score), counts };
}

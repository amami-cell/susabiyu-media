// 自動インサイト（今週の要点）。各分析ロジックを横断スキャンし、
// 前年割れ・失速・原価悪化・値引き過多・弱い曜日・好調 などの気づきを自動生成してランク付け。
import { buildMomentum } from "@/lib/momentum";
import { buildDiscountAnalysis } from "@/lib/discountAnalysis";
import { buildCostBench } from "@/lib/costBench";
import { buildSuggestions } from "@/lib/dowHeat";
import { storeYoy } from "@/lib/yoyAbc";

export type Tier = "crit" | "warn" | "good";
export type Insight = {
  id: string; tier: Tier; kind: string;
  cd?: string; store?: string;
  title: string; detail: string; page?: string; // 遷移先ハッシュ
};
const nm = (s: string) => s.replace(/[\s　]/g, " ");

export function buildAutoInsights(): { items: Insight[]; counts: Record<Tier, number> } {
  const out: Insight[] = [];
  const mo = buildMomentum();
  const disc = buildDiscountAnalysis(true);
  const cost = buildCostBench(true);
  const sugg = buildSuggestions();

  // 1) 失速（前年↓×直近↓）
  for (const r of mo.rows.filter((x) => x.cls === "decel").slice(0, 6)) {
    out.push({ id: `decel-${r.cd}`, tier: "crit", kind: "失速", cd: r.cd, store: r.name, page: "momentum",
      title: `${nm(r.name)} が失速`, detail: `前年比 ${r.salesYoY != null ? r.salesYoY.toFixed(0) + "%" : "—"}・直近トレンド ${r.trendPct >= 0 ? "+" : ""}${r.trendPct.toFixed(1)}%。最優先で集客施策・原因究明。` });
  }
  // 2) 前年割れ大（失速に未計上の店）
  const decelSet = new Set(mo.rows.filter((x) => x.cls === "decel").map((x) => x.cd));
  for (const r of mo.rows.filter((x) => x.salesYoY != null && x.salesYoY < 92 && !decelSet.has(x.cd)).sort((a, b) => (a.salesYoY ?? 0) - (b.salesYoY ?? 0)).slice(0, 4)) {
    out.push({ id: `yoy-${r.cd}`, tier: "warn", kind: "前年割れ", cd: r.cd, store: r.name, page: "yoymatrix",
      title: `${nm(r.name)} が前年割れ`, detail: `売上 前年比 ${r.salesYoY!.toFixed(0)}%。回復施策の検討を。` });
  }
  // 3) 原価率が中央値+2pt以上
  for (const r of cost.rows.filter((x) => x.overMed >= 2).sort((a, b) => b.overMed - a.overMed).slice(0, 5)) {
    out.push({ id: `cost-${r.cd}`, tier: "warn", kind: "原価率", cd: r.cd, store: nm(r.name), page: "costbench",
      title: `${nm(r.name)} の原価率が高い`, detail: `原価率 ${r.costRate.toFixed(1)}%（中央値+${r.overMed.toFixed(1)}pt）・改善余地 ${r.improve >= 1e4 ? "¥" + Math.round(r.improve / 1e4).toLocaleString() + "万" : "¥" + Math.round(r.improve).toLocaleString()}。` });
  }
  // 4) 原価率が前年より悪化（ABC実績）
  for (const r of cost.rows) {
    const y = storeYoy(r.name); if (y.rateDeltaPt != null && y.rateDeltaPt >= 2) {
      out.push({ id: `costyoy-${r.cd}`, tier: "warn", kind: "原価悪化", cd: r.cd, store: nm(r.name), page: "costbench",
        title: `${nm(r.name)} の原価率が前年より悪化`, detail: `前年差 +${y.rateDeltaPt.toFixed(1)}pt。仕入・歩留・レシピを点検。` });
    }
  }
  // 5) 値引き率が高い（中央値+0.5pt以上）／スタッフ割引過多
  for (const r of disc.rows.filter((x) => x.rate >= disc.medRate + 0.5).slice(0, 4)) {
    out.push({ id: `disc-${r.cd}`, tier: "warn", kind: "値引き", cd: r.cd, store: nm(r.name), page: "discountloss",
      title: `${nm(r.name)} の値引き率が高い`, detail: `値引き率 ${r.rate.toFixed(2)}%（社内割引${r.staffShare.toFixed(0)}%）。粗利直撃＝値引き原資の点検を。` });
  }
  // 6) 弱い曜日が顕著
  for (const s of sugg.filter((x) => x.ratio <= 0.8).slice(0, 4)) {
    out.push({ id: `dow-${s.cd}`, tier: "warn", kind: "弱い曜日", cd: s.cd, store: nm(s.nm), page: "heatmap",
      title: `${nm(s.nm)} は${s.worstJp}曜が弱い`, detail: `店平均比 ${Math.round(s.ratio * 100)}%。${s.worstJp}曜限定クーポン・予約導線が打ち所。` });
  }
  // 7) 好調（加速・前年比高）
  for (const r of mo.rows.filter((x) => x.cls === "accel" && x.salesYoY != null && x.salesYoY >= 112).sort((a, b) => (b.salesYoY ?? 0) - (a.salesYoY ?? 0)).slice(0, 4)) {
    out.push({ id: `accel-${r.cd}`, tier: "good", kind: "好調", cd: r.cd, store: r.name, page: "momentum",
      title: `${nm(r.name)} が好調`, detail: `前年比 ${r.salesYoY!.toFixed(0)}%・直近 ${r.trendPct >= 0 ? "+" : ""}${r.trendPct.toFixed(1)}%。勝ち筋を横展開のお手本に。` });
  }

  const rank: Record<Tier, number> = { crit: 0, warn: 1, good: 2 };
  out.sort((a, b) => rank[a.tier] - rank[b.tier]);
  const counts: Record<Tier, number> = { crit: 0, warn: 0, good: 0 };
  for (const i of out) counts[i.tier]++;
  return { items: out, counts };
}

// 自動インサイト（今週の要点）。各分析ロジックを横断スキャンし、
// 前年割れ・失速・原価悪化・値引き過多・弱い曜日・好調 に加え、
// シフト最適化・プライスポイント・KPI分解・予算配分の要点（機会）を自動生成してランク付け。
import { buildMomentum } from "@/lib/momentum";
import { buildDiscountAnalysis } from "@/lib/discountAnalysis";
import { buildCostBench } from "@/lib/costBench";
import { buildSuggestions } from "@/lib/dowHeat";
import { storeYoy } from "@/lib/yoyAbc";
import { buildShift, SH_STORES } from "@/lib/shiftHint";
import { buildPricePoint, PP_STORES } from "@/lib/pricePoint";
import { buildKpiTree } from "@/lib/kpiTree";
import { buildBudgetAlloc } from "@/lib/budgetAlloc";
import { buildMediaRoi } from "@/lib/mediaRoi";

export type Tier = "crit" | "warn" | "opp" | "good";
export type Insight = {
  id: string; tier: Tier; kind: string;
  cd?: string; store?: string;
  title: string; detail: string; page?: string; // 遷移先ハッシュ
  priority: number; // 大きいほど重要（トップ5抽出に使用）
};
const clamp = (v: number, hi: number) => Math.min(hi, Math.max(0, v));
const nm = (s: string) => s.replace(/[\s　]/g, " ");
const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : Math.abs(n) >= 1e4 ? Math.round(n / 1e4).toLocaleString() + "万" : Math.round(n).toLocaleString());
const sgnMan = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + "¥" + man(n);

export function buildAutoInsights(): { items: Insight[]; counts: Record<Tier, number>; top: Insight[] } {
  const out: Insight[] = [];
  const mo = buildMomentum();
  const disc = buildDiscountAnalysis(true);
  const cost = buildCostBench(true);
  const sugg = buildSuggestions();

  // 1) 失速（前年↓×直近↓）
  for (const r of mo.rows.filter((x) => x.cls === "decel").slice(0, 6)) {
    out.push({ id: `decel-${r.cd}`, tier: "crit", kind: "失速", cd: r.cd, store: r.name, page: "momentum",
      priority: 120 + clamp(100 - (r.salesYoY ?? 100), 30) + clamp(-r.trendPct, 30),
      title: `${nm(r.name)} が失速`, detail: `前年比 ${r.salesYoY != null ? r.salesYoY.toFixed(0) + "%" : "—"}・直近トレンド ${r.trendPct >= 0 ? "+" : ""}${r.trendPct.toFixed(1)}%。最優先で集客施策・原因究明。` });
  }
  // 2) 前年割れ大（失速に未計上の店）
  const decelSet = new Set(mo.rows.filter((x) => x.cls === "decel").map((x) => x.cd));
  for (const r of mo.rows.filter((x) => x.salesYoY != null && x.salesYoY < 92 && !decelSet.has(x.cd)).sort((a, b) => (a.salesYoY ?? 0) - (b.salesYoY ?? 0)).slice(0, 4)) {
    out.push({ id: `yoy-${r.cd}`, tier: "warn", kind: "前年割れ", cd: r.cd, store: r.name, page: "yoymatrix",
      priority: 100 + clamp(100 - r.salesYoY!, 40),
      title: `${nm(r.name)} が前年割れ`, detail: `売上 前年比 ${r.salesYoY!.toFixed(0)}%。回復施策の検討を。` });
  }
  // 3) 原価率が中央値+2pt以上
  for (const r of cost.rows.filter((x) => x.overMed >= 2).sort((a, b) => b.overMed - a.overMed).slice(0, 5)) {
    out.push({ id: `cost-${r.cd}`, tier: "warn", kind: "原価率", cd: r.cd, store: nm(r.name), page: "costbench",
      priority: 66 + clamp(r.overMed * 3, 24) + clamp(r.improve / 1e6, 15),
      title: `${nm(r.name)} の原価率が高い`, detail: `原価率 ${r.costRate.toFixed(1)}%（中央値+${r.overMed.toFixed(1)}pt）・改善余地 ${r.improve >= 1e4 ? "¥" + Math.round(r.improve / 1e4).toLocaleString() + "万" : "¥" + Math.round(r.improve).toLocaleString()}。` });
  }
  // 4) 原価率が前年より悪化（ABC実績）
  for (const r of cost.rows) {
    const y = storeYoy(r.name); if (y.rateDeltaPt != null && y.rateDeltaPt >= 2) {
      out.push({ id: `costyoy-${r.cd}`, tier: "warn", kind: "原価悪化", cd: r.cd, store: nm(r.name), page: "costbench",
        priority: 70 + clamp(y.rateDeltaPt * 4, 30),
        title: `${nm(r.name)} の原価率が前年より悪化`, detail: `前年差 +${y.rateDeltaPt.toFixed(1)}pt。仕入・歩留・レシピを点検。` });
    }
  }
  // 5) 値引き率が高い（中央値+0.5pt以上）／スタッフ割引過多
  for (const r of disc.rows.filter((x) => x.rate >= disc.medRate + 0.5).slice(0, 4)) {
    out.push({ id: `disc-${r.cd}`, tier: "warn", kind: "値引き", cd: r.cd, store: nm(r.name), page: "discountloss",
      priority: 54 + clamp((r.rate - disc.medRate) * 5, 25),
      title: `${nm(r.name)} の値引き率が高い`, detail: `値引き率 ${r.rate.toFixed(2)}%（社内割引${r.staffShare.toFixed(0)}%）。粗利直撃＝値引き原資の点検を。` });
  }
  // 6) 弱い曜日が顕著
  for (const s of sugg.filter((x) => x.ratio <= 0.8).slice(0, 4)) {
    out.push({ id: `dow-${s.cd}`, tier: "warn", kind: "弱い曜日", cd: s.cd, store: nm(s.nm), page: "heatmap",
      priority: 46 + clamp((1 - s.ratio) * 40, 25),
      title: `${nm(s.nm)} は${s.worstJp}曜が弱い`, detail: `店平均比 ${Math.round(s.ratio * 100)}%。${s.worstJp}曜限定クーポン・予約導線が打ち所。` });
  }
  // 7) 好調（加速・前年比高）
  for (const r of mo.rows.filter((x) => x.cls === "accel" && x.salesYoY != null && x.salesYoY >= 112).sort((a, b) => (b.salesYoY ?? 0) - (a.salesYoY ?? 0)).slice(0, 4)) {
    out.push({ id: `accel-${r.cd}`, tier: "good", kind: "好調", cd: r.cd, store: r.name, page: "momentum",
      priority: 15,
      title: `${nm(r.name)} が好調`, detail: `前年比 ${r.salesYoY!.toFixed(0)}%・直近 ${r.trendPct >= 0 ? "+" : ""}${r.trendPct.toFixed(1)}%。勝ち筋を横展開のお手本に。` });
  }

  // 8) KPI分解ツリー：全社の売上前年差の主因（客数要因 vs 客単価要因）
  {
    const kt = buildKpiTree({ activeOnly: true, iniOnly: true });
    const { dS, kFactor, tFactor } = kt.totals;
    const bigName = Math.abs(kFactor) >= Math.abs(tFactor) ? "客数" : "客単価";
    const bigVal = Math.abs(kFactor) >= Math.abs(tFactor) ? kFactor : tFactor;
    const role = bigVal >= 0 ? "牽引" : "下押し";
    out.push({ id: "kpi-head", tier: dS < 0 ? "warn" : "good", kind: "KPI分解", page: "kpitree",
      priority: dS < 0 ? 92 : 34,
      title: `全社の売上前年差 ${sgnMan(dS)}（イニシ稼働店）`,
      detail: `客数要因 ${sgnMan(kFactor)}／客単価要因 ${sgnMan(tFactor)}。最大の変動は${bigName}要因（${role}）。` });
    const wk = kt.kyaku.negStores[0];
    if (wk && wk.v < -2e6) out.push({ id: `kpi-k-${wk.cd}`, tier: "warn", kind: "客数要因", cd: wk.cd, store: nm(wk.name), page: "kpitree",
      priority: 78 + clamp(-wk.v / 1e6, 40),
      title: `${nm(wk.name)} の客数要因マイナスが最大`, detail: `客数要因 ${sgnMan(wk.v)}。客数回復が全社インパクト最大。` });
    const wt = kt.tanka.negStores[0];
    if (wt && wt.v < -2e6) out.push({ id: `kpi-t-${wt.cd}`, tier: "warn", kind: "客単価要因", cd: wt.cd, store: nm(wt.name), page: "kpitree",
      priority: 74 + clamp(-wt.v / 1e6, 40),
      title: `${nm(wt.name)} の客単価要因マイナスが最大`, detail: `客単価要因 ${sgnMan(wt.v)}。単価・商品構成の見直しを。` });
  }

  // 9) 予算配分：媒体費が過大な好調店／客数減なのに投資が薄い店
  {
    const ba = buildBudgetAlloc({ iniOnly: true, alpha: 0.5 });
    for (const x of ba.rows.filter((r) => r.curMedia > 5e4 && r.delta < -r.curMedia * 0.3 && (r.yoySales ?? 100) >= 100).sort((a, b) => a.delta - b.delta).slice(0, 2)) {
      out.push({ id: `ba-over-${x.cd}`, tier: "opp", kind: "予算配分", cd: x.cd, store: nm(x.name), page: "budgetalloc",
        priority: 44 + clamp(-x.delta / 1e5, 25),
        title: `${nm(x.name)} は媒体費が過大の可能性`, detail: `現状 ¥${man(x.curMedia)}→提案 ¥${man(x.alloc)}（${x.deltaPct!.toFixed(0)}%）。好調店の原資を他店へ再配分の余地。` });
    }
    for (const x of ba.rows.filter((r) => r.curMedia < 2e4 && (r.yoyKyaku ?? 100) < 99.5 && r.delta > 3e4).sort((a, b) => b.delta - a.delta).slice(0, 2)) {
      out.push({ id: `ba-under-${x.cd}`, tier: "opp", kind: "予算配分", cd: x.cd, store: nm(x.name), page: "budgetalloc",
        priority: 52 + clamp(x.delta / 1e5, 25),
        title: `${nm(x.name)} は客数減なのに媒体投資が薄い`, detail: `媒体費 ¥${man(x.curMedia)}・客数前年 ${x.yoyKyaku!.toFixed(0)}%。集客投下の余地（提案 ¥${man(x.alloc)}）。` });
    }
  }

  // 10) シフト最適化：客数の薄いバンド＝人員・営業時間の見直し余地
  {
    const stats = SH_STORES.map((s) => {
      const r = buildShift(s.cd);
      const open = r.bands.filter((b) => b.kyaku > 0);
      const thin = open.length > 1 ? open.reduce((m, b) => (b.share < m.share ? b : m)) : null;
      return { s, thin };
    }).filter((x) => x.thin && x.thin.share < 12);
    for (const x of stats.sort((a, b) => a.thin!.share - b.thin!.share).slice(0, 2)) {
      out.push({ id: `sh-${x.s.cd}`, tier: "opp", kind: "シフト", cd: x.s.cd, store: nm(x.s.name), page: "shifthint",
        priority: 40 + clamp((12 - x.thin!.share) * 2, 18),
        title: `${nm(x.s.name)} は${x.thin!.label.split(" ")[0]}の客数が薄い`, detail: `${x.thin!.label} が全客数の${x.thin!.share.toFixed(0)}%。人員・営業時間・仕込み配分の見直し余地。` });
    }
  }

  // 11) プライスポイント：空白価格帯＝客単価を押し上げる商品の余地
  {
    const gaps = PP_STORES().map((s) => ({ s, r: buildPricePoint(s.cd) })).filter((x) => x.r.gaps.length > 0);
    for (const x of gaps.slice(0, 3)) {
      const g = x.r.gaps[0];
      out.push({ id: `pp-${x.s.cd}`, tier: "opp", kind: "価格帯", cd: x.s.cd, store: nm(x.s.name), page: "pricepoint",
        priority: 38,
        title: `${nm(x.s.name)} に空白価格帯`, detail: `${g.label}円に品目なし（前後に出数あり）。松竹梅の「松」や主力を置き客単価を押し上げる余地。` });
    }
  }

  // 12) 媒体費ROI：クーポン原資が増分粗利を上回る＝原資段階で負け（媒体費前提に依存しない）
  {
    const mr = buildMediaRoi();
    const bad = mr.rows.filter((r) => r.ini && r.state === "stop" && r.C >= 5e5).sort((a, b) => a.varProfit - b.varProfit).slice(0, 3);
    for (const r of bad) {
      out.push({ id: `roi-${r.cd}`, tier: "warn", kind: "媒体費ROI", cd: r.cd, store: nm(r.name), page: "mediaroi",
        priority: 58 + clamp(-r.varProfit / 1e5, 24),
        title: `${nm(r.name)} はクーポン原資が粗利を上回る`, detail: `関与売上 ¥${man(r.C)}・増分粗利 ¥${man(r.incGross)}＜原資 ¥${man(r.genshiCost)}（媒体費前で赤字＝「止めるべき」）。原資設計・対象メニューの点検を。` });
    }
    // 黒字で媒体効率が高い店（投資を寄せる候補・機会）
    for (const r of mr.rows.filter((x) => x.ini && x.state === "good" && x.roiPerYen != null && x.roiPerYen >= 2 && x.media > 0).sort((a, b) => (b.roiPerYen ?? 0) - (a.roiPerYen ?? 0)).slice(0, 2)) {
      out.push({ id: `roiup-${r.cd}`, tier: "opp", kind: "媒体費ROI", cd: r.cd, store: nm(r.name), page: "mediaroi",
        priority: 40 + clamp((r.roiPerYen ?? 0) * 4, 20),
        title: `${nm(r.name)} は媒体投資の効率が高い`, detail: `媒体費1円あたり粗利ROI +¥${(r.roiPerYen ?? 0).toFixed(1)}（粗利ROI ${r.roi >= 0 ? "+" : "−"}¥${man(Math.abs(r.roi))}）。媒体予算を寄せる候補。` });
    }
  }

  // 重要度トップ5（優先度降順・同点はtier順）
  const rank: Record<Tier, number> = { crit: 0, warn: 1, opp: 2, good: 3 };
  const top = [...out].sort((a, b) => b.priority - a.priority || rank[a.tier] - rank[b.tier]).slice(0, 5);
  out.sort((a, b) => rank[a.tier] - rank[b.tier] || b.priority - a.priority);
  const counts: Record<Tier, number> = { crit: 0, warn: 0, opp: 0, good: 0 };
  for (const i of out) counts[i.tier]++;
  return { items: out, counts, top };
}

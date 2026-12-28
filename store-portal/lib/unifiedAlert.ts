// 店舗統合アラート。各分析ページのシグナルを店舗ごとに束ね、要注意スコアで優先度ランキング。
//   問題シグナル（負）：不採算 / 月次急落 / 着地割れ / 前年割れ
//   機会シグナル（改善余地）：原価改善余地 / 飲放アップセル余地 / 過剰SKU
// それぞれのロジックは各専用ページと同一（lib を再利用）。
import { computeScorecard } from "@/lib/scorecard";
import { forecastAlerts } from "@/lib/forecast";
import { buildTrendAlerts } from "@/lib/trendAlert";
import { buildProfitMap } from "@/lib/profitMap";
import { buildCostBench } from "@/lib/costBench";
import { buildHodai, hdSummary, nomiUpside } from "@/lib/hodaiContrib";
import { buildSkuBench } from "@/lib/skuBench";
import { FW_STORE_BY_CD } from "@/lib/fwStores";

export type SigKind = "loss" | "drop" | "landing" | "yoy" | "cost" | "upsell" | "sku";
export type Signal = { kind: SigKind; label: string; cls: string; detail: string; weight: number; action: string };

export const SIG_META: Record<SigKind, { label: string; cls: string; action: string; group: "problem" | "chance" }> = {
  loss:    { label: "不採算",       cls: "ua-crit", action: "原価と単価を両面でテコ入れ（利益ポジショニング）", group: "problem" },
  drop:    { label: "月次急落",     cls: "ua-crit", action: "緊急対策。崩れ要因を特定（月次トレンド異常）", group: "problem" },
  landing: { label: "着地割れ",     cls: "ua-warn", action: "月末までの不足分を販促で挽回（着地予測）", group: "problem" },
  yoy:     { label: "前年割れ",     cls: "ua-warn", action: "客数型/単価型を診断し集客or単価（客単価ドライバー）", group: "problem" },
  cost:    { label: "原価改善余地", cls: "ua-blue", action: "原価見直し・メニュー改定（原価率ベンチマーク）", group: "chance" },
  upsell:  { label: "飲放余地",     cls: "ua-blue", action: "飲み放題アップセル強化（飲み放題・お通し）", group: "chance" },
  sku:     { label: "過剰SKU",      cls: "ua-purple", action: "死に筋整理・メニュー見直し（メニュー品目数）", group: "chance" },
};

export type UaRow = {
  cd: string; name: string; ini: boolean;
  score: number; priority: "高" | "中" | "低";
  signals: Signal[];
};

export type UaResult = { rows: UaRow[]; counts: Record<SigKind, number>; highN: number };

export function buildUnifiedAlerts(iniOnly: boolean): UaResult {
  const add: Record<string, Signal[]> = {};
  const nameOf: Record<string, { name: string; ini: boolean }> = {};
  const push = (cd: string, s: Signal) => { (add[cd] ??= []).push(s); };

  // 基点: スコアカードの稼働店（前年比も算出）
  for (const r of computeScorecard()) {
    if (iniOnly && !r.ini) continue;
    nameOf[r.cd] = { name: r.name, ini: r.ini };
    add[r.cd] ??= [];
    if (!r.disc && r.raw.yoyS != null && r.raw.yoyS < 100) {
      push(r.cd, { kind: "yoy", ...meta("yoy"), detail: `売上前年比${r.raw.yoyS.toFixed(0)}%`, weight: 18 });
    }
  }
  const has = (cd: string) => cd in nameOf;

  // 着地割れ
  for (const a of forecastAlerts()) {
    if (!has(a.cd)) continue;
    push(a.cd, { kind: "landing", ...meta("landing"), detail: `着地${a.yoyPct.toFixed(0)}%`, weight: a.sev === "crit" ? 26 : 15 });
  }
  // 月次急落
  for (const t of buildTrendAlerts()) {
    if (t.status !== "drop" || !has(t.cd)) continue;
    push(t.cd, { kind: "drop", ...meta("drop"), detail: `前3ヶ月比${(t.deltaPct * 100).toFixed(0)}%`, weight: 28 });
  }
  // 不採算象限
  for (const p of buildProfitMap(iniOnly).points) {
    if (p.quad !== "loss" || !has(p.cd)) continue;
    push(p.cd, { kind: "loss", ...meta("loss"), detail: `原価${p.costRate.toFixed(0)}%・客単価¥${Math.round(p.tanka).toLocaleString()}`, weight: 30 });
  }
  // 原価改善余地
  for (const r of buildCostBench(iniOnly).rows) {
    if (r.overMed < 2 || !has(r.cd)) continue;
    push(r.cd, { kind: "cost", ...meta("cost"), detail: `中央値+${r.overMed.toFixed(1)}pt`, weight: 8 });
  }
  // 飲放アップセル余地
  const hd = buildHodai().filter((r) => !iniOnly || r.ini);
  for (const u of nomiUpside(hd, hdSummary(hd).nomiTarget)) {
    if (!has(u.cd) || u.upsideGp < 1_000_000) continue;
    push(u.cd, { kind: "upsell", ...meta("upsell"), detail: `余地¥${Math.round(u.upsideGp / 1e4).toLocaleString()}万`, weight: 6 });
  }
  // 過剰SKU
  for (const r of buildSkuBench(iniOnly).rows) {
    if (!r.bloated || !has(r.cd)) continue;
    push(r.cd, { kind: "sku", ...meta("sku"), detail: `${r.items}品`, weight: 5 });
  }

  const counts = { loss: 0, drop: 0, landing: 0, yoy: 0, cost: 0, upsell: 0, sku: 0 } as Record<SigKind, number>;
  const rows: UaRow[] = Object.keys(nameOf).map((cd) => {
    const signals = (add[cd] ?? []).sort((a, b) => b.weight - a.weight);
    for (const s of signals) counts[s.kind]++;
    const score = signals.reduce((t, s) => t + s.weight, 0);
    const priority: UaRow["priority"] = score >= 50 ? "高" : score >= 25 ? "中" : "低";
    return { cd, name: nameOf[cd].name, ini: nameOf[cd].ini, score, priority, signals };
  }).filter((r) => r.signals.length > 0)
    .sort((a, b) => b.score - a.score);

  return { rows, counts, highN: rows.filter((r) => r.priority === "高").length };
}

function meta(k: SigKind) { return { label: SIG_META[k].label, cls: SIG_META[k].cls, action: SIG_META[k].action }; }

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { NAV } from "@/lib/nav";
import { FW_STORES, FW_STORE_BY_CD } from "@/lib/fwStores";
import { FW_SNAPSHOTS, type FwSnapshot } from "@/lib/fwSnapshots";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { computeRoi, DEFAULT_ROI, ROI_LABEL, latestPromoMonth } from "@/lib/roi";
import { discountMediaOrNull } from "@/lib/discount";
import { ABC_REAL, ABC_PERIOD } from "@/lib/abcReal";
import { computeInsights } from "@/lib/insights";
import type { CouponPromo as CP } from "@/lib/types";
import { computeScorecard, composite, strengthWeak, SC_METRIC_BY, monthlyScoreMoM, monthlyScoreSeries, type ScMetricKey } from "@/lib/scorecard";
import { computeYoyRows, yoyType, YOY_TYPE_LABEL, type YoyRow } from "@/lib/yoyBreak";
import { computeCatMix, CM_CATS, CM_CAT_JP, CM_TYPES, type CmStore, type CmType } from "@/lib/catmix";
import { buildSuggestions, type Suggestion } from "@/lib/heatmap";
import { buildRealFl } from "@/lib/realFl";
import { StoreNotesPanel } from "./StoreNotesPanel";
import { downloadCsv, todayTag } from "@/lib/exportUtil";

// ===== 全分析の横断インデックス（モジュール初期化時に1回） =====
const SC_KEYS5: ScMetricKey[] = ["sales", "yoyS", "yoyK", "cost", "tanka"];
const SCORE_BY_CD: Record<string, { comp: number; sw: { best: ScMetricKey; worst: ScMetricKey } | null; disc: boolean }> =
  Object.fromEntries(computeScorecard().map((r) => [r.cd, { comp: composite(r, SC_KEYS5), sw: strengthWeak(r, SC_KEYS5), disc: r.disc }]));
const MOM_BY_CD = monthlyScoreMoM();
const SERIES_BY_CD = monthlyScoreSeries();
const YOY_BY_CD: Record<string, YoyRow> = Object.fromEntries(computeYoyRows({ activeOnly: true }).map((r) => [r.cd, r]));
const CAT_BY_CD: Record<string, CmStore> = Object.fromEntries(computeCatMix().filter((c) => c.cd).map((c) => [c.cd as string, c]));
const SUGG_BY_CD: Record<string, Suggestion> = Object.fromEntries(buildSuggestions().map((s) => [s.cd, s]));
// 実FL（実原価率＋人件費率。原価は飲放の酒類仕入を含むぶん高めに出る目安値）
const REALFL_BY_CD: Record<string, { realFl: number; gapFl: number; actualCostRate: number; laborRate: number }> =
  Object.fromEntries(buildRealFl().rows.map((r) => [r.cd, { realFl: r.realFl, gapFl: r.gapFl, actualCostRate: r.actualCostRate, laborRate: r.laborRate }]));

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + Math.round(n).toLocaleString();
// 小文字化＋空白除去＋カタカナ→ひらがな統一（かな揺れ吸収）
const norm = (s: string) => s.toLowerCase().replace(/[\s　]/g, "").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

// 指標ワード → 全店ランキング（FW＋全分析インデックス由来・cdキー）
type Metric = {
  id: string; keys: string[]; label: string; dir: "high" | "low"; unit?: string;
  val: (cd: string) => number | null; fmt: (v: number) => string;
  bad?: (v: number) => boolean; // 要注意ハイライト
};
function bandShare(s: FwSnapshot, k: keyof FwSnapshot["bands"]): number | null {
  const b = s.bands; if (!b) return null;
  const t = b.lunch + b.idle + b.dinner + b.late; if (t <= 0) return null;
  return (b[k] / t) * 100;
}
const snapOf = (cd: string): FwSnapshot | null => FW_SNAPSHOTS[cd] ?? null;
const sv = (cd: string, f: (s: FwSnapshot) => number | null) => { const s = snapOf(cd); return s ? f(s) : null; };
const signMan = (v: number) => (v >= 0 ? "+" : "−") + man(Math.abs(v));
const METRICS: Metric[] = [
  // FWスナップショット
  { id: "cost", keys: ["原価率", "原価", "げんか", "cost"], label: "原価率が高い店", dir: "high", unit: "%", val: (cd) => sv(cd, (s) => s.costRate), fmt: (v) => v.toFixed(1) + "%", bad: (v) => v >= 31 },
  { id: "margin", keys: ["粗利率", "粗利", "あらり", "利益率"], label: "粗利率が高い店", dir: "high", unit: "%", val: (cd) => sv(cd, (s) => 100 - s.costRate), fmt: (v) => v.toFixed(1) + "%" },
  { id: "yoyS", keys: ["前年割れ", "前年", "昨対", "売上前年", "成長", "成長率", "伸び", "yoy"], label: "売上が前年割れの店", dir: "low", unit: "%", val: (cd) => sv(cd, (s) => s.yoySales), fmt: (v) => v.toFixed(1) + "%", bad: (v) => v < 100 },
  { id: "yoyK", keys: ["客数前年", "客数割れ", "客数減", "客数成長"], label: "客数が前年割れの店", dir: "low", unit: "%", val: (cd) => sv(cd, (s) => s.yoyKyaku), fmt: (v) => v.toFixed(1) + "%", bad: (v) => v < 100 },
  { id: "sales", keys: ["売上", "うりあげ", "規模", "月商", "sales"], label: "売上が大きい店", dir: "high", val: (cd) => sv(cd, (s) => s.salesTaxIncl), fmt: (v) => man(v) },
  { id: "kyaku", keys: ["客数", "きゃくすう", "来客"], label: "客数が多い店", dir: "high", unit: "人", val: (cd) => sv(cd, (s) => s.kyaku), fmt: (v) => v.toLocaleString() + "人" },
  { id: "tanka", keys: ["客単価", "単価", "たんか"], label: "客単価が高い店", dir: "high", val: (cd) => sv(cd, (s) => s.kyakutanka), fmt: (v) => yen(v) },
  { id: "late", keys: ["深夜", "夜", "late", "22時"], label: "深夜帯の比率が高い店", dir: "high", unit: "%", val: (cd) => sv(cd, (s) => bandShare(s, "late")), fmt: (v) => v.toFixed(0) + "%" },
  { id: "lunch", keys: ["ランチ帯", "昼帯", "lunch"], label: "ランチ帯の比率が高い店", dir: "high", unit: "%", val: (cd) => sv(cd, (s) => bandShare(s, "lunch")), fmt: (v) => v.toFixed(0) + "%" },
  // スコアカード
  { id: "score", keys: ["偏差値", "スコア", "総合スコア", "総合偏差値", "ランキング", "score"], label: "総合偏差値（スコア）が高い店", dir: "high", val: (cd) => SCORE_BY_CD[cd]?.comp ?? null, fmt: (v) => v.toFixed(1) },
  { id: "momUp", keys: ["改善", "勢い", "上昇", "月次改善", "伸びている"], label: "月次スコアが改善した店", dir: "high", val: (cd) => MOM_BY_CD[cd]?.delta ?? null, fmt: (v) => (v >= 0 ? "▲" : "▼") + Math.abs(v).toFixed(1), bad: (v) => v < 0 },
  { id: "momDown", keys: ["悪化", "失速", "下降", "月次悪化", "落ちている"], label: "月次スコアが悪化した店", dir: "low", val: (cd) => MOM_BY_CD[cd]?.delta ?? null, fmt: (v) => (v >= 0 ? "▲" : "▼") + Math.abs(v).toFixed(1), bad: (v) => v < 0 },
  // 前年差分解
  { id: "ds", keys: ["売上前年差", "前年差", "増減額", "前年差分解"], label: "売上前年差が大きい店", dir: "high", val: (cd) => YOY_BY_CD[cd]?.dS ?? null, fmt: signMan, bad: (v) => v < 0 },
  { id: "tfac", keys: ["客単価要因", "単価要因", "単価低下"], label: "客単価要因がマイナス（単価低下）の店", dir: "low", val: (cd) => YOY_BY_CD[cd]?.tFactor ?? null, fmt: signMan, bad: (v) => v < 0 },
  { id: "kfac", keys: ["客数要因", "集客要因"], label: "客数要因がマイナス（集客減）の店", dir: "low", val: (cd) => YOY_BY_CD[cd]?.kFactor ?? null, fmt: signMan, bad: (v) => v < 0 },
  // カテゴリ構成
  { id: "enk", keys: ["宴会", "えんかい", "コース"], label: "宴会構成が高い店", dir: "high", unit: "%", val: (cd) => CAT_BY_CD[cd]?.share.enkai ?? null, fmt: (v) => v.toFixed(0) + "%" },
  { id: "nomi", keys: ["飲み放題", "飲放", "のみほうだい"], label: "飲み放題構成が高い店", dir: "high", unit: "%", val: (cd) => CAT_BY_CD[cd]?.share.nomihodai ?? null, fmt: (v) => v.toFixed(0) + "%" },
  { id: "tabe", keys: ["食べ放題", "食放", "たべほうだい"], label: "食べ放題構成が高い店", dir: "high", unit: "%", val: (cd) => CAT_BY_CD[cd]?.share.tabehodai ?? null, fmt: (v) => v.toFixed(0) + "%" },
  { id: "lunchcat", keys: ["ランチ構成", "ランチ比率", "昼構成"], label: "ランチ構成が高い店", dir: "high", unit: "%", val: (cd) => CAT_BY_CD[cd]?.share.lunch ?? null, fmt: (v) => v.toFixed(0) + "%" },
];
const ROI_KEYS = ["roi", "クーポンroi", "販促roi", "赤字", "止めるべき", "クーポン赤字", "販促赤字", "損"];
const DOW_KEYS = ["弱い曜日", "曜日", "閑散", "弱曜日", "打ち所"];
const ZENSHA_KEYS = ["全社", "ぜんしゃ", "サマリー", "全体", "まとめ"];
// しきい値パース（例: 偏差値60以上 / 原価率32%以上 / 前年95未満）
function parseThreshold(q: string): { num: number; cmp: "ge" | "le" | "gt" | "lt" } | null {
  const m = q.match(/(\d+(?:\.\d+)?)/); if (!m) return null;
  const num = parseFloat(m[1]);
  const cmp = /以上|≥|＞=|>=/.test(q) ? "ge" : /超|より上|＞|>/.test(q) ? "gt" : /以下|≤|＜=|<=/.test(q) ? "le" : /未満|より下|＜|</.test(q) ? "lt" : null;
  return cmp ? { num, cmp } : { num, cmp: "ge" }; // 比較語なし＝以上
}
const passThreshold = (v: number, t: { num: number; cmp: string }) => t.cmp === "ge" ? v >= t.num : t.cmp === "le" ? v <= t.num : t.cmp === "gt" ? v > t.num : v < t.num;
const CMP_LABEL: Record<string, string> = { ge: "以上", le: "以下", gt: "超", lt: "未満" };

// キーワード一致スコア：完全一致＞「入力がキーを含む」＞「キーが入力を含む（部分）」
function matchScore(keys: string[], nt: string): number {
  let best = 0;
  for (const k of keys) {
    const nk = norm(k);
    if (nk === nt) best = Math.max(best, 10000 + nk.length);
    else if (nt.includes(nk)) best = Math.max(best, 1000 + nk.length);
    else if (nk.includes(nt)) best = Math.max(best, nk.length);
  }
  return best;
}
function bestMetric(nt: string): Metric | null {
  let md: Metric | null = null, sc = 0;
  for (const m of METRICS) { const s = matchScore(m.keys, nt); if (s > sc) { sc = s; md = m; } }
  return md;
}

// ===== 複合条件（AND）検索 =====
type Pred = { id: string; keys: string[]; label: string; test: (cd: string) => boolean };
const PREDICATES: Pred[] = [
  { id: "decline", keys: ["前年割れ", "前年割", "割れ", "前年マイナス", "前年割れ店"], label: "前年割れ", test: (cd) => { const s = snapOf(cd); return !!s && s.yoySales != null && s.yoySales < 100; } },
  { id: "grow", keys: ["前年超", "前年プラス", "成長中", "伸びている店"], label: "前年超", test: (cd) => { const s = snapOf(cd); return !!s && s.yoySales != null && s.yoySales >= 100; } },
  { id: "new", keys: ["新店", "再開", "非連続"], label: "新店・非連続", test: (cd) => !!SCORE_BY_CD[cd]?.disc },
  { id: "ini", keys: ["イニシエート", "主要店", "ini"], label: "イニシエート", test: (cd) => !!FW_STORE_BY_CD[cd]?.ini },
  { id: "group", keys: ["グループ店", "グループ会社"], label: "グループ店", test: (cd) => !FW_STORE_BY_CD[cd]?.ini },
];
type Thr = { num: number; cmp: "ge" | "le" | "gt" | "lt" };
type Cond =
  | { kind: "metric"; m: Metric; thr?: Thr; neg: boolean }
  | { kind: "catType"; t: CmType; neg: boolean }
  | { kind: "pred"; p: Pred; neg: boolean };
function resolveToken(tok: string): Cond | null {
  let t = tok.trim(); if (!t) return null;
  let neg = false;
  if (/^(非|[!！]|not)/i.test(t)) { neg = true; t = t.replace(/^(非|[!！]|not)/i, ""); }
  if (/(でない|じゃない|以外)$/.test(t)) { neg = true; t = t.replace(/(でない|じゃない|以外)$/, ""); }
  const nt = norm(t); if (!nt) return null;
  for (const p of PREDICATES) if (p.keys.some((k) => norm(k) === nt || nt.includes(norm(k)))) return { kind: "pred", p, neg };
  if (nt.includes("型")) { const ct = CM_TYPES.find((x) => norm(x).includes(nt) || nt.includes(norm(x))); if (ct) return { kind: "catType", t: ct, neg }; }
  const md = bestMetric(nt);
  if (md) { const th = parseThreshold(t); return { kind: "metric", m: md, thr: th ?? undefined, neg }; }
  return null;
}
function condLabel(c: Cond): string {
  const n = c.neg ? "非" : "";
  if (c.kind === "pred") return n + c.p.label;
  if (c.kind === "catType") return n + c.t;
  const base = c.m.label.replace(/が高い店|の店/, "");
  return n + (c.thr ? `${base}${c.thr.num}${c.m.unit ?? ""}${CMP_LABEL[c.thr.cmp]}` : base);
}
function condPass(c: Cond, cd: string): boolean {
  let ok: boolean;
  if (c.kind === "pred") ok = c.p.test(cd);
  else if (c.kind === "catType") ok = CAT_BY_CD[cd]?.type === c.t;
  else { const v = c.m.val(cd); ok = v != null && (!c.thr || passThreshold(v, c.thr)); }
  return c.neg ? !ok : ok;
}
// 編集距離（曖昧一致・店名用）
function editDist(a: string, b: string): number {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0]; dp[0] = j;
    for (let i = 1; i <= m; i++) { const t = dp[i]; dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return dp[m];
}

const STORE_IDX = FW_STORES.map((s) => ({ cd: s.cd, name: s.name, ini: s.ini, snap: FW_SNAPSHOTS[s.cd] ?? null, key: norm(s.name) }));
// 稼働店（売上・客数が実在する店）だけをランキング対象に。休止・区画・前年データ無（売上¥0）を除外して、
// 「前年割れ」「客単価低い順」などのランキングが死に店で埋まるのを防ぐ（店舗カルテと同じ salesPretax>0 の考え方）。
const ACTIVE_CD = new Set(STORE_IDX.filter((s) => s.snap && s.snap.salesTaxIncl > 0 && s.snap.kyaku > 0).map((s) => s.cd));
const isActive = (cd: string) => ACTIVE_CD.has(cd);
const PROMO_MONTH = latestPromoMonth();
const PROMO_MLABEL = parseInt(PROMO_MONTH.slice(5), 10) + "月";

// 原価率ドリルダウン：ABC（カテゴリ別・税抜）から、店の原価率をカテゴリ別に分解
const CAT_LABEL: Record<string, string> = { arakaruto: "アラカルト", lunch: "ランチ", enkai: "宴会・コース", tabehodai: "食べ放題", nomihodai: "飲み放題" };
type CatRow = { uriage: number; genkaritsu: number };
const ABC_BY_NAME: Record<string, Record<string, CatRow[]>> = Object.fromEntries(Object.entries(ABC_REAL).map(([k, v]) => [norm(k), v as unknown as Record<string, CatRow[]>]));
type CostCat = { key: string; label: string; u: number; genka: number; share: number; contrib: number };
function costBreakdown(name: string): { cats: CostCat[]; blended: number } | null {
  const sy = ABC_BY_NAME[norm(name)]; if (!sy) return null;
  const cats: CostCat[] = Object.keys(CAT_LABEL).map((key) => {
    const rows = (sy[key] ?? []).filter((r) => r.uriage > 0);
    const u = rows.reduce((s, r) => s + r.uriage, 0);
    const cost = rows.reduce((s, r) => s + r.uriage * (r.genkaritsu / 100), 0);
    return { key, label: CAT_LABEL[key], u, genka: u > 0 ? (cost / u) * 100 : 0, share: 0, contrib: 0 };
  }).filter((c) => c.u > 0);
  const total = cats.reduce((s, c) => s + c.u, 0); if (total <= 0) return null;
  for (const c of cats) { c.share = (c.u / total) * 100; c.contrib = (c.share / 100) * c.genka; }
  cats.sort((a, b) => b.contrib - a.contrib);
  return { cats, blended: cats.reduce((s, c) => s + c.contrib, 0) };
}

// ドロワーからのジャンプ先（focusStore を消費するページのみ）
const JUMPS: { k: string; t: string; icon: string }[] = [
  { k: "dossier", t: "店舗カルテ", icon: "ClipboardList" },
  { k: "abc", t: "ABC分析", icon: "BarChart3" },
  { k: "neighbor", t: "近隣比較", icon: "Scale" },
  { k: "coupon", t: "媒体クーポン", icon: "Ticket" },
];
const NAV_ITEMS = NAV.filter((n): n is Extract<(typeof NAV)[number], { k: string }> => "k" in n && !("soon" in n && n.soon) && !("ext" in n && n.ext));
// 分析ページへのジャンプ（店舗引き継ぎはしないがそのページを開く）
const ANALYSIS_JUMPS: { k: string; t: string; icon: string }[] = [
  { k: "scorecard", t: "全店スコアカード", icon: "Gauge" },
  { k: "yoybreak", t: "前年差分解", icon: "SplitSquareHorizontal" },
  { k: "heatmap", t: "稼働ヒートマップ", icon: "CalendarClock" },
  { k: "catmix", t: "カテゴリミックス", icon: "PieChart" },
  { k: "trend", t: "店舗トレンド", icon: "Activity" },
  { k: "portfolio", t: "店舗ポートフォリオ", icon: "Target" },
];

type Row =
  | { kind: "page"; key: string; label: string; icon: string; run: () => void }
  | { kind: "store"; cd: string; label: string; sub: string; run: () => void }
  | { kind: "metricStore"; cd: string; label: string; valText: string; bad: boolean; run: () => void }
  | { kind: "answer"; label: string; valText: string; icon: string; bad?: boolean; run: () => void };

export default function Spotlight() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [detail, setDetail] = useState<string | null>(null); // cd of opened store
  const [recent, setRecent] = useState<string[]>([]);
  const [pins, setPins] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const coupons = useStore((s) => s.collections.couponPromo) as CP[] | undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);     // ダイアログ本体（詳細ビューでは入力欄が無いのでここへフォーカス）
  const restoreRef = useRef<HTMLElement | null>(null); // 開く直前のフォーカス要素（閉じたら戻す）
  const launchRef = useRef<HTMLButtonElement | null>(null); // 検索ボタン（開くと自身がアンマウントされるため、閉じたらここへ復帰）
  const MAX_CMP = 4;

  useEffect(() => {
    const load = (k: string) => { try { const r = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(r) ? r.filter((c) => typeof c === "string" && FW_STORE_BY_CD[c]) : []; } catch { return []; } };
    setRecent(load("spot-recent").slice(0, 8));
    setPins(load("spot-pins").slice(0, 12));
    setCompare(load("spot-compare").slice(0, MAX_CMP));
  }, []);
  const persist = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const togglePin = (cd: string) => setPins((p) => { const next = p.includes(cd) ? p.filter((x) => x !== cd) : [cd, ...p].slice(0, 12); persist("spot-pins", next); return next; });
  const toggleCompare = (cd: string) => setCompare((p) => { const next = p.includes(cd) ? p.filter((x) => x !== cd) : (p.length >= MAX_CMP ? p : [...p, cd]); persist("spot-compare", next); return next; });
  const clearCompare = () => { setCompare([]); persist("spot-compare", []); setShowCompare(false); };

  // 店舗を開く＝最近見た店に記録＋詳細表示。direct=店名クリック等で一覧を介さず直接開いた場合（Escで即閉じる）
  const directRef = useRef(false);
  const openStore = (cd: string, direct = false) => {
    setRecent((prev) => { const next = [cd, ...prev.filter((x) => x !== cd)].slice(0, 8); persist("spot-recent", next); return next; });
    setShowCompare(false);
    directRef.current = direct;
    setDetail(cd);
  };

  // ⌘K / Ctrl+K・「/」で開閉、外部イベントでも開く（特定店を開く spotlight:store にも対応）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => { if (!o) { setDetail(null); setQ(""); } return !o; }); return; }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
        if (!typing) { e.preventDefault(); setDetail(null); setQ(""); setOpen(true); }
      }
    };
    const onOpen = () => { setDetail(null); setQ(""); setOpen(true); };
    // 他の検索UI（ダッシュボードの横断検索など）から条件を引き継いで開く
    const onQuery = (e: Event) => { const s = (e as CustomEvent<string>).detail; setDetail(null); setQ(typeof s === "string" ? s : ""); setOpen(true); };
    const onStore = (e: Event) => { const cd = (e as CustomEvent<string>).detail; if (cd) { openStore(cd, true); setOpen(true); } };
    window.addEventListener("keydown", onKey);
    window.addEventListener("spotlight:open", onOpen);
    window.addEventListener("spotlight:query", onQuery as EventListener);
    window.addEventListener("spotlight:store", onStore as EventListener);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("spotlight:open", onOpen); window.removeEventListener("spotlight:query", onQuery as EventListener); window.removeEventListener("spotlight:store", onStore as EventListener); };
  }, []);

  // フォーカス制御：開いたらダイアログへフォーカスを移し（Escが要素onKeyDownに届くように）、
  // 閉じたら開く直前の要素（店名ボタン等）へ復帰。アクセシビリティ（キーボード操作）の要。
  useEffect(() => {
    if (open) {
      setSel(0);
      if (!restoreRef.current) {
        const ae = document.activeElement as HTMLElement | null;
        restoreRef.current = ae && ae !== document.body ? ae : null;
      }
      const t = setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
        else spotRef.current?.focus();
      }, 30);
      return () => clearTimeout(t);
    }
    // 復帰先：開く直前の要素。検索ボタン起動時は自身がアンマウントされ捕捉できないため、再表示された検索ボタンへ戻す
    const el = restoreRef.current || launchRef.current; restoreRef.current = null;
    if (el && typeof el.focus === "function") { const t = setTimeout(() => el.focus(), 0); return () => clearTimeout(t); }
  }, [open]);

  // ビュー切替（一覧⇄詳細⇄比較）でも、入力欄が無い側ではダイアログ本体へフォーカスを移す
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
      else spotRef.current?.focus();
    }, 30);
    return () => clearTimeout(t);
  }, [detail, showCompare, open]);

  const go = (k: string, cd?: string) => {
    if (cd) { const s = FW_STORE_BY_CD[cd]; if (s) useStore.getState().setFocusStore(s.name); }
    if (typeof location !== "undefined") location.hash = k;
    setOpen(false);
  };

  // 検索結果（ページ／指標ランキング／販促ROI／店舗）
  const { rows, secTitle } = useMemo(() => {
    const query = q.trim();
    const nq = norm(query);
    const out: Row[] = [];
    let title: string | null = null;

    // ページ
    if (query) {
      for (const n of NAV_ITEMS) {
        if (n.t.includes(query) || norm(n.t).includes(nq)) out.push({ kind: "page", key: n.k, label: n.t, icon: n.icon, run: () => go(n.k) });
      }
    }
    // 並び順オーバーライド（低い順／高い順 など）
    const orderOverride: "high" | "low" | null = /低い順|安い順|少ない順|小さい順|昇順|弱い順|ワースト/.test(query) ? "low" : /高い順|多い順|大きい順|降順|強い順|上位|ベスト/.test(query) ? "high" : null;
    const orderStrip = (s: string) => s.replace(/(低い順|安い順|少ない順|小さい順|昇順|弱い順|ワースト|高い順|多い順|大きい順|降順|強い順|上位|ベスト)/g, "").trim();
    // 複合条件：OR（or／または／／／｜）でグループ分け、各グループ内はAND
    const orGroups = orderStrip(query).split(/\s*(?:\bor\b|または|又は|[／｜|])\s*/i).map((g) => g.trim()).filter(Boolean);
    const groups: Cond[][] = orGroups.map((g) => g.split(/[\s　,、・＋&＆]+|かつ|and/i).map((t) => t.trim()).filter(Boolean).map(resolveToken).filter((c): c is Cond => !!c));
    const validGroups = groups.filter((g) => g.length > 0);
    const flatConds = validGroups.flat();
    const isOr = validGroups.length > 1;
    const compound = flatConds.length >= 2 && (isOr || validGroups.some((g) => g.length >= 2));

    // 店舗タイプ（カテゴリミックス）：「型」を含む時のみ（宴会型／飲み放題型 など）
    const typeMatch = !compound && nq && nq.includes("型") ? (CM_TYPES.find((t) => norm(t).includes(nq) || nq.includes(norm(t))) ?? null) : null;
    // 指標ランキング（しきい値対応）：完全一致優先で指標を採用（並び順語は除去）
    const metricDef: Metric | null = !compound && nq ? bestMetric(norm(orderStrip(query))) : null;
    const thr = metricDef ? parseThreshold(orderStrip(query)) : null;

    if (compound) {
      const sortCond = flatConds.find((c) => c.kind === "metric") as Extract<Cond, { kind: "metric" }> | undefined;
      const sm = sortCond?.m ?? null;
      const dir = orderOverride ?? sm?.dir ?? "high";
      // いずれかのグループ（OR）の全条件（AND）を満たす
      const list = STORE_IDX.filter((s) => isActive(s.cd) && validGroups.some((g) => g.every((c) => condPass(c, s.cd))))
        .map((s) => ({ s, v: sm ? sm.val(s.cd) : (SCORE_BY_CD[s.cd]?.comp ?? null) }))
        .filter((x) => !sm || x.v != null)
        .sort((a, b) => { const av = a.v ?? -Infinity, bv = b.v ?? -Infinity; return dir === "low" ? av - bv : bv - av; })
        .slice(0, 20);
      for (const { s, v } of list) {
        const valText = sm && v != null ? sm.fmt(v) : (SCORE_BY_CD[s.cd] ? `偏差値 ${SCORE_BY_CD[s.cd].comp.toFixed(0)}` : "");
        out.push({ kind: "metricStore", cd: s.cd, label: s.name, valText, bad: false, run: () => openStore(s.cd) });
      }
      const label = validGroups.map((g) => g.map(condLabel).join(" ＋ ")).join(" ／ ");
      title = `🔗 ${label}${orderOverride ? `（${orderOverride === "low" ? "低い順" : "高い順"}）` : ""}（${list.length}店該当）`;
    }
    else if (typeMatch) {
      const list = Object.values(CAT_BY_CD).filter((c) => c.type === typeMatch).sort((a, b) => b.nonAlaShare - a.nonAlaShare).slice(0, 12);
      for (const c of list) { const cd = c.cd as string; out.push({ kind: "metricStore", cd, label: c.name, valText: `非アラカルト ${c.nonAlaShare.toFixed(0)}%`, bad: false, run: () => openStore(cd) }); }
      title = `🧩 ${typeMatch}の店（非アラカルト比率が高い順）`;
    } else if (metricDef) {
      const md = metricDef;
      let ranked = STORE_IDX
        .filter((s) => isActive(s.cd))
        .map((s) => ({ s, v: md.val(s.cd) }))
        .filter((x): x is { s: typeof STORE_IDX[number]; v: number } => x.v != null);
      if (thr) ranked = ranked.filter((x) => passThreshold(x.v, thr));
      const mdir = orderOverride ?? md.dir;
      ranked = ranked.sort((a, b) => (mdir === "high" ? b.v - a.v : a.v - b.v)).slice(0, thr ? 20 : 8);
      for (const { s, v } of ranked) out.push({ kind: "metricStore", cd: s.cd, label: s.name, valText: md.fmt(v), bad: md.bad?.(v) ?? false, run: () => openStore(s.cd) });
      const mbase = md.label.replace(/が(高い|大きい|多い)店|の店/, "");
      title = thr
        ? `📊 ${mbase}が ${thr.num}${md.unit ?? ""}${CMP_LABEL[thr.cmp]}（${ranked.length}店・${mdir === "low" ? "低い順" : "高い順"}）`
        : `📊 ${mbase}（全社・${mdir === "low" ? "低い順" : "高い順"}）`;
    }
    // 全社サマリー（答えを直接表示）
    else if (nq && ZENSHA_KEYS.some((k) => norm(k).includes(nq) || nq.includes(norm(k)))) {
      const yt = Object.values(YOY_BY_CD).reduce((a, r) => ({ dS: a.dS + r.dS, k: a.k + r.kFactor, t: a.t + r.tFactor }), { dS: 0, k: 0, t: 0 });
      const dowAll = [...Object.values(SUGG_BY_CD)].sort((a, b) => a.ratio - b.ratio)[0];
      const scores = Object.entries(SCORE_BY_CD).map(([cd, v]) => ({ cd, ...v })).sort((a, b) => b.comp - a.comp);
      const top = scores[0], bot = scores[scores.length - 1];
      out.push({ kind: "answer", icon: "SplitSquareHorizontal", label: `売上前年差（全社）：客数要因 ${signMan(yt.k)}／客単価要因 ${signMan(yt.t)}`, valText: signMan(yt.dS), bad: yt.dS < 0, run: () => go("yoybreak") });
      if (dowAll) out.push({ kind: "answer", icon: "CalendarClock", label: `最も弱い曜日が顕著：${dowAll.nm.replace(/[\s　]/g, " ")}`, valText: `${dowAll.worstJp}曜 ${Math.round(dowAll.ratio * 100)}%`, bad: true, run: () => go("heatmap") });
      if (top) out.push({ kind: "answer", icon: "Gauge", label: `スコア最高：${FW_STORE_BY_CD[top.cd]?.name ?? top.cd}`, valText: top.comp.toFixed(1), run: () => openStore(top.cd) });
      if (bot) out.push({ kind: "answer", icon: "Gauge", label: `スコア最低：${FW_STORE_BY_CD[bot.cd]?.name ?? bot.cd}`, valText: bot.comp.toFixed(1), bad: true, run: () => openStore(bot.cd) });
      title = "🏢 全社サマリー（クリックで各分析へ）";
    }
    // 弱い曜日（打ち所）
    else if (nq && DOW_KEYS.some((k) => norm(k).includes(nq) || nq.includes(norm(k)))) {
      const list = [...Object.values(SUGG_BY_CD)].filter((s) => s.ratio <= 0.9).sort((a, b) => a.ratio - b.ratio).slice(0, 12);
      for (const s of list) out.push({ kind: "metricStore", cd: s.cd, label: s.nm, valText: `${s.worstJp}曜 ${Math.round(s.ratio * 100)}%`, bad: true, run: () => openStore(s.cd) });
      if (list.length) title = "🗓️ 弱い曜日が顕著な店（店平均比が低い順）";
    }
    // 販促ROI（赤字・止めるべき）
    else if (nq && ROI_KEYS.some((k) => norm(k).includes(nq) || nq.includes(norm(k)))) {
      const list = (coupons ?? []).map((r) => {
        const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
        const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
        const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI, discountMediaOrNull(r.cd, PROMO_MONTH));
        return { cd: r.cd, res };
      }).filter((x) => x.res && x.res.state !== "good").sort((a, b) => a.res!.roiVal - b.res!.roiVal).slice(0, 8);
      for (const { cd, res } of list) out.push({ kind: "metricStore", cd, label: FW_STORE_BY_CD[cd]?.name ?? cd, valText: `${res!.state === "stop" ? "止めるべき " : ""}${res!.roiVal >= 0 ? "+" : "−"}${man(Math.abs(res!.roiVal))}/月`, bad: true, run: () => openStore(cd) });
      if (list.length) title = `🎫 販促ROIが赤字・止めるべき（${PROMO_MLABEL}・損失が大きい順）`;
    }
    // 店舗（部分一致＋曖昧一致）
    if (nq) {
      const seen = new Set<string>();
      let hits = STORE_IDX.filter((s) => s.key.includes(nq) || s.cd.includes(nq))
        .sort((a, b) => (a.ini === b.ini ? (a.snap ? -1 : 1) - (b.snap ? -1 : 1) : a.ini ? -1 : 1))
        .slice(0, 8);
      hits.forEach((s) => seen.add(s.cd));
      // 曖昧一致（タイプミス耐性）：部分一致が少ない時だけ、編集距離で補完
      if (hits.length < 6 && nq.length >= 2 && !compound && !metricDef && !typeMatch) {
        const thresh = nq.length <= 3 ? 1 : 2;
        const fuzzy: { s: typeof STORE_IDX[number]; d: number }[] = [];
        for (const s of STORE_IDX) {
          if (seen.has(s.cd)) continue;
          const key = s.key; let best = 99;
          for (let L = Math.max(1, nq.length - 1); L <= nq.length + 1; L++)
            for (let i = 0; i + L <= key.length; i++) { const d = editDist(nq, key.slice(i, i + L)); if (d < best) best = d; if (best === 0) break; }
          if (best <= thresh) fuzzy.push({ s, d: best });
        }
        fuzzy.sort((a, b) => a.d - b.d || (a.s.ini ? -1 : 1) - (b.s.ini ? -1 : 1));
        hits = hits.concat(fuzzy.slice(0, 6).map((f) => f.s));
      }
      for (const s of hits) {
        const sc = SCORE_BY_CD[s.cd]; const ct = CAT_BY_CD[s.cd];
        const sub = s.snap
          ? `${sc ? `偏差値 ${sc.comp.toFixed(0)}・` : ""}売上 ${man(s.snap.salesTaxIncl)}・前年 ${s.snap.yoySales != null ? s.snap.yoySales.toFixed(0) + "%" : "—"}${ct ? `・${ct.type}` : ""}`
          : `cd ${s.cd}・FW詳細データなし`;
        out.push({ kind: "store", cd: s.cd, label: s.name + (s.ini ? "" : "（グループ）"), sub, run: () => openStore(s.cd) });
      }
    }
    return { rows: out, secTitle: title };
  }, [q, coupons]);

  useEffect(() => { setSel(0); }, [q]);

  // 検索結果（店舗行）のCSV出力
  const exportResults = () => {
    const items = rows.filter((r) => r.kind === "store" || r.kind === "metricStore") as Extract<Row, { kind: "store" } | { kind: "metricStore" }>[];
    if (!items.length) return;
    const head = ["店名", "検索値", "総合偏差値", "前年比売上%", "原価率%", "カテゴリ型"];
    const body = items.map((r) => {
      const s = FW_SNAPSHOTS[r.cd], sc = SCORE_BY_CD[r.cd], ct = CAT_BY_CD[r.cd];
      return [FW_STORE_BY_CD[r.cd]?.name?.replace(/[\s　]/g, " ") ?? r.cd, r.kind === "metricStore" ? r.valText : "", sc ? sc.comp.toFixed(1) : "", s?.yoySales != null ? s.yoySales.toFixed(1) : "", s?.costRate != null ? s.costRate.toFixed(1) : "", ct?.type ?? ""];
    });
    downloadCsv(`検索結果_${todayTag()}`, [head, ...body]);
  };
  const resultCount = rows.filter((r) => r.kind === "store" || r.kind === "metricStore").length;

  // 「気になる数字」自動検知（共有ロジック）
  const insights = useMemo(() => computeInsights(coupons ?? []), [coupons]);
  const hasInsights = insights.some((g) => g.items.length > 0);
  const recentStores = recent.map((cd) => FW_STORE_BY_CD[cd]).filter(Boolean).slice(0, 6);

  if (!open) {
    return (
      <button ref={launchRef} className="spot-launch" onClick={() => { setQ(""); setOpen(true); }} aria-label="横断検索を開く" title="横断検索（⌘K）">
        <Icon name="Search" size={15} /><span className="spot-launch-t">検索</span><kbd>⌘K</kbd>
      </button>
    );
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); if (showCompare) setShowCompare(false); else if (detail && !directRef.current) setDetail(null); else setOpen(false); return; }
    // フォーカストラップ：Tab がダイアログ外へ出ないよう端で巡回させる
    if (e.key === "Tab") {
      const root = spotRef.current; if (!root) return;
      const f = Array.from(root.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
      )).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], act = document.activeElement as HTMLElement;
      if (e.shiftKey && (act === first || act === root)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (detail || showCompare) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((i) => Math.min(i + 1, rows.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); rows[sel]?.run(); }
  };

  const snap = detail ? FW_SNAPSHOTS[detail] : null;
  const dStore = detail ? FW_STORE_BY_CD[detail] : null;
  // 販促ROI（既定前提での試算・媒体費は店別実額を反映）
  const cpRow = detail ? coupons?.find((c) => c.cd === detail) : undefined;
  const roi = (() => {
    if (!detail) return null;
    const uses = FW_PROMO[detail]?.months?.[PROMO_MONTH]?.cq ?? cpRow?.counts?.[PROMO_MONTH] ?? 0;
    const kt = cpRow?.kyakutanka ?? snap?.kyakutanka ?? 0;
    const discS = FW_PROMO_RCPT[detail]?.months?.[PROMO_MONTH]?.discS ?? 0;
    return computeRoi(uses * kt, discS, snap?.costRate, cpRow?.mediaFees, DEFAULT_ROI, discountMediaOrNull(detail, PROMO_MONTH));
  })();

  return (
    <div className="spot-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="spot" role="dialog" aria-modal="true" aria-label="店舗360°・横断検索" tabIndex={-1} ref={spotRef} onKeyDown={onKeyDown}>
        {!detail && !showCompare && (
          <>
            <div className="spot-in">
              <Icon name="Search" size={18} />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="店名・指標・しきい値で横断検索（例: 歌舞伎 / 偏差値60以上 / 客単価要因 / 宴会型 / 弱い曜日 / 全社）" />
              <kbd>ESC</kbd>
            </div>
            {compare.length > 0 && (
              <div className="spot-cmptray">
                <span className="spot-cmptray-l">⚖️ 比較トレイ</span>
                {compare.map((cd) => <span key={cd} className="spot-cmptray-chip">{(FW_STORE_BY_CD[cd]?.name ?? cd).replace(/[\s　]/g, " ")}<button onClick={() => toggleCompare(cd)} aria-label="外す">×</button></span>)}
                <button className="spot-cmptray-go" disabled={compare.length < 2} onClick={() => { setDetail(null); setShowCompare(true); }}>比較を見る（{compare.length}）</button>
                <button className="spot-cmptray-clear" onClick={clearCompare}>クリア</button>
              </div>
            )}
            <div className="spot-body">
              {!q.trim() && (
                <div className="spot-hint">
                  {pins.length > 0 && (
                    <div className="spot-ins-wrap">
                      <div className="spot-hint-h">📌 ピン留め</div>
                      {pins.map((cd) => { const s = FW_STORE_BY_CD[cd]; if (!s) return null; const sc = SCORE_BY_CD[cd]; return (
                        <button key={"pin" + cd} className="spot-row spot-ins" onClick={() => openStore(cd)}>
                          <Icon name="Store" size={15} />
                          <span className="spot-row-l">{s.name}{s.ini ? "" : "（グループ）"}</span>
                          {sc && <span className="spot-row-v" style={{ color: sc.comp >= 60 ? "var(--ok)" : sc.comp <= 42 ? "var(--crit)" : undefined }}>偏差値 {sc.comp.toFixed(0)}</span>}
                        </button>
                      ); })}
                    </div>
                  )}
                  {recentStores.length > 0 && (
                    <div className="spot-ins-wrap" style={{ marginTop: pins.length ? 16 : 0 }}>
                      <div className="spot-hint-h">🕘 最近見た店</div>
                      {recentStores.map((s) => (
                        <button key={"rc" + s.cd} className="spot-row spot-ins" onClick={() => openStore(s.cd)}>
                          <Icon name="Store" size={15} />
                          <span className="spot-row-l">{s.name}{s.ini ? "" : "（グループ）"}</span>
                          <span className="spot-row-go">開く →</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {hasInsights && (
                    <div className="spot-ins-wrap">
                      <div className="spot-hint-h" style={{ marginTop: recentStores.length ? 16 : 0 }}>🔔 気になる数字（{PROMO_MLABEL}時点・自動検知）</div>
                      {insights.map((g) => (
                        <div key={g.key} className="spot-ins-grp">
                          <div className="spot-ins-cat">{g.title}</div>
                          {g.items.map((it, i) => (
                            <button key={it.cd + i} className="spot-row spot-ins" onClick={() => openStore(it.cd)}>
                              <span className={`spot-dot ${it.tier}`} />
                              <span className="spot-row-l">{it.name}</span>
                              <span className={`spot-row-v${it.tier === "crit" ? " bad" : ""}`}>{it.val}</span>
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="spot-hint-h" style={{ marginTop: (hasInsights || recentStores.length) ? 16 : 0 }}>指標・分析から探す</div>
                  <div className="spot-chips">
                    {["偏差値", "粗利率", "原価率", "前年割れ", "客単価要因", "宴会", "飲み放題", "弱い曜日", "改善", "悪化", "販促ROI", "全社"].map((c) => <button key={c} className="spot-chip" onClick={() => setQ(c)}>{c}</button>)}
                  </div>
                  <div className="spot-chips" style={{ marginTop: 6 }}>
                    {["宴会型 原価率28以上", "前年割れ 偏差値50未満", "宴会型 or 飲み放題型", "客単価 低い順", "偏差値60以上"].map((c) => <button key={c} className="spot-chip spot-chip-alt" onClick={() => setQ(c)}>{c}</button>)}
                  </div>
                  <div className="spot-hint-note"><b>AND</b>（宴会型 原価率28以上）・<b>OR</b>（宴会型 or 飲み放題型）・<b>並び順</b>（客単価 低い順）・<b>しきい値</b>・<b>非</b>で除外・<b>曖昧一致</b>（タイプミス可）。結果は<b>CSV出力</b>可。<b>⌘K</b>／<b>/</b>起動・<b>↑↓</b>移動・<b>Enter</b>開く。</div>
                </div>
              )}
              {q.trim() && rows.length === 0 && <div className="spot-empty">該当なし。店名や「原価率」「前年割れ」「粗利率」「販促ROI」などで検索してください。</div>}
              {secTitle && <div className="spot-sec">{secTitle}{resultCount > 0 && <button className="spot-sec-csv" onClick={exportResults} title="この検索結果をCSV出力"><Icon name="Download" size={12} />CSV</button>}</div>}
              {rows.map((r, i) => (
                <button key={r.kind + ("key" in r ? r.key : "cd" in r ? r.cd : r.label) + i} className={`spot-row${i === sel ? " on" : ""}`} onMouseMove={() => setSel(i)} onClick={() => r.run()}>
                  {r.kind === "page" && <><Icon name={r.icon} size={15} /><span className="spot-row-l">{r.label}</span><span className="spot-row-tag">ページ</span></>}
                  {r.kind === "store" && <><Icon name="Store" size={15} /><span className="spot-row-l">{r.label}<small>{r.sub}</small></span><span className="spot-row-go">開く →</span></>}
                  {r.kind === "metricStore" && <><Icon name="Store" size={15} /><span className="spot-row-l">{r.label}</span><span className={`spot-row-v${r.bad ? " bad" : ""}`}>{r.valText}</span></>}
                  {r.kind === "answer" && <><Icon name={r.icon} size={15} /><span className="spot-row-l">{r.label}</span><span className={`spot-row-v${r.bad ? " bad" : ""}`}>{r.valText}</span></>}
                </button>
              ))}
            </div>
          </>
        )}

        {detail && dStore && (
          <div className="spot-detail">
            <div className="spot-d-head">
              <button className="spot-back" onClick={() => setDetail(null)} aria-label="戻る"><Icon name="ArrowLeft" size={16} /></button>
              <div className="spot-d-title">{dStore.name}{dStore.ini && <span className="spot-ini">イニシエート</span>}</div>
              <div className="spot-d-sub">cd {dStore.cd}{snap ? `・${snap.period}` : ""}</div>
              <div className="spot-d-actions">
                <button className={`spot-act${pins.includes(dStore.cd) ? " on" : ""}`} onClick={() => togglePin(dStore.cd)} title="ピン留め">{pins.includes(dStore.cd) ? "📌 ピン中" : "📌 ピン"}</button>
                <button className={`spot-act${compare.includes(dStore.cd) ? " on" : ""}`} disabled={!compare.includes(dStore.cd) && compare.length >= MAX_CMP} onClick={() => toggleCompare(dStore.cd)} title="比較に追加">{compare.includes(dStore.cd) ? "⚖️ 比較中" : "⚖️ 比較に追加"}</button>
                {compare.length >= 2 && <button className="spot-act" onClick={() => { setDetail(null); setShowCompare(true); }}>比較を見る（{compare.length}）</button>}
              </div>
            </div>
            {snap ? (
              <>
                <div className="spot-kpis">
                  <div className="spot-kpi"><div className="k">売上（税込）</div><div className="v">{man(snap.salesTaxIncl)}</div></div>
                  <div className="spot-kpi"><div className="k">客数</div><div className="v">{snap.kyaku.toLocaleString()}</div></div>
                  <div className="spot-kpi"><div className="k">客単価</div><div className="v">{yen(snap.kyakutanka)}</div></div>
                  <div className="spot-kpi"><div className="k">原価率</div><div className="v" style={{ color: snap.costRate >= 31 ? "var(--crit)" : undefined }}>{snap.costRate.toFixed(1)}%</div></div>
                  <div className="spot-kpi"><div className="k">前年比（売上）</div><div className="v" style={{ color: snap.yoySales != null ? (snap.yoySales >= 100 ? "var(--ok)" : "var(--crit)") : undefined }}>{snap.yoySales != null ? snap.yoySales.toFixed(1) + "%" : "—"}</div></div>
                  <div className="spot-kpi"><div className="k">前年比（客数）</div><div className="v" style={{ color: snap.yoyKyaku != null ? (snap.yoyKyaku >= 100 ? "var(--ok)" : "var(--crit)") : undefined }}>{snap.yoyKyaku != null ? snap.yoyKyaku.toFixed(1) + "%" : "—"}</div></div>
                </div>
                {(() => {
                  const sc = SCORE_BY_CD[detail!]; const yo = YOY_BY_CD[detail!]; const ct = CAT_BY_CD[detail!]; const sg = SUGG_BY_CD[detail!]; const mo = MOM_BY_CD[detail!]; const ser = SERIES_BY_CD[detail!]; const rf = REALFL_BY_CD[detail!];
                  if (!sc && !yo && !ct && !sg && !rf) return null;
                  return (
                    <>
                      <div className="spot-d-sec">分析ダイジェスト</div>
                      <div className="spot-meta">
                        {sc && <div className="spot-meta-c">
                          <div className="spot-meta-k">総合偏差値{sc.disc ? "・★新店" : ""}</div>
                          <div className="spot-meta-v" style={{ color: sc.comp >= 60 ? "var(--ok)" : sc.comp <= 42 ? "var(--crit)" : undefined }}>{sc.comp.toFixed(1)}{mo && <span className={`spot-mom ${mo.delta >= 0.05 ? "up" : mo.delta <= -0.05 ? "down" : ""}`}>{mo.delta >= 0.05 ? "▲" : mo.delta <= -0.05 ? "▼" : "→"}{Math.abs(mo.delta).toFixed(1)}</span>}</div>
                          {sc.sw && <div className="spot-meta-s">強み {SC_METRIC_BY[sc.sw.best].short}／弱み {SC_METRIC_BY[sc.sw.worst].short}</div>}
                          {ser && <MiniSpark data={ser} />}
                        </div>}
                        {yo && <div className="spot-meta-c">
                          <div className="spot-meta-k">売上前年差</div>
                          <div className="spot-meta-v" style={{ color: yo.dS >= 0 ? "var(--ok)" : "var(--crit)" }}>{yo.dS >= 0 ? "▲" : "▼"}{signMan(yo.dS)}</div>
                          <div className="spot-meta-s">客数 {signMan(yo.kFactor)}／単価 {signMan(yo.tFactor)}</div>
                          <div className="spot-meta-s">{YOY_TYPE_LABEL[yoyType(yo)]}</div>
                        </div>}
                        {ct && <div className="spot-meta-c">
                          <div className="spot-meta-k">カテゴリ型</div>
                          <div className="spot-meta-v" style={{ fontSize: 15 }}>{ct.type}</div>
                          <div className="spot-meta-s">{CM_CATS.filter((c) => c !== "arakaruto" && ct.share[c] >= 1).sort((a, b) => ct.share[b] - ct.share[a]).slice(0, 3).map((c) => `${CM_CAT_JP[c]}${ct.share[c].toFixed(0)}%`).join("・") || "アラカルト中心"}</div>
                        </div>}
                        {sg && <div className="spot-meta-c">
                          <div className="spot-meta-k">弱い曜日</div>
                          <div className="spot-meta-v" style={{ color: sg.ratio <= 0.85 ? "var(--crit)" : undefined }}>{sg.worstJp}曜</div>
                          <div className="spot-meta-s">店平均比 {Math.round(sg.ratio * 100)}%{sg.thinBand ? `・薄い帯あり` : ""}</div>
                        </div>}
                        {rf && <div className="spot-meta-c">
                          <div className="spot-meta-k">実FL（目安）</div>
                          <div className="spot-meta-v" style={{ color: rf.realFl >= 65 ? "var(--crit)" : rf.realFl >= 60 ? "var(--warn)" : undefined }}>{rf.realFl.toFixed(1)}%</div>
                          <div className="spot-meta-s">実原価 {rf.actualCostRate.toFixed(1)}%＋人件費 {rf.laborRate.toFixed(1)}%</div>
                          <div className="spot-meta-s">理論比 {rf.gapFl >= 0 ? "+" : "−"}{Math.abs(rf.gapFl).toFixed(1)}pt<small style={{ opacity: 0.7 }}>・飲放の酒類仕入含む上振れ込み</small></div>
                        </div>}
                      </div>
                    </>
                  );
                })()}
                <div className="spot-d-sec">販促ROI（{PROMO_MLABEL}・既定前提の試算）</div>
                {roi ? (
                  <div className={`spot-roi spot-roi-${roi.state}`}>
                    <span className={`roi-pill roi-pill-${roi.state}`}>{ROI_LABEL[roi.state]}</span>
                    <span className="spot-roi-v" style={{ color: roi.roiVal >= 0 ? "var(--ok)" : "var(--crit)" }}>粗利ROI {roi.roiVal >= 0 ? "+" : "−"}{man(Math.abs(roi.roiVal))}/月</span>
                    <span className="spot-roi-sub">関与 {man(roi.C)}・原資 −{man(roi.genshiCost)}・媒体費 −{yen(roi.media)}{!roi.mediaSet && "(既定)"}</span>
                  </div>
                ) : (
                  <div className="spot-roi-none">{PROMO_MLABEL}はクーポン関与の実績なし</div>
                )}
                {(() => {
                  const cb = costBreakdown(dStore.name);
                  if (!cb) return null;
                  return (
                    <>
                      <div className="spot-d-sec">原価率の内訳（{ABC_PERIOD}・カテゴリ別・推定）</div>
                      <div className="spot-cost">
                        {cb.cats.map((c, i) => (
                          <div key={c.key} className="spot-cost-row">
                            <span className="spot-cost-n">{c.label}{i === 0 && cb.cats.length > 1 && <span className="spot-cost-tag">主因</span>}</span>
                            <span className="spot-cost-bar"><i style={{ width: c.share + "%" }} /></span>
                            <span className="spot-cost-v">構成 {c.share.toFixed(0)}%・原価 <b style={{ color: c.genka >= 35 ? "var(--crit)" : undefined }}>{c.genka.toFixed(1)}%</b></span>
                          </div>
                        ))}
                        <div className="spot-cost-foot">加重平均 ≈ {cb.blended.toFixed(1)}%（カテゴリ原価率×構成比の合算。メニュー名ベースの近似）</div>
                      </div>
                    </>
                  );
                })()}
                <div className="spot-d-sec">時間帯構成</div>
                <div className="spot-bands">
                  {([["ランチ", "lunch"], ["アイドル", "idle"], ["ディナー", "dinner"], ["深夜", "late"]] as const).map(([lab, k]) => {
                    const sh = bandShare(snap, k) ?? 0;
                    return <div key={k} className="spot-band"><div className="spot-band-bar"><i style={{ width: sh + "%" }} /></div><div className="spot-band-l">{lab} {sh.toFixed(0)}%</div></div>;
                  })}
                </div>
                {snap.top?.length > 0 && (
                  <>
                    <div className="spot-d-sec">売れ筋トップ5</div>
                    <div className="spot-top">
                      {[...snap.top].sort((a, b) => b.sales - a.sales).slice(0, 5).map((t, i) => (
                        <div key={i} className="spot-top-row"><span className="spot-top-n">{t.nm}</span><span className="spot-top-v">{man(t.sales)}</span></div>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="spot-empty">この店舗のFW詳細データはありません。下のページで確認できます。</div>
            )}
            <div className="spot-d-sec">メモ・申し送り</div>
            <StoreNotesPanel cd={detail} compact />
            <div className="spot-d-sec">このまま各ページへ（店舗を引き継ぎ）</div>
            <div className="spot-jumps">
              {JUMPS.map((j) => <button key={j.k} className="spot-jump" onClick={() => go(j.k, detail)}><Icon name={j.icon} size={15} />{j.t}</button>)}
            </div>
            <div className="spot-d-sec">分析ページを開く</div>
            <div className="spot-jumps">
              {ANALYSIS_JUMPS.map((j) => <button key={j.k} className="spot-jump" onClick={() => go(j.k, detail)}><Icon name={j.icon} size={15} />{j.t}</button>)}
            </div>
          </div>
        )}

        {showCompare && <CompareView cds={compare} onClose={() => setShowCompare(false)} onOpen={openStore} onRemove={toggleCompare} />}
      </div>
    </div>
  );
}

// ===== 店舗比較ビュー =====
function CompareView({ cds, onClose, onOpen, onRemove }: { cds: string[]; onClose: () => void; onOpen: (cd: string) => void; onRemove: (cd: string) => void }) {
  const cols = cds.map((cd) => ({ cd, s: FW_STORE_BY_CD[cd], snap: FW_SNAPSHOTS[cd] ?? null, sc: SCORE_BY_CD[cd], yo: YOY_BY_CD[cd], ct: CAT_BY_CD[cd], sg: SUGG_BY_CD[cd], ser: SERIES_BY_CD[cd] }));
  type R = { k: string; get: (c: (typeof cols)[number]) => number | null; fmt: (v: number) => string; better: "high" | "low" | null };
  const metricRows: R[] = [
    { k: "総合偏差値", get: (c) => c.sc?.comp ?? null, fmt: (v) => v.toFixed(1), better: "high" },
    { k: "売上（税込）", get: (c) => c.snap?.salesTaxIncl ?? null, fmt: man, better: "high" },
    { k: "前年比（売上）", get: (c) => c.snap?.yoySales ?? null, fmt: (v) => v.toFixed(1) + "%", better: "high" },
    { k: "前年比（客数）", get: (c) => c.snap?.yoyKyaku ?? null, fmt: (v) => v.toFixed(1) + "%", better: "high" },
    { k: "原価率", get: (c) => c.snap?.costRate ?? null, fmt: (v) => v.toFixed(1) + "%", better: "low" },
    { k: "客単価", get: (c) => c.snap?.kyakutanka ?? null, fmt: yen, better: "high" },
    { k: "売上前年差", get: (c) => c.yo?.dS ?? null, fmt: (v) => (v >= 0 ? "+" : "−") + man(Math.abs(v)), better: "high" },
    { k: "客単価要因", get: (c) => c.yo?.tFactor ?? null, fmt: (v) => (v >= 0 ? "+" : "−") + man(Math.abs(v)), better: "high" },
  ];
  const best = (r: R) => {
    if (!r.better) return null;
    const vals = cols.map((c) => r.get(c)).filter((v): v is number => v != null);
    if (!vals.length) return null;
    return r.better === "high" ? Math.max(...vals) : Math.min(...vals);
  };
  return (
    <div className="spot-detail spot-cmp">
      <div className="spot-d-head">
        <button className="spot-back" onClick={onClose} aria-label="検索へ戻る"><Icon name="ArrowLeft" size={16} /></button>
        <div className="spot-d-title">店舗比較（{cols.length}店）</div>
        <div className="spot-d-sub">気になる店を横並びで比較。各指標の最良値をハイライト。</div>
      </div>
      <div className="spot-cmp-grid" style={{ gridTemplateColumns: `130px repeat(${cols.length}, 1fr)` }}>
        <div className="spot-cmp-corner" />
        {cols.map((c) => (
          <div key={c.cd} className="spot-cmp-h">
            <button className="spot-cmp-nm" onClick={() => onOpen(c.cd)} title="詳細を開く">{(c.s?.name ?? c.cd).replace(/[\s　]/g, " ")}</button>
            {c.ct && <span className="spot-cmp-type">{c.ct.type}</span>}
            <button className="spot-cmp-x" onClick={() => onRemove(c.cd)} aria-label="外す">×</button>
          </div>
        ))}
        {metricRows.map((r) => { const b = best(r); return (
          <div key={r.k} className="spot-cmp-row" style={{ display: "contents" }}>
            <div className="spot-cmp-k">{r.k}</div>
            {cols.map((c) => { const v = r.get(c); const isBest = v != null && b != null && v === b && cols.length > 1; return (
              <div key={c.cd} className={`spot-cmp-v${isBest ? " best" : ""}`}>{v == null ? "—" : r.fmt(v)}</div>
            ); })}
          </div>
        ); })}
        <div className="spot-cmp-k">月次推移</div>
        {cols.map((c) => <div key={c.cd} className="spot-cmp-v">{c.ser ? <MiniSpark data={c.ser} /> : "—"}</div>)}
        <div className="spot-cmp-k">弱い曜日</div>
        {cols.map((c) => <div key={c.cd} className="spot-cmp-v">{c.sg ? `${c.sg.worstJp}曜 ${Math.round(c.sg.ratio * 100)}%` : "—"}</div>)}
      </div>
      <div className="spot-cmp-note">※ 総合偏差値は5指標（売上・前年比売上/客数・収益性・単価）の標準化平均。緑＝その行の最良値。店名クリックで360°ドロワー。</div>
    </div>
  );
}

function MiniSpark({ data }: { data: (number | null)[] }) {
  const pts = data.map((v, i) => ({ i, v })).filter((p): p is { i: number; v: number } => p.v != null);
  if (pts.length < 2) return null;
  const W = 120, H = 26, P = 3;
  const vals = pts.map((p) => p.v);
  const dmin = Math.min(...vals), dmax = Math.max(...vals);
  const pad = (dmax - dmin) * 0.3 || 2;
  const lo = dmin - pad, hi = dmax + pad;
  const xs = (i: number) => P + (i / (data.length - 1)) * (W - 2 * P);
  const ys = (v: number) => P + (1 - (v - lo) / (hi - lo)) * (H - 2 * P);
  const d = pts.map((p, j) => `${j ? "L" : "M"}${xs(p.i).toFixed(1)} ${ys(p.v).toFixed(1)}`).join(" ");
  const first = pts[0], last = pts[pts.length - 1];
  const cls = last.v - first.v >= 0.3 ? "up" : last.v - first.v <= -0.3 ? "down" : "flat";
  return (
    <svg className="spot-spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="月次スコア推移">
      {lo <= 50 && 50 <= hi && <line x1={P} y1={ys(50)} x2={W - P} y2={ys(50)} className="sc-spark-base" />}
      <path d={d} className={`sc-spark-l ${cls}`} fill="none" />
      <circle cx={xs(last.i)} cy={ys(last.v)} r={2} className={`sc-spark-dot ${cls}`} />
    </svg>
  );
}

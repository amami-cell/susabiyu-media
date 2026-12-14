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
import { ABC_REAL, ABC_PERIOD } from "@/lib/abcReal";
import type { CouponPromo as CP } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const norm = (s: string) => s.toLowerCase().replace(/[\s　]/g, "");

// 指標ワード → 全店ランキング（FWスナップショット由来）
type Metric = {
  id: string; keys: string[]; label: string; dir: "high" | "low";
  val: (s: FwSnapshot) => number | null; fmt: (v: number) => string;
  bad?: (v: number) => boolean; // 要注意ハイライト
};
function bandShare(s: FwSnapshot, k: keyof FwSnapshot["bands"]): number | null {
  const b = s.bands; if (!b) return null;
  const t = b.lunch + b.idle + b.dinner + b.late; if (t <= 0) return null;
  return (b[k] / t) * 100;
}
const METRICS: Metric[] = [
  { id: "cost", keys: ["原価率", "原価", "げんか", "cost"], label: "原価率が高い店", dir: "high", val: (s) => s.costRate, fmt: (v) => v.toFixed(1) + "%", bad: (v) => v >= 31 },
  { id: "margin", keys: ["粗利率", "粗利", "あらり", "利益率"], label: "粗利率が高い店", dir: "high", val: (s) => 100 - s.costRate, fmt: (v) => v.toFixed(1) + "%" },
  { id: "yoyS", keys: ["前年割れ", "前年", "昨対", "売上前年", "成長", "成長率", "伸び", "yoy"], label: "売上が前年割れの店", dir: "low", val: (s) => s.yoySales, fmt: (v) => v.toFixed(1) + "%", bad: (v) => v < 100 },
  { id: "yoyK", keys: ["客数前年", "客数割れ", "客数減", "客数成長"], label: "客数が前年割れの店", dir: "low", val: (s) => s.yoyKyaku, fmt: (v) => v.toFixed(1) + "%", bad: (v) => v < 100 },
  { id: "sales", keys: ["売上", "うりあげ", "規模", "月商", "sales"], label: "売上が大きい店", dir: "high", val: (s) => s.salesTaxIncl, fmt: (v) => man(v) },
  { id: "kyaku", keys: ["客数", "きゃくすう", "来客"], label: "客数が多い店", dir: "high", val: (s) => s.kyaku, fmt: (v) => v.toLocaleString() + "人" },
  { id: "tanka", keys: ["客単価", "単価", "たんか"], label: "客単価が高い店", dir: "high", val: (s) => s.kyakutanka, fmt: (v) => yen(v) },
  { id: "late", keys: ["深夜", "夜", "late", "22時"], label: "深夜帯の比率が高い店", dir: "high", val: (s) => bandShare(s, "late"), fmt: (v) => v.toFixed(0) + "%" },
  { id: "lunch", keys: ["ランチ", "昼", "lunch"], label: "ランチ比率が高い店", dir: "high", val: (s) => bandShare(s, "lunch"), fmt: (v) => v.toFixed(0) + "%" },
];
const ROI_KEYS = ["roi", "クーポンroi", "販促roi", "赤字", "止めるべき", "クーポン赤字", "販促赤字", "損"];

const STORE_IDX = FW_STORES.map((s) => ({ cd: s.cd, name: s.name, ini: s.ini, snap: FW_SNAPSHOTS[s.cd] ?? null, key: norm(s.name) }));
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

type Row =
  | { kind: "page"; key: string; label: string; icon: string; run: () => void }
  | { kind: "store"; cd: string; label: string; sub: string; run: () => void }
  | { kind: "metricStore"; cd: string; label: string; valText: string; bad: boolean; run: () => void };

export default function Spotlight() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [detail, setDetail] = useState<string | null>(null); // cd of opened store
  const [recent, setRecent] = useState<string[]>([]);
  const coupons = useStore((s) => s.collections.couponPromo) as CP[] | undefined;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const r = JSON.parse(localStorage.getItem("spot-recent") || "[]"); if (Array.isArray(r)) setRecent(r.filter((c) => typeof c === "string" && FW_STORE_BY_CD[c]).slice(0, 8)); } catch {} }, []);

  // 店舗を開く＝最近見た店に記録＋詳細表示
  const openStore = (cd: string) => {
    setRecent((prev) => { const next = [cd, ...prev.filter((x) => x !== cd)].slice(0, 8); try { localStorage.setItem("spot-recent", JSON.stringify(next)); } catch {} return next; });
    setDetail(cd);
  };

  // ⌘K / Ctrl+K・「/」で開閉、外部イベントでも開く（特定店を開く spotlight:store にも対応）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => { if (!o) setDetail(null); return !o; }); return; }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
        if (!typing) { e.preventDefault(); setDetail(null); setOpen(true); }
      }
    };
    const onOpen = () => { setDetail(null); setOpen(true); };
    const onStore = (e: Event) => { const cd = (e as CustomEvent<string>).detail; if (cd) { openStore(cd); setOpen(true); } };
    window.addEventListener("keydown", onKey);
    window.addEventListener("spotlight:open", onOpen);
    window.addEventListener("spotlight:store", onStore as EventListener);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("spotlight:open", onOpen); window.removeEventListener("spotlight:store", onStore as EventListener); };
  }, []);

  useEffect(() => {
    if (open) { setQ(""); setSel(0); setTimeout(() => inputRef.current?.focus(), 30); }
  }, [open]);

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
    // 指標ランキング
    const metricDef = nq ? (METRICS.find((m) => m.keys.some((k) => norm(k).includes(nq) || nq.includes(norm(k)))) ?? null) : null;
    if (metricDef) {
      const md = metricDef;
      const ranked = STORE_IDX
        .map((s) => ({ s, v: s.snap ? md.val(s.snap) : null }))
        .filter((x): x is { s: typeof STORE_IDX[number]; v: number } => x.v != null)
        .sort((a, b) => (md.dir === "high" ? b.v - a.v : a.v - b.v))
        .slice(0, 8);
      for (const { s, v } of ranked) out.push({ kind: "metricStore", cd: s.cd, label: s.name, valText: md.fmt(v), bad: md.bad?.(v) ?? false, run: () => openStore(s.cd) });
      title = `📊 ${md.label}（全社・${md.dir === "low" ? "低い順" : "高い順"}）`;
    }
    // 販促ROI（赤字・止めるべき）
    else if (nq && ROI_KEYS.some((k) => norm(k).includes(nq) || nq.includes(norm(k)))) {
      const list = (coupons ?? []).map((r) => {
        const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
        const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
        const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI);
        return { cd: r.cd, res };
      }).filter((x) => x.res && x.res.state !== "good").sort((a, b) => a.res!.roiVal - b.res!.roiVal).slice(0, 8);
      for (const { cd, res } of list) out.push({ kind: "metricStore", cd, label: FW_STORE_BY_CD[cd]?.name ?? cd, valText: `${res!.state === "stop" ? "止めるべき " : ""}${res!.roiVal >= 0 ? "+" : "−"}${man(Math.abs(res!.roiVal))}/月`, bad: true, run: () => openStore(cd) });
      if (list.length) title = `🎫 販促ROIが赤字・止めるべき（${PROMO_MLABEL}・損失が大きい順）`;
    }
    // 店舗
    if (nq) {
      const hits = STORE_IDX.filter((s) => s.key.includes(nq) || s.cd.includes(nq))
        .sort((a, b) => (a.ini === b.ini ? (a.snap ? -1 : 1) - (b.snap ? -1 : 1) : a.ini ? -1 : 1))
        .slice(0, 8);
      for (const s of hits) {
        const sub = s.snap ? `売上 ${man(s.snap.salesTaxIncl)}・原価率 ${s.snap.costRate.toFixed(1)}%・前年 ${s.snap.yoySales != null ? s.snap.yoySales.toFixed(0) + "%" : "—"}` : `cd ${s.cd}・FW詳細データなし`;
        out.push({ kind: "store", cd: s.cd, label: s.name + (s.ini ? "" : "（グループ）"), sub, run: () => openStore(s.cd) });
      }
    }
    return { rows: out, secTitle: title };
  }, [q, coupons]);

  useEffect(() => { setSel(0); }, [q]);

  // 「気になる数字」自動検知：全店を走査し“見るべき異常値”をカテゴリ別に抽出
  const insights = useMemo(() => {
    type Ins = { cd: string; name: string; val: string; sev: number; tier: "crit" | "warn" };
    const decline: Ins[] = [], cost: Ins[] = [];
    for (const s of STORE_IDX) {
      const sn = s.snap; if (!sn || sn.salesTaxIncl < 3e7) continue; // 稼働店のみ
      const ys = sn.yoySales, yk = sn.yoyKyaku;
      // 前年割れは「70〜100%未満」の実態ある下落のみ（0%＝前年データ無し等のノイズ除外）
      const sDown = ys != null && ys >= 70 && ys < 100, kDown = yk != null && yk >= 70 && yk < 100;
      if (sDown || kDown) {
        const worst = Math.min(sDown ? ys! : 100, kDown ? yk! : 100);
        decline.push({ cd: s.cd, name: s.name, val: `売上 ${ys != null ? ys.toFixed(0) : "—"}%・客数 ${yk != null ? yk.toFixed(0) : "—"}%`, sev: 100 - worst, tier: worst <= 92 ? "crit" : "warn" });
      }
      if (sn.costRate >= 31) cost.push({ cd: s.cd, name: s.name, val: sn.costRate.toFixed(1) + "%", sev: sn.costRate - 30, tier: sn.costRate >= 33 ? "crit" : "warn" });
    }
    const roi: Ins[] = [];
    for (const r of coupons ?? []) {
      const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
      const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
      const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI);
      if (res && res.state !== "good") roi.push({ cd: r.cd, name: FW_STORE_BY_CD[r.cd]?.name ?? r.store, val: `${res.state === "stop" ? "止めるべき " : ""}${res.roiVal >= 0 ? "+" : "−"}${man(Math.abs(res.roiVal))}/月`, sev: -res.roiVal / 10000 + (res.state === "stop" ? 50 : 0), tier: res.state === "stop" ? "crit" : "warn" });
    }
    const bySev = (a: Ins, b: Ins) => b.sev - a.sev;
    return [
      { key: "decline", title: "📉 売上・客数が前年割れ", items: decline.sort(bySev).slice(0, 4) },
      { key: "roi", title: "🎫 販促ROIが赤字・止めるべき", items: roi.sort(bySev).slice(0, 4) },
      { key: "cost", title: "🔺 原価率が高い", items: cost.sort(bySev).slice(0, 3) },
    ].filter((g) => g.items.length > 0);
  }, [coupons]);
  const hasInsights = insights.some((g) => g.items.length > 0);
  const recentStores = recent.map((cd) => FW_STORE_BY_CD[cd]).filter(Boolean).slice(0, 6);

  if (!open) {
    return (
      <button className="spot-launch" onClick={() => setOpen(true)} aria-label="横断検索を開く" title="横断検索（⌘K）">
        <Icon name="Search" size={15} /><span className="spot-launch-t">検索</span><kbd>⌘K</kbd>
      </button>
    );
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); if (detail) setDetail(null); else setOpen(false); return; }
    if (detail) return;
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
    return computeRoi(uses * kt, discS, snap?.costRate, cpRow?.mediaFees, DEFAULT_ROI);
  })();

  return (
    <div className="spot-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="spot" role="dialog" aria-modal="true" onKeyDown={onKeyDown}>
        {!detail && (
          <>
            <div className="spot-in">
              <Icon name="Search" size={18} />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="店名・指標で横断検索（例: 歌舞伎 / 原価率 / 前年割れ / 粗利率 / 販促ROI）" />
              <kbd>ESC</kbd>
            </div>
            <div className="spot-body">
              {!q.trim() && (
                <div className="spot-hint">
                  {recentStores.length > 0 && (
                    <div className="spot-ins-wrap">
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
                  <div className="spot-hint-h" style={{ marginTop: (hasInsights || recentStores.length) ? 16 : 0 }}>指標から探す</div>
                  <div className="spot-chips">
                    {METRICS.map((m) => <button key={m.id} className="spot-chip" onClick={() => setQ(m.keys[0])}>{m.keys[0]}</button>)}
                    <button className="spot-chip" onClick={() => setQ("販促ROI")}>販促ROI</button>
                  </div>
                  <div className="spot-hint-note">店名を入力すると全データ断面を表示。<b>⌘K</b>／<b>/</b>で起動・<b>↑↓</b>で移動・<b>Enter</b>で開く・<b>Esc</b>で閉じる。</div>
                </div>
              )}
              {q.trim() && rows.length === 0 && <div className="spot-empty">該当なし。店名や「原価率」「前年割れ」「粗利率」「販促ROI」などで検索してください。</div>}
              {secTitle && <div className="spot-sec">{secTitle}</div>}
              {rows.map((r, i) => (
                <button key={r.kind + (("key" in r) ? r.key : r.cd) + i} className={`spot-row${i === sel ? " on" : ""}`} onMouseMove={() => setSel(i)} onClick={() => r.run()}>
                  {r.kind === "page" && <><Icon name={r.icon} size={15} /><span className="spot-row-l">{r.label}</span><span className="spot-row-tag">ページ</span></>}
                  {r.kind === "store" && <><Icon name="Store" size={15} /><span className="spot-row-l">{r.label}<small>{r.sub}</small></span><span className="spot-row-go">開く →</span></>}
                  {r.kind === "metricStore" && <><Icon name="Store" size={15} /><span className="spot-row-l">{r.label}</span><span className={`spot-row-v${r.bad ? " bad" : ""}`}>{r.valText}</span></>}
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
            <div className="spot-d-sec">このまま各ページへ（店舗を引き継ぎ）</div>
            <div className="spot-jumps">
              {JUMPS.map((j) => <button key={j.k} className="spot-jump" onClick={() => go(j.k, detail)}><Icon name={j.icon} size={15} />{j.t}</button>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

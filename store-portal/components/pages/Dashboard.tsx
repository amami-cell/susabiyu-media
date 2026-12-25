"use client";
import { useMemo, useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { computeInsights, PROMO_MLABEL } from "@/lib/insights";
import type { CouponPromo as CP } from "@/lib/types";
import { Icon } from "../Icon";
import GlobalSearch from "../GlobalSearch";
import { COUPON_MONTHS } from "@/lib/couponData";
import { ABC_REAL, ABC_STORES } from "@/lib/abcReal";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { computeScorecard, composite, strengthWeak, SC_METRIC_BY, monthlyScoreMoM, type ScMetricKey } from "@/lib/scorecard";
import { computeYoyRows, yoyTotals } from "@/lib/yoyBreak";
import { groupDowSummary, buildSuggestions } from "@/lib/heatmap";
import { computeCatMix, groupCatStats, CM_CATS, CM_CAT_JP, CM_CAT_CLS } from "@/lib/catmix";
import { overallFreshness } from "@/lib/freshness";

const SC_KEYS: ScMetricKey[] = ["sales", "yoyS", "yoyK", "cost", "tanka"];
// 前年差分解の金額表記（億/万）
const ybJp = (n: number) => Math.abs(Math.round(n)).toLocaleString();
const ybSgn = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + "¥" + ybJp(n);
const ybYen = (n: number) => "¥" + ybJp(n);

const normName = (s: string) => s.replace(/[\s　]/g, "");
const abcMatch = (name: string) => ABC_STORES.find((a) => normName(a) === normName(name)) ?? name;

const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const mLabel = (m: string) => parseInt(m.slice(5), 10) + "月";
const enkaiSales = (store: string, i: number) => {
  const y = ABC_REAL[store];
  return y ? (y.enkai?.[i]?.uriage ?? 0) + (y.nomihodai?.[i]?.uriage ?? 0) : 0;
};

export default function Dashboard() {
  const user = useStore((s) => s.collections.user);
  const minutes = useStore((s) => s.collections.minutes) ?? [];
  const notices = useStore((s) => s.collections.notices) ?? [];
  const campaigns = useStore((s) => s.collections.campaigns) ?? [];
  const coupons = useStore((s) => s.collections.couponPromo) ?? [];
  const insightGroups = useMemo(() => computeInsights(coupons as CP[]), [coupons]);

  // 全店スコアカード（イニシエート店・総合偏差値）
  const scoreRows = useMemo(() => {
    const ini = computeScorecard().filter((r) => r.ini).map((r) => ({ r, comp: composite(r, SC_KEYS) }));
    ini.sort((a, b) => b.comp - a.comp);
    return ini;
  }, []);
  // 担当店（My Stores）: Spotlightの📌ピン（localStorage: spot-pins）を再利用。
  const scAll = useMemo(() => {
    const m: Record<string, { comp: number; name: string; ini: boolean }> = {};
    for (const r of computeScorecard()) m[r.cd] = { comp: composite(r, SC_KEYS), name: r.name, ini: r.ini };
    return m;
  }, []);
  const [pins, setPins] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem("spot-pins");
        const arr = raw ? JSON.parse(raw) : [];
        setPins(Array.isArray(arr) ? arr.filter((x) => typeof x === "string").slice(0, 12) : []);
      } catch { setPins([]); }
    };
    read();
    const onStorage = (e: StorageEvent) => { if (e.key === "spot-pins") read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const scTier = (c: number) => (c >= 58 ? "ok" : c <= 44 ? "crit" : "warn");
  const fresh = useMemo(() => overallFreshness(), []);
  const unpin = (cd: string) => setPins((p) => {
    const next = p.filter((x) => x !== cd);
    try { localStorage.setItem("spot-pins", JSON.stringify(next)); } catch { /* noop */ }
    return next;
  });

  const scMom = useMemo(() => monthlyScoreMoM(), []);
  const scTop = scoreRows.slice(0, 3);
  const scBottom = scoreRows.slice(-3).reverse();
  const scClass = (d: number) => (d >= 60 ? "up" : d <= 42 ? "down" : "");
  const openStore = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  // 売上前年差の要因分解（全社・稼働店）
  const yoy = useMemo(() => yoyTotals(computeYoyRows({ activeOnly: true })), []);
  const yoyRead = (() => {
    const k = yoy.kFactor, t = yoy.tFactor;
    if (k >= 0 && t < 0) return "客数は取れているが客単価の低下が売上を押し下げ。打ち手は単価向上（高単価メニュー・セット・コース誘導）。";
    if (k < 0 && t >= 0) return "客単価は保てているが客数減が効いている。打ち手は集客（販促・予約導線）。";
    if (k < 0 && t < 0) return "客数・客単価ともマイナス。集客と単価の両面でテコ入れが必要。";
    return "客数・客単価とも前年を上回り、両輪で伸長。";
  })();
  const yoySumMax = Math.max(Math.abs(yoy.kFactor), Math.abs(yoy.tFactor), 1);

  // 稼働ヒートマップ（全社の曜日プロファイル＋打ち所）
  const dow = useMemo(() => groupDowSummary(), []);
  const dowMax = Math.max(...dow.bars.map((b) => b.sales));
  const dowSugg = useMemo(() => buildSuggestions().filter((s) => s.ratio <= 0.8).slice(0, 4), []);

  // カテゴリミックス（全社構成・原価率）
  const catStats = useMemo(() => groupCatStats(computeCatMix()), []);
  const cg = (c: string) => catStats.find((s) => s.cat === c)!;

  // 販促サマリー（当月）
  const pMonth = COUPON_MONTHS[COUPON_MONTHS.length - 1];
  const pIdx = COUPON_MONTHS.indexOf(pMonth);
  let pCoupon = 0, pEnkai = 0, pFilled = 0;
  for (const r of coupons) {
    pCoupon += (r.counts?.[pMonth] ?? 0) * (r.kyakutanka || 0);
    pEnkai += enkaiSales(r.store, pIdx);
    if (r.tabelog || r.gnavi || r.hotpepper || r.google || r.enkaiPlan) pFilled++;
  }
  const pActive = campaigns.filter((c) => c.status === "実施中").length;
  const go = (k: string) => { if (typeof location !== "undefined") location.hash = k; };
  const goStore = (name: string, k: string) => { useStore.getState().setFocusStore(abcMatch(name)); go(k); };

  // 要フォロー：イニシエート店で前年比（客数 or 売上）がマイナスの店（悪い順）
  const follow = FW_STORES.filter((s) => s.ini).map((s) => ({ s, snap: FW_SNAPSHOTS[s.cd] }))
    .filter((x) => x.snap && x.snap.salesPretax > 0 && ((x.snap.yoyKyaku != null && x.snap.yoyKyaku < 100) || (x.snap.yoySales != null && x.snap.yoySales < 100)))
    .sort((a, b) => (a.snap.yoyKyaku ?? 999) - (b.snap.yoyKyaku ?? 999));

  const promoNotices = notices.filter((n) => /販促|キャンペーン|クーポン|宴会/.test(n.text));
  const shownNotices = promoNotices.length ? promoNotices : notices;
  const pillClass = (tag: string) => (tag === "NEW" ? "new" : tag === "更新" ? "info" : tag === "期限" ? "warn" : "ok");

  return (
    <div className="pg">
      <div className="hello">
        <b>こんにちは、{user?.name?.split(" ")[0] ?? "ゲスト"}さん</b>
        <div className="s">
          稼働 {yoy.n} 店・全社売上前年差 {ybSgn(yoy.dS)}・要フォロー {follow.length} 店
          {fresh.latest && <span style={{ color: fresh.anyStale ? "var(--warn)" : "var(--muted)" }}>・データ更新 {fresh.latest.slice(0, 10)}{fresh.anyStale && "（一部要更新）"}</span>}
        </div>
      </div>

      <GlobalSearch />

      {pins.length > 0 && (
        <div className="card mystores">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">📌</span>担当店（{pins.length}）</span>
            <span className="dins-hint" style={{ fontWeight: 400 }}>Spotlightで📌ピンした店。クリックで店舗360°</span>
          </h3>
          <div className="ms-grid">
            {pins.map((cd) => {
              const e = scAll[cd];
              const name = e?.name ?? cd;
              const comp = e?.comp ?? null;
              return (
                <span key={cd} className="ms-chip">
                  <button className="ms-open" onClick={() => openStore(cd)} title="店舗360°を開く">
                    <span className="ms-nm">{name}{e?.ini && <i className="ms-ini">ｲﾆ</i>}</span>
                    {comp != null && <span className={`ms-sc ${scTier(comp)}`}>{comp.toFixed(0)}</span>}
                  </button>
                  <button className="ms-unpin" onClick={() => unpin(cd)} title="担当店から外す" aria-label={`${name} を担当店から外す`}>✕</button>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {insightGroups.length > 0 && (
        <div className="card dins">
          <div className="dins-h"><span className="emoji">🔔</span>気になる数字（{PROMO_MLABEL}時点・自動検知）<span className="dins-hint">クリックで店舗360°</span></div>
          <div className="dins-grid">
            {insightGroups.map((g) => (
              <div key={g.key} className="dins-grp">
                <div className="dins-cat">{g.title}</div>
                {g.items.map((it, i) => (
                  <button key={it.cd + i} className="dins-row" onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: it.cd }))}>
                    <span className={`spot-dot ${it.tier}`} />
                    <span className="dins-nm">{it.name}</span>
                    <span className={`dins-v${it.tier === "crit" ? " bad" : ""}`}>{it.val}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 全店スコアカード常設 */}
      {scoreRows.length >= 2 && (
        <div className="card dscore">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">📊</span>全店スコアカード（偏差値・ｲﾆｼｴｰﾄ{scoreRows.length}店）</span>
            <span className="dins-hint" style={{ fontWeight: 400 }}>5指標を偏差値化した総合スコア（平均50）</span>
            <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={() => go("scorecard")}>全店スコアカード ›</button></span>
          </h3>
          <div className="dscore-grid">
            {[{ title: "▲ 好調トップ3", rows: scTop, mode: "best" as const }, { title: "▼ 要注目ワースト3", rows: scBottom, mode: "worst" as const }].map((col) => (
              <div key={col.mode} className="dscore-col">
                <div className={`dscore-ch ${col.mode === "best" ? "up" : "down"}`}>{col.title}</div>
                {col.rows.map(({ r, comp }) => {
                  const sw = strengthWeak(r, SC_KEYS);
                  const mk = sw ? (col.mode === "best" ? sw.best : sw.worst) : null;
                  return (
                    <button key={r.cd} className="dscore-row" onClick={() => openStore(r.cd)}>
                      <span className="dscore-nm">{r.name.replace(/[\s　]/g, " ")}{r.disc ? <em className="sc-new">★新</em> : null}</span>
                      {mk && <span className={`dscore-tag ${col.mode}`}>{col.mode === "best" ? "強み" : "弱み"}:{SC_METRIC_BY[mk].short}</span>}
                      {(() => { const e = scMom[r.cd]; if (!e) return null; const up = e.delta >= 0.05, down = e.delta <= -0.05; return <span className={`sc-mom ${up ? "up" : down ? "down" : "flat"}`} title={`月次スコア前月比：11月 ${e.cur.toFixed(1)} vs 10月 ${e.prev.toFixed(1)}`}>{up ? "▲" : down ? "▼" : "→"}{Math.abs(e.delta).toFixed(1)}</span>; })()}
                      <span className={`dscore-v ${scClass(comp)}`}>{comp.toFixed(1)}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 売上前年差の要因分解（全社）常設 */}
      {yoy.n > 0 && (
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">📈</span>売上前年差の要因分解（全社{yoy.n}店）</span>
            <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={() => go("yoybreak")}>前年差分解 ›</button></span>
          </h3>
          <div className="yb-sum-grid">
            <div className="yb-sum-net">
              <div className="k">売上 前年差</div>
              <div className={`v ${yoy.dS >= 0 ? "up" : "down"}`}>{yoy.dS >= 0 ? "▲" : "▼"}{ybSgn(yoy.dS)}</div>
              <div className="s">前年 {ybYen(yoy.S0)} → 今年 {ybYen(yoy.S1)}</div>
            </div>
            <div className="yb-sum-bars">
              <div className="yb-sum-row">
                <span className="yb-lab"><i className="yb-dot yb-k" />客数要因</span>
                <span className="yb-mini"><i className="yb-mini-z" /><i className={`yb-mini-b yb-k ${yoy.kFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${Math.abs(yoy.kFactor) / yoySumMax * 50}%` }} /></span>
                <span className={`yb-val ${yoy.kFactor >= 0 ? "up" : "down"}`}>{ybSgn(yoy.kFactor)}</span>
              </div>
              <div className="yb-sum-row">
                <span className="yb-lab"><i className="yb-dot yb-t" />客単価要因</span>
                <span className="yb-mini"><i className="yb-mini-z" /><i className={`yb-mini-b yb-t ${yoy.tFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${Math.abs(yoy.tFactor) / yoySumMax * 50}%` }} /></span>
                <span className={`yb-val ${yoy.tFactor >= 0 ? "up" : "down"}`}>{ybSgn(yoy.tFactor)}</span>
              </div>
            </div>
          </div>
          <div className="yb-sum-read"><b>読み取り：</b>{yoyRead}</div>
        </div>
      )}

      {/* 稼働ヒートマップ（曜日）＋ カテゴリミックス 要約 */}
      <div className="grid2">
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">🗓️</span>稼働ヒートマップ（曜日）</span>
            <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={() => go("heatmap")}>ヒートマップ ›</button></span>
          </h3>
          <div className="hm-sum-bars" style={{ height: 76 }}>
            {dow.bars.map((b) => (
              <div key={b.w} className={`hm-gbar${b.w === dow.weakest.w ? " weak" : ""}${b.w === dow.strongest.w ? " strong" : ""}`}>
                <div className="hm-gbar-track"><i style={{ height: `${(b.sales / dowMax) * 100}%` }} /></div>
                <span className="hm-gbar-x">{b.jp}</span>
              </div>
            ))}
          </div>
          <div className="dcard-read">全社 最弱 <b className="down">{dow.weakest.jp}曜</b> / 最強 <b className="up">{dow.strongest.jp}曜</b>（{dow.strongest.jp}曜比 {Math.round(dow.weakest.sales / dow.strongest.sales * 100)}%）。弱い曜日が顕著な店：</div>
          <div className="dchips">
            {dowSugg.map((s) => (
              <button key={s.cd} className="dchip" onClick={() => openStore(s.cd)}>{s.nm.replace(/[\s　]/g, " ")}<em>{s.worstJp}曜 {Math.round(s.ratio * 100)}%</em></button>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">🧩</span>カテゴリミックス（全社構成）</span>
            <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={() => go("catmix")}>カテゴリミックス ›</button></span>
          </h3>
          <div className="cm-legend">
            {CM_CATS.map((c) => <span key={c} className="cm-leg-i"><i className={`cm-dot ${CM_CAT_CLS[c]}`} />{CM_CAT_JP[c]}</span>)}
          </div>
          <div className="cm-stack cm-stack-lg">
            {catStats.map((s) => s.share >= 0.3 && (
              <div key={s.cat} className={`cm-seg ${CM_CAT_CLS[s.cat]}`} style={{ width: `${s.share}%` }}>{s.share >= 6 ? `${CM_CAT_JP[s.cat]} ${s.share.toFixed(0)}%` : s.share >= 2.5 ? `${s.share.toFixed(0)}%` : ""}</div>
            ))}
          </div>
          <div className="dcard-read">粗利：<b className="up">飲み放題 {cg("nomihodai").genritsu.toFixed(1)}%・宴会 {cg("enkai").genritsu.toFixed(1)}%</b>（高粗利）／<b className="down">ランチ {cg("lunch").genritsu.toFixed(1)}%</b>（集客商材・低粗利）。高粗利カテゴリを伸ばせる店が狙い目。</div>
        </div>
      </div>

      {/* 販促サマリー（当月） */}
      <div className="card">
        <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span><span className="emoji">🎯</span>販促サマリー（{mLabel(pMonth)}）</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={() => go("promo")}>販促ハブ ›</button>
            <button className="exp-btn" onClick={() => go("coupon")}>媒体クーポン ›</button>
          </span>
        </h3>
        <div className="kpis">
          <div className="kpi" style={{ cursor: "pointer" }} onClick={() => go("promo")}>
            <div className="k"><Icon name="Target" size={14} />実施中の施策</div>
            <div className="v">{pActive}<span className="muted" style={{ fontSize: 14 }}> / 全{campaigns.length}件</span></div>
            <div className="d muted">計画・実施中・終了</div>
          </div>
          <div className="kpi" style={{ cursor: "pointer" }} onClick={() => go("coupon")}>
            <div className="k"><Icon name="Ticket" size={14} />クーポン関与売上</div>
            <div className="v">{man(pCoupon)}</div>
            <div className="d muted">{mLabel(pMonth)}・全店（件数×客単価）</div>
          </div>
          <div className="kpi" style={{ cursor: "pointer" }} onClick={() => go("coupon")}>
            <div className="k"><Icon name="Presentation" size={14} />宴会関与売上</div>
            <div className="v">{man(pEnkai)}</div>
            <div className="d muted">{mLabel(pMonth)}・税抜（FW宴会＋飲放）</div>
          </div>
          <div className="kpi" style={{ cursor: "pointer" }} onClick={() => go("coupon")}>
            <div className="k"><Icon name="ClipboardCheck" size={14} />媒体打ち出し登録済み</div>
            <div className="v">{pFilled}<span className="muted" style={{ fontSize: 14 }}> / {coupons.length}店</span></div>
            <div className="d muted">クーポン・宴会いずれか</div>
          </div>
        </div>
      </div>

      {/* 要フォロー（前年比マイナス） */}
      {follow.length > 0 && (
        <div className="card">
          <h3><span className="emoji">⚠️</span>要フォロー店（前年比マイナス）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>FW期間集計・前年比が100%未満のイニシエート店</span></h3>
          <ul className="news">
            {follow.slice(0, 6).map(({ s, snap }) => (
              <li key={s.cd}>
                <span style={{ flex: 1 }}>{s.name}</span>
                <span style={{ fontSize: 12, color: (snap.yoyKyaku ?? 100) < 100 ? "var(--crit)" : "var(--muted)", fontWeight: 700, marginRight: 10 }}>客数 {snap.yoyKyaku != null ? snap.yoyKyaku.toFixed(1) + "%" : "—"}</span>
                <span style={{ fontSize: 12, color: (snap.yoySales ?? 100) < 100 ? "var(--crit)" : "var(--muted)", fontWeight: 700, marginRight: 10 }}>売上 {snap.yoySales != null ? snap.yoySales.toFixed(1) + "%" : "—"}</span>
                <button className="exp-btn" onClick={() => goStore(s.name, "neighbor")}>近隣比較 ›</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid2">
        <div className="card">
          <h3><span className="emoji">📝</span>販促会議・議事録</h3>
          <ul className="news">
            {minutes.map((m) => (
              <li key={m.id}>
                <span className="dt">{m.date}</span>
                <span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{m.title}</b><br /><span className="muted" style={{ fontSize: 12 }}>{m.summary}</span></span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3><span className="emoji">📣</span>販促まわりのお知らせ</h3>
          <ul className="news">
            {shownNotices.map((n) => (
              <li key={n.id}>
                <span className="dt">{n.date}</span>
                <span style={{ flex: 1 }}>{n.text}</span>
                <span className={`pill ${pillClass(n.tag)}`}>{n.tag}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

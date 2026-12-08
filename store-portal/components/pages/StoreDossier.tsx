"use client";
import { useMemo, useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "../Icon";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS, type FwSnapshot } from "@/lib/fwSnapshots";
import { ABC_REAL, ABC_STORES, ABC_MONTHS_WITH_DATA } from "@/lib/abcReal";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { FW_PROMO_DETECT } from "@/lib/promoDetect";
import { FW_MENU_COST } from "@/lib/menuCost";
import { hodaiEconomics, hasHodai, kindLabel } from "@/lib/hodaiCalc";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const MNAME = ["", "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
import type { CouponPromo } from "@/lib/types";

// FWクーポン/ハッピー 期間合計（cd）＋受注(レシート)レベルの値引/ネット予約/総額
function promoTotal(cd: string) {
  const s = FW_PROMO[cd];
  const rc = FW_PROMO_RCPT[cd];
  if (!s && !rc) return null;
  let cq = 0, cu = 0, hq = 0, hu = 0;
  if (s) for (const k in s.months) { const m = s.months[k]; cq += m.cq; cu += m.cu; hq += m.hq; hu += m.hu; }
  let discN = 0, discK = 0, discS = 0, kakeN = 0, kakeS = 0, allS = 0, allK = 0;
  if (rc) for (const k in rc.months) { const m = rc.months[k]; discN += m.discN; discK += m.discK; discS += m.discS; kakeN += m.kakeN; kakeS += m.kakeS; allS += m.allS; allK += m.allK; }
  return { cq, cu, hq, hu, discN, discK, discS, kakeN, kakeS, allS, allK, hasRcpt: !!rc };
}
// 期間ハッピー実売上の全イニシエート順位
const PROMO_HAPPY = Object.keys(FW_PROMO).map((cd) => ({ cd, hu: Object.values(FW_PROMO[cd].months).reduce((a, m) => a + m.hu, 0) }));
function happyRank(cd: string) {
  const arr = PROMO_HAPPY.filter((x) => x.hu > 0).sort((a, b) => b.hu - a.hu);
  const i = arr.findIndex((x) => x.cd === cd);
  return i < 0 ? null : { r: i + 1, n: arr.length };
}

const norm = (s: string) => s.replace(/[\s　]/g, "");
const man = (n: number) => "¥" + Math.round(n / 1e4).toLocaleString() + "万";
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const abcMatch = (name: string) => ABC_STORES.find((a) => norm(a) === norm(name));

const BANDS: [keyof FwSnapshot["bands"], string][] = [["lunch", "ランチ"], ["idle", "アイドル"], ["dinner", "ディナー"], ["late", "深夜・早朝"]];
const DOW = ["月", "火", "水", "木", "金", "土", "日"];
const CATS: [string, string][] = [["arakaruto", "アラカルト"], ["lunch", "ランチ・定食"], ["enkai", "宴会・コース"], ["tabehodai", "食べ放題"], ["nomihodai", "飲み放題"]];

// 収集済（売上>0）の全店プール。順位算出の母集団。
const POOL = FW_STORES.filter((s) => (FW_SNAPSHOTS[s.cd]?.salesPretax ?? 0) > 0).map((s) => ({ cd: s.cd, snap: FW_SNAPSHOTS[s.cd] }));
function rankOf(cd: string, get: (s: FwSnapshot) => number | null, asc: boolean) {
  const vals = POOL.map((x) => ({ cd: x.cd, v: get(x.snap) })).filter((x) => x.v != null && Number.isFinite(x.v as number)) as { cd: string; v: number }[];
  vals.sort((a, b) => (asc ? a.v - b.v : b.v - a.v));
  const idx = vals.findIndex((x) => x.cd === cd);
  return idx < 0 ? null : { r: idx + 1, n: vals.length };
}

export default function StoreDossier() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CouponPromo[];
  const stores = useMemo(() => FW_STORES.filter((s) => (FW_SNAPSHOTS[s.cd]?.salesPretax ?? 0) > 0)
    .sort((a, b) => (a.ini === b.ini ? 0 : a.ini ? -1 : 1)), []);
  const [cd, setCd] = useState(() => {
    const f = useStore.getState().takeFocusStore();
    const hit = f ? FW_STORES.find((s) => norm(s.name) === norm(f)) : null;
    return hit?.cd ?? stores[0]?.cd ?? "";
  });
  const [q, setQ] = useState("");

  const store = FW_STORES.find((s) => s.cd === cd);
  const s = FW_SNAPSHOTS[cd];
  const name = store?.name ?? "";
  const abc = abcMatch(name) ? ABC_REAL[abcMatch(name) as string] : null;
  const coupon = coupons.find((c) => c.cd === cd);
  const promo = promoTotal(cd);
  const hRank = happyRank(cd);
  const detect = FW_PROMO_DETECT[cd] ?? null;
  const detectSum = detect ? detect.items.reduce((a, x) => a + x.u, 0) : 0;
  const hodai = hasHodai(cd) ? hodaiEconomics(cd) : null;
  // 放題カテゴリ切替（全体/食べ飲み放題/食べ放題/飲み放題/パン食べ放題）
  const [hcat, setHcat] = useState("all");
  useEffect(() => { setHcat("all"); }, [cd]);
  const hKinds = useMemo(() => {
    if (!hodai) return [] as string[];
    const order = ["tabenomi", "tabe", "pan", "nomi"];
    const present = Array.from(new Set(hodai.plans.filter((p) => p.kind !== "ext").map((p) => p.kind)));
    return present.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }, [hodai]);
  const hAgg = (kinds: string[]) => {
    const all = (hodai?.plans ?? []).filter((p) => p.kind !== "ext" && kinds.includes(p.kind));
    const ok = all.filter((p) => p.costPerHead != null);
    const sales = ok.reduce((s, p) => s + p.salesIn, 0);
    const cost = ok.reduce((s, p) => s + (p.costPerHead as number) * p.uses, 0);
    const uses = all.reduce((s, p) => s + p.uses, 0);
    return { sales, cost, uses, ratio: sales > 0 ? (cost / sales) * 100 : null, incomplete: ok.length < all.length };
  };
  const mc = FW_MENU_COST[cd];
  const zeroCost = mc?.zeroCost ?? [];           // 上位サンプル（最大12件）
  const zeroCostCount = mc?.zeroCostCount ?? 0;  // 全件数
  const zeroCostSum = mc?.zeroCostSum ?? 0;      // 全件の売上合計

  const shownStores = useMemo(() => {
    const kw = norm(q);
    return stores.filter((st) => !kw || norm(st.name).includes(kw) || st.cd.includes(kw));
  }, [stores, q]);

  // 順位
  const rk = {
    sales: rankOf(cd, (x) => x.salesPretax, false),
    cost: rankOf(cd, (x) => x.costRate, false),   // 高い順
    kyaku: rankOf(cd, (x) => x.kyaku, false),
    tanka: rankOf(cd, (x) => x.kyakutanka, false),
    yoyK: rankOf(cd, (x) => x.yoyKyaku, false),
  };

  // 業態構成（ABC・期間）
  const catShare = useMemo(() => {
    if (!abc) return null;
    const sums = CATS.map(([k, label]) => {
      const arr = (abc[k] ?? []).slice(0, ABC_MONTHS_WITH_DATA);
      return { label, u: arr.reduce((a, r) => a + r.uriage, 0) };
    });
    const tot = sums.reduce((a, x) => a + x.u, 0);
    return tot > 0 ? sums.map((x) => ({ ...x, pct: (x.u / tot) * 100 })).sort((a, b) => b.pct - a.pct) : null;
  }, [abc]);

  // 時間帯・曜日
  const bandTot = s ? BANDS.reduce((a, [k]) => a + (s.bands[k] || 0), 0) : 0;
  const dowTot = s ? DOW.reduce((a, d) => a + (s.dow?.[d] || 0), 0) : 0;
  const topBand = s ? [...BANDS].map(([k, l]) => ({ l, v: s.bands[k] || 0 })).sort((a, b) => b.v - a.v)[0] : null;
  const topDow = s ? DOW.map((d) => ({ d, v: s.dow?.[d] || 0 })).sort((a, b) => b.v - a.v)[0] : null;
  const weekendShare = s && dowTot ? ((s.dow?.["土"] || 0) + (s.dow?.["日"] || 0)) / dowTot * 100 : 0;

  // 自動示唆
  const insights = useMemo(() => {
    if (!s) return [];
    const out: { tone: "good" | "warn" | "info"; text: string }[] = [];
    const q20 = (r: { r: number; n: number } | null) => r && r.r <= Math.max(1, Math.ceil(r.n * 0.2));
    const b20 = (r: { r: number; n: number } | null) => r && r.r > Math.floor(r.n * 0.8);
    if (q20(rk.cost)) out.push({ tone: "warn", text: `原価率が高い（全${rk.cost!.n}店中 ${rk.cost!.r}位・${s.costRate}%）。メニュー/原価の見直し余地` });
    else if (b20(rk.cost)) out.push({ tone: "good", text: `原価率が低い（全${rk.cost!.n}店中 下から ${rk.cost!.n - rk.cost!.r + 1}位・${s.costRate}%）＝利益効率◎` });
    if (q20(rk.tanka)) out.push({ tone: "good", text: `客単価が高い（全${rk.tanka!.n}店中 ${rk.tanka!.r}位・${yen(s.kyakutanka)}）` });
    else if (b20(rk.tanka)) out.push({ tone: "info", text: `客単価が低め（${yen(s.kyakutanka)}）。セット/コース訴求で単価UV余地` });
    if (s.yoyKyaku != null && s.yoyKyaku < 100) out.push({ tone: "warn", text: `前年比 客数 ${s.yoyKyaku}%（前年割れ）＝要フォロー。近隣比較で要因を確認` });
    else if (s.yoyKyaku != null && s.yoyKyaku >= 110) out.push({ tone: "good", text: `前年比 客数 ${s.yoyKyaku}%＝好調。成功要因を横展開` });
    if (s.yoySales != null && s.yoySales < 100 && (s.yoyKyaku ?? 100) >= 100) out.push({ tone: "info", text: `客数は維持だが売上は前年割れ（${s.yoySales}%）＝客単価の低下に注意` });
    if (topBand && bandTot) { const sh = Math.round(topBand.v / bandTot * 100); if (sh >= 55) out.push({ tone: "info", text: `${topBand.l}帯に偏り（${sh}%）。他時間帯の開拓余地` }); }
    if (weekendShare >= 42) out.push({ tone: "info", text: `土日に集中（${weekendShare.toFixed(0)}%）。平日の底上げ施策が有効` });
    else if (weekendShare > 0 && weekendShare <= 26) out.push({ tone: "info", text: `平日型（土日 ${weekendShare.toFixed(0)}%）。週末集客の余地` });
    if (catShare && catShare[0] && catShare[0].pct >= 95) out.push({ tone: "info", text: `売上が${catShare[0].label}に集中（${catShare[0].pct.toFixed(0)}%）。FW部門設定で業態分解の精度UP余地` });
    if (!coupon || !(coupon.tabelog || coupon.gnavi || coupon.hotpepper || coupon.google || coupon.enkaiPlan)) out.push({ tone: "warn", text: "媒体クーポン/宴会の打ち出しが未登録。媒体クーポンで登録を" });
    if (promo && promo.hu > 0 && hRank) out.push({ tone: hRank.r <= 3 ? "good" : "info", text: `ハッピーアワー関与 ¥${Math.round(promo.hu).toLocaleString()}（全${hRank.n}店中 ${hRank.r}位・${promo.hq.toLocaleString()}件）。HA原資と来店効果の検証余地` });
    if (promo && (promo.cq > 0 || promo.discN > 0)) {
      const couponTotal = promo.cq * (s.kyakutanka || 0) + promo.discS;
      const share = promo.allS > 0 ? (couponTotal / promo.allS) * 100 : null;
      out.push({ tone: "info", text: `クーポン関与売上 約¥${Math.round(couponTotal).toLocaleString()}（メニュー型${promo.cq.toLocaleString()}件＋値引${promo.discN.toLocaleString()}組）${share != null ? `＝売上の約${share.toFixed(1)}%` : ""}。媒体クーポンで月別推移を確認` });
    }
    if (detect && detect.items.length > 0) out.push({ tone: "info", text: `販促候補（限定/フェア/季節＝年間通して出ていないメニュー）${detect.items.length}種・計¥${Math.round(detectSum).toLocaleString()}。期間限定メニューの寄与を検証余地` });
    if (hodai && hodai.perHead != null) out.push({ tone: "info", text: `${hodai.model === "override" ? "放題あり（複数プラン）" : hodai.perHead != null ? `${kindLabel(hodai.tabenomiUses > 0 ? "tabenomi" : "tabe")} 一人原価 約¥${hodai.perHead.toLocaleString()}（税抜${hodai.costRatio != null ? `・原価率${hodai.costRatio}%` : ""}）` : ""}。昼限定・価格設計の検討材料に` });
    if (zeroCostCount > 0) out.push({ tone: "warn", text: `0円原価の商品が${zeroCostCount}件（売上あり・原価未設定の疑い／計¥${Math.round(zeroCostSum).toLocaleString()}）。FWで原価登録を` });
    return out;
  }, [s, rk, topBand, bandTot, weekendShare, catShare, coupon, promo, hRank, detect, detectSum, hodai, zeroCostCount, zeroCostSum]);

  const goStore = (k: string) => { useStore.getState().setFocusStore(abcMatch(name) ?? name); if (typeof location !== "undefined") location.hash = k; };

  if (!s) return <div className="pg"><div className="page-head"><h2>店舗カルテ</h2></div><div className="card muted" style={{ padding: 16 }}>収集済みの店舗がありません。</div></div>;

  const rkLabel = (r: { r: number; n: number } | null) => r ? `全${r.n}店中 ${r.r}位` : "—";

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗カルテ</h2>
        <span className="sp">1店＝1画面。FW実績・順位・業態・時間帯/曜日・クーポン・自動示唆を一望（{s.period}）</span>
      </div>

      {/* 店舗選択 */}
      <div className="card abc-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
        <label className="abc-field cp-search" style={{ flex: "1 1 220px" }}>
          <span>店舗検索</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="店名・cdで検索" />
        </label>
        <label className="abc-field" style={{ flex: "1 1 240px" }}>
          <span>店舗（収集済 {stores.length}店・イニシエート優先）</span>
          <select value={cd} onChange={(e) => { setCd(e.target.value); }} size={1}>
            {shownStores.map((st) => <option key={st.cd} value={st.cd}>{st.ini ? "★" : "・"}{st.name}</option>)}
          </select>
        </label>
        <span className="exp-bar">
          <button className="exp-btn" onClick={() => goStore("neighbor")}><Icon name="Scale" size={12} />近隣比較</button>
          {abc && <button className="exp-btn" onClick={() => goStore("abc")}><Icon name="BarChart3" size={12} />ABC分析</button>}
          <button className="exp-btn" onClick={() => goStore("coupon")}><Icon name="Ticket" size={12} />媒体クーポン</button>
          <button className="exp-btn" onClick={() => {
            const rows: (string | number)[][] = [
              ["店舗", name], ["cd", cd], ["期間", s.period], [],
              ["指標", "値", "全店順位"],
              ["総売上(税抜)", s.salesPretax, rkLabel(rk.sales)],
              ["原価率%", s.costRate, rkLabel(rk.cost)],
              ["客数", s.kyaku, rkLabel(rk.kyaku)],
              ["客単価(税込)", s.kyakutanka, rkLabel(rk.tanka)],
              ["前年比客数%", s.yoyKyaku ?? "", rkLabel(rk.yoyK)],
              ["前年比売上%", s.yoySales ?? "", ""], [],
              ["メニュー型クーポン件数", promo?.cq ?? 0, "FW期間"],
              ["メニュー型クーポン実売上", promo?.cu ?? 0, ""],
              ["メニュー型クーポン関与売上(件数×客単価)", Math.round((promo?.cq ?? 0) * (s.kyakutanka || 0)), ""],
              ["値引クーポン_レシート数", promo?.discN ?? 0, ""],
              ["値引クーポン_客数", promo?.discK ?? 0, ""],
              ["値引クーポン_会計全額", promo?.discS ?? 0, ""],
              ["クーポン関与売上_合計", Math.round((promo?.cq ?? 0) * (s.kyakutanka || 0) + (promo?.discS ?? 0)), ""],
              ["売上寄与率%", promo && promo.allS > 0 ? (((promo.cq * (s.kyakutanka || 0) + promo.discS) / promo.allS) * 100).toFixed(1) : "", ""],
              ["ネット予約/決済(HPG等)_組", promo?.kakeN ?? 0, ""],
              ["ネット予約/決済(HPG等)_会計全額", promo?.kakeS ?? 0, ""],
              ["ハッピーアワー件数", promo?.hq ?? 0, hRank ? `全${hRank.n}店中${hRank.r}位` : ""],
              ["ハッピーアワー実売上", promo?.hu ?? 0, ""], [],
              ["販促候補メニュー（限定/フェア/季節）", detect ? `${detect.items.length}種` : "0種", detect ? `計¥${Math.round(detectSum).toLocaleString()}` : ""],
              ["メニュー名", "出現月", "件数", "実売上"],
              ...(detect?.items ?? []).map((x) => [x.nm, x.months.map((mm) => MNAME[mm]).join("・"), x.q, x.u]),
              [],
              ["自動示唆"], ...insights.map((i) => [i.text]),
            ];
            downloadCsv(`店舗カルテ_${name}_${todayTag()}`, rows);
          }}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="dsr-head">
        <div><span className="dsr-name">{store?.ini ? "★ " : ""}{name}</span><span className="dsr-cd">cd {cd}{store?.ini ? " · イニシエート" : " · グループ会社"} · 最終収集 {s.collectedAt?.slice(0, 10) ?? "—"}</span></div>
      </div>

      {/* KPI＋順位 */}
      <div className="dsr-kpis">
        {[
          { k: "総売上（税抜）", v: man(s.salesPretax), r: rk.sales, asc: false },
          { k: "原価率", v: s.costRate + "%", r: rk.cost, asc: true, warnHigh: true },
          { k: "客数", v: s.kyaku.toLocaleString(), r: rk.kyaku, asc: false },
          { k: "客単価（税込）", v: yen(s.kyakutanka), r: rk.tanka, asc: false },
          { k: "前年比 客数", v: s.yoyKyaku != null ? s.yoyKyaku + "%" : "—", yoy: s.yoyKyaku },
          { k: "前年比 売上", v: s.yoySales != null ? s.yoySales + "%" : "—", yoy: s.yoySales },
        ].map((m, i) => (
          <div key={i} className="card dsr-kpi">
            <div className="dsr-kpi-k">{m.k}</div>
            <div className="dsr-kpi-v" style={{ color: m.yoy != null ? (m.yoy >= 100 ? "var(--ok)" : "var(--crit)") : undefined }}>{m.v}</div>
            {m.r && <div className="dsr-kpi-r">{m.warnHigh && m.r.r <= Math.ceil(m.r.n * 0.2) ? "⚠ " : ""}全{m.r.n}店中 <b>{m.r.r}</b>位</div>}
            {m.yoy != null && <div className="dsr-kpi-r">{m.yoy >= 100 ? "◎ 前年超" : "⚠ 前年割れ"}</div>}
          </div>
        ))}
      </div>

      {/* 自動示唆 */}
      <div className="card">
        <h3><span className="emoji">💡</span>自動示唆（このカルテから分かること）</h3>
        <div className="dsr-ins">
          {insights.length === 0 ? <span className="muted" style={{ fontSize: 12.5 }}>特筆すべき偏りはありません（各指標が平均域）。</span>
            : insights.map((i, n) => (
              <div key={n} className={"dsr-ins-row " + i.tone}>
                <span className="dsr-ins-mk">{i.tone === "good" ? "◎" : i.tone === "warn" ? "⚠" : "・"}</span>
                <span>{i.text}</span>
              </div>
            ))}
        </div>
      </div>

      {/* 食べ放題・飲み放題の一人原価 ＋ 0円原価アラート */}
      {(hodai || zeroCostCount > 0) && (
        <div className="card dsr-hodai">
          <h3><span className="emoji">🍲</span>食べ放題・飲み放題の原価{hodai ? `（${hodai.model === "internal" ? "原価内包型" : hodai.model === "cha" ? "¥0計上・放）飲）型" : hodai.model === "override" ? "複数プラン" : "推計"}）` : ""}</h3>
          {hodai && hodai.perHead != null && (
            <div className="dsr-hodai-head">
              <div className="dsr-hh-tile"><span className="k">一人原価(税抜)</span><b>{yen(hodai.perHead)}</b></div>
              {hodai.price != null && <div className="dsr-hh-tile"><span className="k">代表売価(税抜)</span><b>{yen(hodai.price)}</b></div>}
              {hodai.costRatio != null && <div className="dsr-hh-tile"><span className="k">原価率</span><b style={{ color: hodai.costRatio >= 40 ? "var(--crit)" : hodai.costRatio >= 33 ? "var(--warn)" : "var(--ok)" }}>{hodai.costRatio}%</b></div>}
            </div>
          )}
          {hodai && (hodai.food != null || hodai.drink != null) && (
            <div className="dsr-hh-bd">
              {hodai.food != null && (
                <div className="dsr-bd-row"><span className="l">🍖 料理（食べ放題）</span><b>{yen(hodai.food)}<span className="u">/人</span></b>
                  <span className="muted">{hodai.foodQtyPerHead != null ? `${hodai.foodQtyPerHead}皿/人 ・ ${yen(hodai.foodUnitCost!)}/皿` : "一皿内訳はFW要タグ"}</span></div>
              )}
              {hodai.drink != null && (
                <div className="dsr-bd-row"><span className="l">🍺 ドリンク（飲み放題）</span><b>{yen(hodai.drink)}<span className="u">/人</span></b>
                  <span className="muted">{hodai.drinkQtyPerHead != null ? `${hodai.drinkQtyPerHead}杯/人 ・ ${yen(hodai.drinkUnitCost!)}/杯` : "一杯内訳はFW要タグ"}</span></div>
              )}
            </div>
          )}
          {hodai && hodai.plans.filter((p) => p.kind !== "ext").length > 0 && (() => {
            const kinds = hcat === "all" ? hKinds : [hcat];
            const a = hAgg(kinds);
            const rc = (r: number | null) => r == null ? "var(--muted)" : r >= 40 ? "var(--crit)" : r >= 33 ? "var(--warn)" : "var(--ok)";
            return (
              <>
                {/* カテゴリ切替ボタン */}
                <div className="dsr-hcat-bar">
                  <button className={hcat === "all" ? "active" : ""} onClick={() => setHcat("all")}>全体</button>
                  {hKinds.map((k) => (
                    <button key={k} className={hcat === k ? "active" : ""} onClick={() => setHcat(k)}>{kindLabel(k)}</button>
                  ))}
                </div>
                {/* 選択カテゴリの合計 */}
                <div className="dsr-hcat-sum">
                  <span className="hl">{hcat === "all" ? "全体" : kindLabel(hcat)} 合計</span>
                  <span className="m">利用 <b>{a.uses.toLocaleString()}</b>件</span>
                  <span className="m">売上(税抜) <b>{yen(a.sales)}</b></span>
                  <span className="m">原価 <b>{yen(a.cost)}</b></span>
                  <span className="rt">合計原価率 <b style={{ color: rc(a.ratio) }}>{a.ratio != null ? a.ratio.toFixed(1) + "%" : "—"}</b></span>
                  {a.incomplete && <span className="muted" style={{ fontSize: 10.5 }}>※原価未確定プランは合計から除外</span>}
                </div>
                {/* 内訳（選択カテゴリのプラン） */}
                <div className="dsr-hodai-tbl">
                  <table>
                    <thead><tr><th>プラン</th><th>利用</th><th>売上(税抜)</th><th>売価(税抜)</th><th>一人原価</th><th>原価率</th><th>根拠</th></tr></thead>
                    <tbody>
                      {hodai.plans.filter((p) => p.kind !== "ext" && (hcat === "all" || p.kind === hcat)).map((p, i) => (
                        <tr key={i}>
                          <td className="nm"><span className="kb">{kindLabel(p.kind)}</span>{p.nm}</td>
                          <td>{p.uses.toLocaleString()}</td>
                          <td>{yen(p.salesIn)}</td>
                          <td>{p.priceX > 0 ? yen(p.priceX) : "—"}</td>
                          <td>{p.costPerHead != null ? yen(p.costPerHead) : "要確認"}</td>
                          <td style={{ color: rc(p.costRatio) }}>{p.costRatio != null ? p.costRatio + "%" : "—"}</td>
                          <td><span className={`dsr-basis b-${p.basis}`}>{p.basis}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()}
          {hodai && <div className="dsr-hodai-note">{hodai.note}</div>}

          {zeroCostCount > 0 && (
            <div className="dsr-zero">
              <div className="dsr-zero-h"><Icon name="TriangleAlert" size={14} style={{ color: "var(--crit)" }} />0円原価の商品 <b>{zeroCostCount}件</b>（売上あり・原価未設定の疑い／計 {yen(zeroCostSum)}）</div>
              <div className="dsr-zero-list">
                {zeroCost.slice(0, 8).map((z, i) => (
                  <div key={i} className="dsr-zero-row"><span className="nm">{z.nm}</span><span className="muted">{z.q.toLocaleString()}点</span><b>{yen(z.u)}</b></div>
                ))}
                {zeroCostCount > 8 && <div className="muted" style={{ fontSize: 11 }}>ほか{zeroCostCount - 8}件（許可・アラートで全店一覧）</div>}
              </div>
              <div className="dsr-zero-foot">※ 原価0・売価&gt;0＝FWに原価未登録の疑い（席料/チャージ/値引/クーポン等の料金行は除外）。原価0・売価0は集計対象外。</div>
            </div>
          )}
        </div>
      )}

      <div className="grid2">
        {/* 時間帯・曜日 */}
        <div className="card">
          <h3><span className="emoji">🕒</span>時間帯・曜日の構成（客数比）</h3>
          <div className="dsr-sub">時間帯{topBand && bandTot ? `（最多：${topBand.l} ${Math.round(topBand.v / bandTot * 100)}%）` : ""}</div>
          {BANDS.map(([k, l]) => { const p = bandTot ? (s.bands[k] || 0) / bandTot * 100 : 0; return (
            <div key={k} className="dsr-bar"><span className="dsr-bar-l">{l}</span><span className="dsr-bar-t"><span className="dsr-bar-f" style={{ width: p + "%" }} /></span><span className="dsr-bar-v">{p.toFixed(1)}%</span></div>
          ); })}
          <div className="dsr-sub" style={{ marginTop: 8 }}>曜日{topDow && dowTot ? `（最多：${topDow.d} ${Math.round(topDow.v / dowTot * 100)}% ／ 土日 ${weekendShare.toFixed(0)}%）` : ""}</div>
          {DOW.map((d) => { const p = dowTot ? (s.dow?.[d] || 0) / dowTot * 100 : 0; return (
            <div key={d} className="dsr-bar"><span className="dsr-bar-l" style={{ color: d === "土" || d === "日" ? "var(--crit)" : undefined }}>{d}</span><span className="dsr-bar-t"><span className="dsr-bar-f" style={{ width: p + "%", background: d === "土" || d === "日" ? "var(--crit)" : undefined }} /></span><span className="dsr-bar-v">{p.toFixed(1)}%</span></div>
          ); })}
        </div>

        {/* 業態・クーポン */}
        <div className="card">
          <h3><span className="emoji">🍽️</span>業態構成・打ち出し</h3>
          <div className="dsr-sub">業態構成（ABC・期間）</div>
          {catShare ? catShare.filter((c) => c.pct > 0).map((c) => (
            <div key={c.label} className="dsr-bar"><span className="dsr-bar-l">{c.label}</span><span className="dsr-bar-t"><span className="dsr-bar-f" style={{ width: c.pct + "%" }} /></span><span className="dsr-bar-v">{c.pct.toFixed(1)}%</span></div>
          )) : <div className="muted" style={{ fontSize: 12 }}>ABC実データなし（イニシエート店のみ対応）。</div>}
          <div className="dsr-sub" style={{ marginTop: 10 }}>媒体クーポン／宴会の打ち出し</div>
          {coupon && (coupon.tabelog || coupon.gnavi || coupon.hotpepper || coupon.google || coupon.enkaiPlan) ? (
            <div style={{ fontSize: 12, color: "var(--fg)", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
              {[["食べログ", coupon.tabelog], ["ぐるなび", coupon.gnavi], ["HPG", coupon.hotpepper], ["Google", coupon.google], ["宴会", coupon.enkaiPlan]]
                .filter(([, v]) => v).map(([l, v]) => `【${l}】${(v as string).split("\n")[0].slice(0, 60)}${(v as string).length > 60 ? "…" : ""}`).join("\n")}
              <div style={{ marginTop: 4 }}><button className="exp-btn" onClick={() => goStore("coupon")}>媒体クーポンで全文 ›</button></div>
            </div>
          ) : <div className="muted" style={{ fontSize: 12 }}>未登録。<button className="exp-btn" onClick={() => goStore("coupon")}>媒体クーポンで登録 ›</button></div>}
          <div className="dsr-sub" style={{ marginTop: 10 }}>クーポン／ハッピーアワー実績（FW・期間）</div>
          {promo && (promo.cq > 0 || promo.hq > 0 || promo.discN > 0) ? (
            <div className="dsr-promo">
              <div className="dsr-promo-c"><span>メニュー型クーポン</span><b>{promo.cq.toLocaleString()}件</b><span className="muted">実売上 {yen(promo.cu)}／関与 約{yen(promo.cq * (s.kyakutanka || 0))}</span></div>
              <div className="dsr-promo-c"><span style={{ color: "var(--purple)" }}>値引クーポン</span><b>{promo.discN.toLocaleString()}組</b><span className="muted">会計全額 {yen(promo.discS)}／客数 {promo.discK.toLocaleString()}人</span></div>
              {(() => { const ct = promo.cq * (s.kyakutanka || 0) + promo.discS; const sh = promo.allS > 0 ? (ct / promo.allS) * 100 : null; return (
                <div className="dsr-promo-c"><span style={{ color: "var(--accent)" }}>クーポン関与売上 合計</span><b>{yen(ct)}</b><span className="muted">{sh != null ? `売上寄与率 約${sh.toFixed(1)}%` : ""}</span></div>
              ); })()}
              <div className="dsr-promo-c"><span style={{ color: "var(--warn)" }}>ハッピーアワー</span><b>{promo.hq.toLocaleString()}件</b><span className="muted">実売上 {yen(promo.hu)}{hRank ? `／全${hRank.n}店中${hRank.r}位` : ""}</span></div>
              {promo.kakeN > 0 && <div className="dsr-promo-c"><span className="muted">参考: ネット予約/決済(HPG等)</span><b className="muted">{promo.kakeN.toLocaleString()}組</b><span className="muted">{yen(promo.kakeS)}</span></div>}
              <button className="exp-btn" onClick={() => goStore("coupon")} style={{ marginTop: 2 }}><Icon name="Search" size={11} />各クーポンの関与を見る ›</button>
            </div>
          ) : <div className="muted" style={{ fontSize: 12 }}>FWにクーポン/ハッピーアワーの実績なし。</div>}
          <div className="dsr-sub" style={{ marginTop: 10 }}>販促候補メニュー（限定・フェア・季節＝年間通して出ていない）{detect && detect.items.length > 0 ? `／${detect.items.length}種 計${yen(detectSum)}` : ""}</div>
          {detect && detect.items.length > 0 ? (
            <div style={{ fontSize: 12, color: "var(--fg)", lineHeight: 1.55 }}>
              {detect.items.slice(0, 8).map((x, i) => (
                <div key={i} className="dsr-det"><span className="dsr-det-nm">{x.nm}</span><span className="muted">{x.months.map((mm) => MNAME[mm]).join("・")} / {x.q.toLocaleString()}件</span><b>{yen(x.u)}</b></div>
              ))}
              {detect.items.length > 8 && <div className="muted" style={{ fontSize: 11 }}>ほか{detect.items.length - 8}種（CSVに全件）</div>}
              <div className="muted" style={{ fontSize: 10.5, marginTop: 3 }}>※ 稼働{detect.opMonths}ヶ月中 出現{detect.thr}ヶ月以下・件数20以上。お通し/席料/クーポン/ハッピーは除外。</div>
            </div>
          ) : <div className="muted" style={{ fontSize: 12 }}>該当なし（主要メニューが通年販売）。</div>}
          <div className="dsr-sub" style={{ marginTop: 10 }}>売れ筋トップ5（税抜）</div>
          <div style={{ fontSize: 12, color: "var(--fg)", lineHeight: 1.6 }}>
            {(s.top ?? []).slice(0, 5).map((t, i) => <div key={i}>{i + 1}. {t.nm}<span className="muted"> {man(t.sales)}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

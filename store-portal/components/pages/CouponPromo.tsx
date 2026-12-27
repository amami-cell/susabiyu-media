"use client";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useMutate } from "@/lib/useMutate";
import { Icon } from "../Icon";
import { COUPON_MONTHS } from "@/lib/couponData";
import { ABC_REAL } from "@/lib/abcReal";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { FW_PROMO_LINES } from "@/lib/promoLines";
import { FW_PROMO_DETECT } from "@/lib/promoDetect";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { computeRoi, latestPromoMonth, FEE_MEDIA, type RoiResult } from "@/lib/roi";
import { discountDetail, discountMediaPrevYear, hasDiscountData } from "@/lib/discount";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const MNM = ["", "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
import type { CouponPromo as CP } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const mLabel = (m: string) => parseInt(m.slice(5), 10) + "月";

// 宴会関与売上(税抜) = ABC分析の「宴会・コース」＋「飲み放題」当月売上（FW部門未設定のためメニュー名分類ベース）
function enkaiSales(store: string, monthIdx: number): number {
  const y = ABC_REAL[store];
  if (!y) return 0;
  const e = y.enkai?.[monthIdx]?.uriage ?? 0;
  const n = y.nomihodai?.[monthIdx]?.uriage ?? 0;
  return e + n;
}
// FWクーポン/ハッピー 当月実績（cd→月）
function fwPromo(cd: string, month: string) {
  return FW_PROMO[cd]?.months?.[month] ?? null;
}
// FW 会計明細（レシート）当月実績（cd→月）: all=全会計, disc=値引クーポン, kake=ネット予約決済
function fwRcpt(cd: string, month: string) {
  return FW_PROMO_RCPT[cd]?.months?.[month] ?? null;
}
// FW クーポン/ハッピー 個別行明細（cd→月）: coupon[], happy[]（各 {nm,q,u}）
function fwLines(cd: string, month: string) {
  return FW_PROMO_LINES[cd]?.months?.[month] ?? null;
}

const MEDIA: { key: keyof CP; label: string }[] = [
  { key: "tabelog", label: "食べログ" },
  { key: "gnavi", label: "ぐるなび" },
  { key: "hotpepper", label: "ホットペッパー" },
  { key: "google", label: "Google／その他" },
];
// 別ページ（ABC分析／近隣比較）へ、その店舗を引き継いでワンクリック遷移
function goStore(page: string, store: string) {
  useStore.getState().setFocusStore(store);
  if (typeof location !== "undefined") location.hash = page;
}

export default function CouponPromo() {
  const rows = (useStore((s) => s.collections.couponPromo) ?? []) as CP[];
  const mutate = useMutate();
  // 既定の対象月＝FW実績が入っている最新月（無ければ最終月）
  const latestWithData = useMemo(() => {
    return latestPromoMonth();
  }, []);
  const [month, setMonth] = useState(latestWithData);
  const monthIdx = COUPON_MONTHS.indexOf(month);
  const [editId, setEditId] = useState<string | null>(null);
  // 各クーポンの内訳の開閉。別ページから focusStore で来たらその店を開いて絞り込む
  const [expandId, setExpandId] = useState<string | null>(null);
  const [q, setQ] = useState(() => {
    const f = useStore.getState().takeFocusStore();
    if (f) { const hit = rows.find((r) => r.store.replace(/[\s　]/g, "") === f.replace(/[\s　]/g, "")); if (hit) { setTimeout(() => setExpandId(hit.id), 0); return hit.store; } }
    return "";
  });
  // 調べやすさ：絞り込み・並べ替え
  const [filt, setFilt] = useState<"all" | "filled" | "unfilled" | "tabelog" | "gnavi" | "hotpepper" | "enkai" | "happy">("all");
  const [sortBy, setSortBy] = useState<"name" | "coupon" | "happy" | "enkai" | "kyakutanka">("name");
  // 販促ROI試算の前提（画面で調整可・すべて推定値）
  const [kani, setKani] = useState(40);       // カニバリ率%（クーポンが無くても来ていた割合）
  const [genshiMenu, setGenshiMenu] = useState(10); // 原資率%(メニュー型)＝無料/割引メニューの原価相当（粗利ベース）
  const [genshiDisc, setGenshiDisc] = useState(8);  // 原資率%(値引型)＝値引額面／会計全額比（額面ベース）
  const [baitai, setBaitai] = useState(30000);// 媒体掲載費（円/店・月）
  const [roiOpen, setRoiOpen] = useState(true);

  // 各店の当月指標を一括算出（クーポン件数/関与/実売上・ハッピー・宴会・受注レベル関与・寄与率）
  const metrics = useMemo(() => {
    type M = {
      uses: number; coupon: number; couponReal: number; happyQ: number; happyReal: number; enkai: number;
      discN: number; discK: number; discS: number; kakeN: number; kakeK: number; kakeS: number;
      allS: number; allK: number; couponTotal: number; salesShare: number | null; kyakuShare: number | null;
      filled: boolean; fromFw: boolean; fromRcpt: boolean;
    };
    const m: Record<string, M> = {};
    for (const r of rows) {
      const fw = fwPromo(r.cd, month);
      const rc = fwRcpt(r.cd, month);
      const uses = fw ? fw.cq : (r.counts?.[month] ?? 0);
      const menuCoupon = uses * (r.kyakutanka || 0);     // メニュー型クーポン関与売上（件数×客単価）
      const discS = rc ? rc.discS : 0;                   // 値引クーポン関与売上（会計全額・税込）
      const couponTotal = menuCoupon + discS;            // クーポン関与売上 合計
      m[r.id] = {
        uses, coupon: menuCoupon, couponReal: fw ? fw.cu : 0, happyQ: fw ? fw.hq : 0, happyReal: fw ? fw.hu : 0,
        enkai: enkaiSales(r.store, monthIdx),
        discN: rc ? rc.discN : 0, discK: rc ? rc.discK : 0, discS,
        kakeN: rc ? rc.kakeN : 0, kakeK: rc ? rc.kakeK : 0, kakeS: rc ? rc.kakeS : 0,
        allS: rc ? rc.allS : 0, allK: rc ? rc.allK : 0, couponTotal,
        salesShare: rc && rc.allS > 0 ? (couponTotal / rc.allS) * 100 : null,
        kyakuShare: rc && rc.allK > 0 ? (rc.discK / rc.allK) * 100 : null,
        filled: !!(r.tabelog || r.gnavi || r.hotpepper || r.google || r.enkaiPlan),
        fromFw: !!fw, fromRcpt: !!rc,
      };
    }
    return m;
  }, [rows, month, monthIdx]);

  // 当月サマリー（全店合計）
  const sum = useMemo(() => {
    let coupon = 0, couponReal = 0, happyReal = 0, happyQ = 0, enkai = 0, uses = 0, filled = 0;
    let discS = 0, discN = 0, discK = 0, kakeS = 0, kakeN = 0, kakeK = 0, allS = 0, allK = 0;
    for (const r of rows) {
      const x = metrics[r.id];
      coupon += x.coupon; couponReal += x.couponReal; happyReal += x.happyReal; happyQ += x.happyQ; enkai += x.enkai; uses += x.uses; if (x.filled) filled++;
      discS += x.discS; discN += x.discN; discK += x.discK; kakeS += x.kakeS; kakeN += x.kakeN; kakeK += x.kakeK; allS += x.allS; allK += x.allK;
    }
    const couponTotal = coupon + discS;
    return {
      coupon, couponReal, happyReal, happyQ, enkai, uses, filled,
      discS, discN, discK, kakeS, kakeN, kakeK, allS, allK, couponTotal,
      salesShare: allS > 0 ? (couponTotal / allS) * 100 : null,
      kyakuShare: allK > 0 ? (discK / allK) * 100 : null,
    };
  }, [rows, metrics]);

  // 販促ROI試算（当月・クーポン関与がある店のみ）
  // 粗利ROI ＝ 増分粗利 −（原資 ＋ 媒体費）。増分粗利 ＝ 関与売上(税抜)×(1−カニバリ率)×粗利率
  const roi = useMemo(() => {
    type RItem = { r: CP } & RoiResult;
    const list: RItem[] = [];
    const a = { kani, genshiMenu, genshiDisc, baitai };
    for (const r of rows) {
      const dd = discountDetail(r.cd, month);
      const ga = dd.hasData ? dd.media : undefined; // 媒体系クーポンの実測値引額（スタッフ割・直接入力は除外。未収集は推計にフォールバック）
      const res = computeRoi(metrics[r.id].coupon, metrics[r.id].discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, a, ga);
      if (!res) continue;
      list.push({ r, ...res });
    }
    list.sort((a, b) => a.roiVal - b.roiVal); // 赤字・止めるべきを上に
    const totalRoi = list.reduce((s, v) => s + v.roiVal, 0);
    const totalInc = list.reduce((s, v) => s + v.incGross, 0);
    const nGood = list.filter((v) => v.state === "good").length;
    const nWarn = list.filter((v) => v.state === "warn").length;
    const nStop = list.filter((v) => v.state === "stop").length;
    const stopLoss = list.filter((v) => v.state === "stop").reduce((s, v) => s - v.roiVal, 0); // 止めれば回避できる月損
    const nReal = list.filter((v) => v.genshiReal).length;
    return { list, totalRoi, totalInc, nGood, nWarn, nStop, stopLoss, nReal };
  }, [rows, metrics, kani, genshiMenu, genshiDisc, baitai, month]);

  // 値引・クーポン実測の内訳（当月・媒体系クーポンがある店）
  const discList = useMemo(() => {
    return rows.map((r) => {
      const dd = discountDetail(r.cd, month);
      const py = discountMediaPrevYear(r.cd, month);
      return { r, dd, py };
    }).filter((x) => x.dd.hasData && x.dd.media > 0).sort((a, b) => b.dd.media - a.dd.media);
  }, [rows, month]);
  const discAnyData = useMemo(() => rows.some((r) => hasDiscountData(r.cd)), [rows]);

  // 当月 関与売上ランキング（クーポン＋宴会の合計・トップ5）
  const ranking = useMemo(() =>
    [...rows].map((r) => ({ r, ...metrics[r.id], total: metrics[r.id].coupon + metrics[r.id].enkai }))
      .filter((x) => x.total > 0).sort((a, b) => b.total - a.total).slice(0, 5)
  , [rows, metrics]);

  // 当月 ハッピーアワー 実売上トップ5
  const happyRank = useMemo(() =>
    [...rows].map((r) => ({ r, ...metrics[r.id] })).filter((x) => x.happyReal > 0)
      .sort((a, b) => b.happyReal - a.happyReal).slice(0, 5)
  , [rows, metrics]);

  // 全店横断の販促候補（限定/フェア/季節＝年間通して出ていないメニュー）。期間通算（月選択に非依存）
  const detectRank = useMemo(() => {
    const items: { store: string; cd: string; nm: string; months: number[]; q: number; u: number }[] = [];
    const byStore: { store: string; cd: string; n: number; u: number }[] = [];
    let totU = 0, totN = 0;
    for (const r of rows) {
      const d = FW_PROMO_DETECT[r.cd];
      if (!d || !d.items.length) continue;
      let su = 0;
      for (const it of d.items) { items.push({ store: r.store, cd: r.cd, nm: it.nm, months: it.months, q: it.q, u: it.u }); su += it.u; totU += it.u; totN++; }
      byStore.push({ store: r.store, cd: r.cd, n: d.items.length, u: su });
    }
    return {
      items: items.sort((a, b) => b.u - a.u).slice(0, 12),
      byStore: byStore.sort((a, b) => b.u - a.u).slice(0, 5),
      totU, totN, stores: byStore.length,
    };
  }, [rows]);

  // 表示する店舗（検索→絞り込み→並べ替え）
  const shown = useMemo(() => {
    const qq = q.replace(/[\s　]/g, "");
    let list = rows.filter((r) => {
      if (qq && !(r.store + r.cd).replace(/[\s　]/g, "").includes(qq)) return false;
      const x = metrics[r.id];
      if (filt === "filled") return x.filled;
      if (filt === "unfilled") return !x.filled;
      if (filt === "tabelog") return !!r.tabelog;
      if (filt === "gnavi") return !!r.gnavi;
      if (filt === "hotpepper") return !!r.hotpepper;
      if (filt === "enkai") return !!r.enkaiPlan;
      if (filt === "happy") return x.happyQ > 0;
      return true;
    });
    const by: Record<string, (a: CP, b: CP) => number> = {
      name: () => 0,
      coupon: (a, b) => metrics[b.id].coupon - metrics[a.id].coupon,
      happy: (a, b) => metrics[b.id].happyReal - metrics[a.id].happyReal,
      enkai: (a, b) => metrics[b.id].enkai - metrics[a.id].enkai,
      kyakutanka: (a, b) => (b.kyakutanka || 0) - (a.kyakutanka || 0),
    };
    if (sortBy !== "name") list = [...list].sort(by[sortBy]);
    return list;
  }, [rows, metrics, q, filt, sortBy]);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>媒体クーポン</h2>
        <span className="sp">イニシエート全{rows.length}店 · 打ち出し＋月別の関与売上（クーポン・ハッピーアワーはFW実績を自動集計）</span>
      </div>

      {/* ツールバー：対象月・検索・絞り込み・並べ替え */}
      <div className="abc-toolbar cp-toolbar" style={{ marginBottom: 12 }}>
        <label className="abc-field">
          <span>対象月</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            {COUPON_MONTHS.map((m) => <option key={m} value={m}>{mLabel(m)}</option>)}
          </select>
        </label>
        <label className="abc-field cp-search">
          <span>店舗検索</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="店名・cdで検索" />
        </label>
        <label className="abc-field">
          <span>絞り込み</span>
          <select value={filt} onChange={(e) => setFilt(e.target.value as typeof filt)}>
            <option value="all">すべて</option>
            <option value="filled">登録済み</option>
            <option value="unfilled">未登録</option>
            <option value="tabelog">食べログあり</option>
            <option value="gnavi">ぐるなびあり</option>
            <option value="hotpepper">ホットペッパーあり</option>
            <option value="enkai">宴会打ち出しあり</option>
            <option value="happy">ハッピーアワー実績あり</option>
          </select>
        </label>
        <label className="abc-field">
          <span>並べ替え</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <option value="name">店舗順</option>
            <option value="coupon">クーポン関与売上↓</option>
            <option value="happy">ハッピーアワー売上↓</option>
            <option value="enkai">宴会関与売上↓</option>
            <option value="kyakutanka">客単価↓</option>
          </select>
        </label>
        <span className="muted" style={{ fontSize: 12, alignSelf: "center" }}>{shown.length}/{rows.length}店</span>
        <span className="exp-bar">
          <button className="exp-btn" onClick={() => {
            const head = ["店舗", "cd", "客単価", `クーポン件数(${mLabel(month)})`, "メニュー型関与売上(件数×客単価)", "値引クーポン_レシート数", "値引クーポン_客数", "値引クーポン_会計全額", "クーポン関与売上合計", "売上寄与率%", "集客寄与率%(値引)", "ネット予約決済_レシート数", "ネット予約決済_会計全額", "月間総売上(税込)", "月間総客数", "ハッピー件数", "ハッピー実売上", "宴会関与売上(税抜)", "食べログ", "ぐるなび", "ホットペッパー", "Google/他", "宴会打ち出し", "出典"];
            const body = shown.map((r) => { const x = metrics[r.id]; return [r.store, r.cd, r.kyakutanka, x.uses, Math.round(x.coupon), x.discN, x.discK, x.discS, Math.round(x.couponTotal), x.salesShare != null ? x.salesShare.toFixed(1) : "", x.kyakuShare != null ? x.kyakuShare.toFixed(1) : "", x.kakeN, x.kakeS, x.allS, x.allK, x.happyQ, x.happyReal, Math.round(x.enkai), r.tabelog, r.gnavi, r.hotpepper, r.google, r.enkaiPlan, r.sources]; });
            downloadCsv(`媒体クーポン_${mLabel(month)}_${todayTag()}`, [head, ...body]);
          }}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {/* 販促ROI＝黒字・赤字・止めるべき。前提は画面で調整（すべて推定） */}
      <div className="card roi-card">
        <div className="roi-head">
          <div className="roi-title">
            <span className="emoji">💹</span>販促ROI（{mLabel(month)}）— 黒字・赤字・止めるべき
            <span className="roi-badge">{roi.nReal > 0 ? `値引原資 実測（${roi.nReal}店）` : "試算"}</span>
          </div>
          <button className="roi-toggle" onClick={() => setRoiOpen((v) => !v)}>
            {roiOpen ? "前提を隠す" : "前提を調整"}
          </button>
        </div>

        {roiOpen && (
          <div className="roi-assume">
            <label className="roi-field">
              <span>カニバリ率 <b>{kani}%</b></span>
              <input type="range" min={0} max={80} step={5} value={kani} onChange={(e) => setKani(+e.target.value)} />
              <small>クーポンが無くても来ていた割合（増分から除外）</small>
            </label>
            <label className="roi-field">
              <span>原資率・メニュー型 <b>{genshiMenu}%</b></span>
              <input type="range" min={0} max={30} step={1} value={genshiMenu} onChange={(e) => setGenshiMenu(+e.target.value)} />
              <small>無料/割引メニューの原価相当（粗利ベース）</small>
            </label>
            <label className="roi-field">
              <span>原資率・値引型 <b>{genshiDisc}%</b></span>
              <input type="range" min={0} max={30} step={1} value={genshiDisc} onChange={(e) => setGenshiDisc(+e.target.value)} />
              <small>値引額面／会計全額比（額面ベース）</small>
            </label>
            <label className="roi-field">
              <span>媒体費の既定 <b>{yen(baitai)}</b>/店・月</span>
              <input type="range" min={0} max={100000} step={5000} value={baitai} onChange={(e) => setBaitai(+e.target.value)} />
              <small>媒体別が未入力の店に適用する仮の額（実額は表で媒体別に入力）</small>
            </label>
          </div>
        )}

        <div className="roi-sum">
          <div className="roi-sum-c">
            <div className="roi-sum-v" style={{ color: roi.totalRoi >= 0 ? "var(--ok)" : "var(--crit)" }}>
              {roi.totalRoi >= 0 ? "+" : "−"}{man(Math.abs(roi.totalRoi))}
            </div>
            <div className="roi-sum-k">全店 推定粗利ROI（月）</div>
          </div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{roi.nGood}</div><div className="roi-sum-k">黒字の店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{roi.nWarn}</div><div className="roi-sum-k">赤字（見直し余地）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{roi.nStop}</div><div className="roi-sum-k">止めるべき</div></div>
          <div className="roi-sum-c">
            <div className="roi-sum-v" style={{ color: "var(--crit)" }}>{roi.stopLoss > 0 ? "−" + man(roi.stopLoss) : "—"}</div>
            <div className="roi-sum-k">止めれば回避できる月損</div>
          </div>
        </div>

        {roi.list.length > 0 ? (
          <div className="tbl-wrap">
            <table className="roi-tbl">
              <thead>
                <tr>
                  <th className="rowh">店舗</th>
                  <th>判定</th>
                  <th>関与売上<small>税込</small></th>
                  <th>粗利率</th>
                  <th>増分粗利<small>カニバリ控除後</small></th>
                  <th>原資</th>
                  {FEE_MEDIA.map((m) => <th key={m.key} className="roi-fee-h">{m.short}<small>円/月</small></th>)}
                  <th>媒体費計</th>
                  <th>粗利ROI<small>月</small></th>
                </tr>
              </thead>
              <tbody>
                {roi.list.map((v) => (
                  <tr key={v.r.id} className={`roi-row roi-${v.state}`}>
                    <td className="rowh">
                      <button className="roi-store" onClick={() => goStore("#neighbor", v.r.store)} title="近隣比較で見る">{v.r.store}</button>
                    </td>
                    <td>
                      <span className={`roi-pill roi-pill-${v.state}`}>
                        {v.state === "good" ? "黒字" : v.state === "warn" ? "赤字" : "止めるべき"}
                      </span>
                    </td>
                    <td className="num">{man(v.C)}</td>
                    <td className="num">{(v.g * 100).toFixed(0)}%{v.cr == null && <span className="roi-est">仮</span>}</td>
                    <td className="num">{man(v.incGross)}</td>
                    <td className="num" title={`メニュー型 −${yen(v.genshiMenuC)}／値引型 −${yen(v.genshiDiscC)}`}>−{man(v.genshiCost)}</td>
                    {FEE_MEDIA.map((m) => (
                      <td key={m.key} className="num roi-fee-cell">
                        <ChannelFeeInput
                          value={v.r.mediaFees?.[m.key]}
                          onSave={(n) => {
                            const cur = { ...(v.r.mediaFees ?? {}) };
                            if (n == null) delete cur[m.key]; else cur[m.key] = n;
                            mutate("couponPromo", v.r.id, { mediaFees: cur, updatedAt: new Date().toISOString().slice(0, 10) });
                          }}
                        />
                      </td>
                    ))}
                    <td className="num roi-fee-total">
                      −{yen(v.media)}{!v.mediaSet && <span className="roi-est" title="既定額を使用中（媒体別が未入力）">既定</span>}
                    </td>
                    <td className="num roi-final" style={{ color: v.roiVal >= 0 ? "var(--ok)" : "var(--crit)" }}>
                      {v.roiVal >= 0 ? "+" : "−"}{man(Math.abs(v.roiVal))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="roi-empty">{mLabel(month)}はクーポン関与売上の実績がありません。対象月を変えてください。</div>
        )}

        <div className="roi-note">
          ※ <b>粗利ROI ＝ 増分粗利 −（原資＋媒体費）</b>／
          増分粗利 ＝ 関与売上(税抜) ×（1−カニバリ率{kani}%）× 粗利率（＝1−FW原価率。データの無い店は70%）／
          <b>原資 ＝ メニュー型関与売上×{genshiMenu}%（粗利ベース・推計）＋ 値引型の原資</b>。
          <b>値引型の原資は収集済みの店は<span className="roi-est">FW実測の媒体系クーポン値引額</span></b>（食べログ/HP/ぐるなび/三井SPM等。<b>スタッフ割・手動値引は除外</b>）、未収集の店は 値引関与売上×{genshiDisc}% の推計。
          <b>黒字</b>＝ROIプラス／<b>赤字</b>＝原資・媒体費が利益を食う（見直せば黒字化余地）／<b>止めるべき</b>＝増分粗利が原資すら賄えず、出すほど損。
          <b>媒体費は食べログ/ぐるなび/HPGの月額を媒体別に入力</b>（空欄＝0、保存され次回も反映。合計がROIに反映。いずれも未入力の店は上の「既定」額で試算し<span className="roi-est">既定</span>と表示）。店名クリックで近隣比較へ。
        </div>
      </div>

      {/* 値引・クーポン 実測内訳（FW値割引/単品値引/サービス券の実額） */}
      {discAnyData && (
        <div className="card abc-detail">
          <h3 style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span><span className="emoji">🧾</span>媒体系クーポン 実測原資（{mLabel(month)}）</span>
            <span className="roi-badge">FW実測・媒体系のみ</span>
            {discList.length > 0 && (
              <span className="exp-bar" style={{ marginLeft: "auto" }}>
                <button className="exp-btn" onClick={() => {
                  const head = ["店舗", "媒体系原資", "社内系(除外)", "総値引", "前年比%(媒体系)", "主な媒体クーポン種別"];
                  const body = discList.map(({ r, dd, py }) => [r.store, Math.round(dd.media), Math.round(dd.internal), Math.round(dd.total), py ? (dd.media / py * 100).toFixed(1) : "", dd.mediaTypes.slice(0, 3).map((t) => `${t.name}(${yen(t.kingaku)})`).join(" ")]);
                  downloadCsv(`媒体系クーポン原資_${mLabel(month)}_${todayTag()}`, [head, ...body]);
                }}><Icon name="Download" size={12} />CSV</button>
              </span>
            )}
          </h3>
          {discList.length ? (
            <div className="tbl-wrap">
              <table className="abc-table cmp-table">
                <thead>
                  <tr><th className="rowh">店舗</th><th>媒体系原資<br /><span className="unit">ROI使用</span></th><th>社内系<br /><span className="unit">除外</span></th><th>前年比</th><th>主な媒体クーポン種別</th></tr>
                </thead>
                <tbody>
                  {discList.map(({ r, dd, py }) => {
                    const yp = py && py > 0 ? (dd.media / py) * 100 : null;
                    return (
                      <tr key={r.id}>
                        <td className="rowh"><b>{r.store}</b></td>
                        <td style={{ fontWeight: 800, color: "var(--blue)" }}>{yen(dd.media)}</td>
                        <td className="muted" style={{ fontSize: 12 }}>{yen(dd.internal)}<span className="unit"> スタッフ割・手動等</span></td>
                        <td style={{ fontWeight: 700, color: yp == null ? "var(--muted)" : yp >= 100 ? "var(--crit)" : "var(--ok)" }}>{yp == null ? "—" : (yp >= 100 ? "▲" : "▼") + yp.toFixed(0) + "%"}</td>
                        <td className="muted" style={{ fontSize: 12, maxWidth: 300, whiteSpace: "normal" }}>{dd.mediaTypes.slice(0, 3).map((t) => `${t.name} ${yen(t.kingaku)}`).join("・") || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <div className="roi-empty">{mLabel(month)}は媒体系クーポンの値引実績がありません。</div>}
          <div className="abc-note">
            ※ FW値割引明細の実額から<b>媒体系（食べログ／ホットペッパー／ぐるなび／三井SPM／各種クーポン等）のみ</b>を原資として抽出し、販促ROIに使用。
            <b>スタッフ割引・直接入力・名称未登録は「社内系」として除外</b>。前年比は媒体系原資の増減（<span style={{ color: "var(--crit)" }}>▲＝増</span>／<span style={{ color: "var(--ok)" }}>▼＝減</span>）。
          </div>
        </div>
      )}

      {/* クーポン効果（寄与率）＝クーポン単体が売上・集客にどこまで効いているか */}
      <div className="card cp-effect">
        <div className="cp-effect-h"><span className="emoji">🎯</span>クーポン効果（{mLabel(month)}・全店）— 売上・集客への寄与</div>
        <div className="cp-effect-grid">
          <div className="cp-eff">
            <div className="cp-eff-k">クーポン関与売上 合計</div>
            <div className="cp-eff-v">{man(sum.couponTotal)}</div>
            <div className="cp-eff-s">メニュー型 {man(sum.coupon)} ＋ 値引型 {man(sum.discS)}</div>
          </div>
          <div className="cp-eff">
            <div className="cp-eff-k">売上寄与率</div>
            <div className="cp-eff-v" style={{ color: "var(--purple)" }}>{sum.salesShare != null ? sum.salesShare.toFixed(1) + "%" : "—"}</div>
            <div className="cp-eff-s">月間総売上 {man(sum.allS)}（税込）に占める割合</div>
          </div>
          <div className="cp-eff">
            <div className="cp-eff-k">値引クーポン 関与客数</div>
            <div className="cp-eff-v">{sum.discK.toLocaleString()}<span style={{ fontSize: 13, color: "var(--muted)" }}> 人 / {sum.discN.toLocaleString()}組</span></div>
            <div className="cp-eff-s">クーポン利用 {sum.uses.toLocaleString()} 件（メニュー型・別途）</div>
          </div>
          <div className="cp-eff">
            <div className="cp-eff-k">集客寄与率（値引）</div>
            <div className="cp-eff-v" style={{ color: "var(--blue)" }}>{sum.kyakuShare != null ? sum.kyakuShare.toFixed(1) + "%" : "—"}</div>
            <div className="cp-eff-s">月間総客数 {sum.allK.toLocaleString()} 人に占める割合</div>
          </div>
        </div>
        <div className="cp-effect-note">
          ※ <b>クーポン関与＝「メニュー型クーポン（クーポン飲み放題/LINE等・件数×客単価の近似）」＋「値引クーポン（500円OFF等・適用レシートの会計全額）」</b>を合算。値引・ネット予約はFW会計明細でレシート単位（1レシート＝1組・会計全額）、メニュー型はFW ABCメニュー実績。<b>集客寄与率は値引クーポンのレシート客数ベース</b>（メニュー型は件数のみ・客数は別途）。
          <span className="muted"> 参考：ネット予約/キャッシュレス決済（HPGグルメ/PayPay等・売掛）＝{sum.kakeN.toLocaleString()}組・{man(sum.kakeS)}。※ 同一レシートがメニュー型クーポンと値引の両方を使った場合、合計は重複分だけ上振れ（参考値）。寄与率の分母は会計明細の税込総売上。</span>
        </div>
      </div>

      {/* 当月サマリー */}
      <div className="cp-kpis">
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Ticket" size={14} />クーポン関与売上（{mLabel(month)}・全店）</div>
          <div className="cp-kpi-v">{man(sum.coupon)}</div>
          <div className="cp-kpi-s">利用 {sum.uses.toLocaleString()} 件 × 各店客単価（メニュー型）</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Ticket" size={14} />クーポン実売上（{mLabel(month)}・FW）</div>
          <div className="cp-kpi-v">{man(sum.couponReal)}</div>
          <div className="cp-kpi-s">FWクーポンメニューの計上額</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Zap" size={14} />ハッピーアワー実売上（{mLabel(month)}・FW）</div>
          <div className="cp-kpi-v">{man(sum.happyReal)}</div>
          <div className="cp-kpi-s">利用 {sum.happyQ.toLocaleString()} 件（HA対象ドリンク等）</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Presentation" size={14} />宴会関与売上（{mLabel(month)}・税抜）</div>
          <div className="cp-kpi-v">{man(sum.enkai)}</div>
          <div className="cp-kpi-s">FW「宴会・コース＋飲み放題」当月売上</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="ClipboardCheck" size={14} />打ち出し登録済み</div>
          <div className="cp-kpi-v">{sum.filled}<span style={{ fontSize: 15, color: "var(--muted)" }}> / {rows.length} 店</span></div>
          <div className="cp-kpi-s">クーポン・宴会いずれか登録済み</div>
        </div>
      </div>

      <div className="grid2">
        {/* 関与売上ランキング（当月トップ5） */}
        <div className="card cp-rank">
          <div className="cp-rank-h"><span className="emoji">🏆</span>当月 関与売上トップ5（クーポン＋宴会）</div>
          {ranking.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5, padding: "4px 2px" }}>当月の関与売上がまだありません。</div>
          ) : (
            <div className="cp-rank-list">
              {ranking.map((x, i) => (
                <div key={x.r.id} className="cp-rank-row">
                  <span className="cp-rank-no">{i + 1}</span>
                  <button className="cp-rank-name" onClick={() => goStore("dossier", x.r.store)} title="店舗カルテで見る">{x.r.store}</button>
                  <span className="cp-rank-m" style={{ color: "var(--purple)" }}>クーポン {man(x.coupon)}</span>
                  <span className="cp-rank-m" style={{ color: "var(--blue)" }}>宴会 {man(x.enkai)}</span>
                  <span className="cp-rank-tot">計 {man(x.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* ハッピーアワー 実売上トップ5 */}
        <div className="card cp-rank">
          <div className="cp-rank-h"><span className="emoji">⚡</span>当月 ハッピーアワー 実売上トップ5</div>
          {happyRank.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5, padding: "4px 2px" }}>当月のハッピーアワー実績がまだありません。</div>
          ) : (
            <div className="cp-rank-list">
              {happyRank.map((x, i) => (
                <div key={x.r.id} className="cp-rank-row">
                  <span className="cp-rank-no">{i + 1}</span>
                  <button className="cp-rank-name" onClick={() => goStore("dossier", x.r.store)} title="店舗カルテで見る">{x.r.store}</button>
                  <span className="cp-rank-m" style={{ color: "var(--muted)" }}>{x.happyQ.toLocaleString()} 件</span>
                  <span className="cp-rank-tot" style={{ color: "var(--warn)" }}>{man(x.happyReal)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 全店横断 販促候補ランキング（限定/フェア/季節＝年間通して出ていないメニュー・期間通算） */}
      {detectRank.totN > 0 && (
        <div className="card cp-rank">
          <div className="cp-rank-h">
            <span className="emoji">🏷️</span>販促候補ランキング（全店横断・限定/フェア/季節・2026年1〜11月）
            <span className="muted" style={{ fontWeight: 400, fontSize: 11.5, marginLeft: 8 }}>{detectRank.stores}店・{detectRank.totN}種・計{man(detectRank.totU)}</span>
            <button className="exp-btn" style={{ marginLeft: "auto" }} onClick={() => {
              const rows2: (string | number)[][] = [["店舗", "メニュー", "出現月", "件数", "実売上"]];
              for (const r of rows) { const d = FW_PROMO_DETECT[r.cd]; if (!d) continue; for (const it of d.items) rows2.push([r.store, it.nm, it.months.map((mm) => MNM[mm]).join("・"), it.q, it.u]); }
              downloadCsv(`販促候補_全店_${todayTag()}`, rows2);
            }}><Icon name="Download" size={12} />全件CSV</button>
          </div>
          <div className="grid2">
            <div>
              <div className="cp-sub">メニュー横断トップ12（実売上）</div>
              <div className="cp-rank-list">
                {detectRank.items.map((x, i) => (
                  <div key={i} className="cp-rank-row">
                    <span className="cp-rank-no">{i + 1}</span>
                    <button className="cp-rank-name" onClick={() => goStore("dossier", x.store)} title="店舗カルテで見る">{x.nm}<span className="muted" style={{ fontSize: 10.5 }}> / {x.store}</span></button>
                    <span className="cp-rank-m muted" style={{ fontSize: 10.5 }}>{x.months.map((mm) => MNM[mm]).join("")}・{x.q}件</span>
                    <span className="cp-rank-tot" style={{ color: "var(--accent)" }}>{man(x.u)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="cp-sub">店別 販促候補 合計トップ5</div>
              <div className="cp-rank-list">
                {detectRank.byStore.map((x, i) => (
                  <div key={i} className="cp-rank-row">
                    <span className="cp-rank-no">{i + 1}</span>
                    <button className="cp-rank-name" onClick={() => goStore("dossier", x.store)} title="店舗カルテで見る">{x.store}</button>
                    <span className="cp-rank-m muted" style={{ fontSize: 11 }}>{x.n}種</span>
                    <span className="cp-rank-tot" style={{ color: "var(--accent)" }}>{man(x.u)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 8, lineHeight: 1.5 }}>※ ABCメニュー明細で「稼働月の1/3以下しか売れていない（＝通年でない）・件数20以上」のメニューを販促候補として抽出。お通し/席料/クーポン/ハッピーは除外。期間限定・フェア・季節・コース・キャンペーン等の寄与把握に。店名クリックで店舗カルテへ。</div>
        </div>
      )}

      <p className="cp-note">
        ※ <b>クーポン件数・ハッピーアワーはFW（ABCメニュー明細）から自動集計</b>（メニュー名が「クーポン」「ハッピー/アワー/HH」を含む行・税込実売上）。
        <b>クーポン関与売上＝当月クーポン件数 × 客単価</b>（FW税込・期間平均）の近似、<b>クーポン実売上／ハッピー実売上＝FWメニュー計上額</b>。
        <b>宴会関与売上＝ABC「宴会・コース」＋「飲み放題」当月売上（税抜）</b>。
        打ち出し文は各店カードの「編集」から更新できます（保存すると全員に反映）。
        <br />※ 件数は無料おまけ行（プレゼント等）も含む全クーポン行を計上。ランキングの「計」はクーポン関与と宴会関与の<b>単純合計</b>で、重複分だけ上振れする場合があります（参考値）。
      </p>

      {/* 店舗カード */}
      {shown.length === 0 && (
        <div className="card muted" style={{ padding: 16, fontSize: 13 }}>該当する店舗がありません（検索・絞り込み条件を見直してください）。</div>
      )}
      <div className="cp-list">
        {shown.map((r) => {
          const x = metrics[r.id];
          const editing = editId === r.id;
          return (
            <div key={r.id} className="card cp-card">
              <div className="cp-card-h">
                <div>
                  <span className="cp-store">{r.store}</span>
                  <span className="cp-cd">cd {r.cd} · 客単価 {yen(r.kyakutanka)}</span>
                  <span className="cp-jump">
                    <button onClick={() => goStore("dossier", r.store)} title="店舗カルテで見る"><Icon name="ClipboardList" size={11} />カルテ</button>
                    <button onClick={() => goStore("abc", r.store)} title="ABC分析で見る"><Icon name="BarChart3" size={11} />ABC</button>
                    <button onClick={() => goStore("neighbor", r.store)} title="近隣比較で見る"><Icon name="Scale" size={11} />近隣</button>
                  </span>
                </div>
                <button className="cp-edit" onClick={() => setEditId(editing ? null : r.id)}>
                  <Icon name={editing ? "ClipboardCheck" : "FilePenLine"} size={13} />{editing ? "閉じる" : "編集"}
                </button>
              </div>

              {/* 当月の関与売上（FW実績） */}
              <div className="cp-metrics">
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン件数（{mLabel(month)}）{x.fromFw && <span className="cp-fw">FW</span>}</span>
                  <span className="cp-metric-v">{x.uses.toLocaleString()}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン関与売上（件数×客単価）</span>
                  <span className="cp-metric-v" style={{ color: "var(--purple)" }}>{x.coupon > 0 ? yen(x.coupon) : "—"}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン実売上（FW）</span>
                  <span className="cp-metric-v">{x.couponReal > 0 ? yen(x.couponReal) : "—"}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">ハッピーアワー（{mLabel(month)}）</span>
                  <span className="cp-metric-v" style={{ color: "var(--warn)" }}>{x.happyReal > 0 ? `${yen(x.happyReal)}（${x.happyQ}件）` : "—"}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">値引クーポン（レシート・会計全額）{x.fromRcpt && <span className="cp-fw">FW</span>}</span>
                  <span className="cp-metric-v" style={{ color: "var(--purple)" }}>{x.discN > 0 ? `${yen(x.discS)}（${x.discN}組/${x.discK}人）` : "—"}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン売上寄与率 / 集客寄与率</span>
                  <span className="cp-metric-v">{x.salesShare != null ? x.salesShare.toFixed(1) + "%" : "—"}<span className="muted" style={{ fontSize: 11 }}> / {x.kyakuShare != null ? x.kyakuShare.toFixed(1) + "%" : "—"}</span></span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">宴会関与売上（税抜）</span>
                  <span className="cp-metric-v" style={{ color: "var(--blue)" }}>{x.enkai > 0 ? yen(x.enkai) : "—"}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">参考：ネット予約/決済（HPG等・売掛）</span>
                  <span className="cp-metric-v muted">{x.kakeN > 0 ? `${yen(x.kakeS)}（${x.kakeN}組）` : "—"}</span>
                </div>
              </div>

              {/* 各クーポンの内訳（個別行ごとの関与） */}
              {(() => {
                const ln = fwLines(r.cd, month);
                const cl = ln?.coupon ?? [], hl = ln?.happy ?? [];
                const open = expandId === r.id;
                if (!cl.length && !hl.length) return null;
                return (
                  <div className="cp-break">
                    <button className="cp-break-t" onClick={() => setExpandId(open ? null : r.id)}>
                      <Icon name={open ? "ChevronsLeft" : "Search"} size={12} />各クーポンの内訳（{cl.length + hl.length}種）{open ? " ▲" : " ▼"}
                    </button>
                    {(
                      <div className={`cp-break-body${open ? " is-open" : ""}`}>
                        {cl.length > 0 && <>
                          <div className="cp-break-h">クーポン（{mLabel(month)}・各クーポンの関与）</div>
                          <div className="cp-break-row cp-break-hd"><span>クーポン名</span><span>件数</span><span>関与売上</span><span>実売上</span></div>
                          {cl.map((l, i) => (
                            <div key={i} className="cp-break-row"><span className="cp-break-nm">{l.nm}</span><span>{l.q.toLocaleString()}</span><span style={{ color: "var(--purple)" }}>{yen(l.q * (r.kyakutanka || 0))}</span><span className="muted">{l.u > 0 ? yen(l.u) : "—"}</span></div>
                          ))}
                        </>}
                        {hl.length > 0 && <>
                          <div className="cp-break-h" style={{ marginTop: 6 }}>ハッピーアワー（{mLabel(month)}）</div>
                          <div className="cp-break-row cp-break-hd"><span>メニュー名</span><span>件数</span><span>実売上</span><span /></div>
                          {hl.map((l, i) => (
                            <div key={i} className="cp-break-row"><span className="cp-break-nm">{l.nm}</span><span>{l.q.toLocaleString()}</span><span style={{ color: "var(--warn)" }}>{yen(l.u)}</span><span /></div>
                          ))}
                        </>}
                        <div className="cp-break-note">※ 関与売上＝各クーポンの利用件数 × 当店客単価（{yen(r.kyakutanka)}）。実売上＝FWメニュー計上額（無料クーポンは¥0）。</div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 打ち出し内容 */}
              {!editing ? (
                <div className="cp-body">
                  <div className="cp-sub">クーポン打ち出し</div>
                  {MEDIA.map((m) => {
                    const val = (r[m.key] as string) || "";
                    return (
                      <div key={m.key} className="cp-line">
                        <span className="cp-tag">{m.label}</span>
                        <span className={"cp-val" + (val ? "" : " muted")}>{val || "未登録"}</span>
                      </div>
                    );
                  })}
                  <div className="cp-sub" style={{ marginTop: 8 }}>宴会打ち出し</div>
                  <div className="cp-line">
                    <span className="cp-tag">宴会・コース</span>
                    <span className={"cp-val" + (r.enkaiPlan ? "" : " muted")}>{r.enkaiPlan || "未登録"}</span>
                  </div>
                  {r.sources && <div className="cp-src">出典: {r.sources}</div>}
                </div>
              ) : (
                <EditForm row={r} onSave={(patch) => { mutate("couponPromo", r.id, { ...patch, updatedAt: new Date().toISOString().slice(0, 10) }); setEditId(null); }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 媒体別の月額入力（onBlur / Enter で保存。空欄＝未入力、数値＝実額）
function ChannelFeeInput({ value, onSave }: { value?: number; onSave: (n: number | null) => void }) {
  const [v, setV] = useState(value != null ? String(value) : "");
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setV(value != null ? String(value) : ""); }, [value, focused]);
  const commit = () => {
    setFocused(false);
    const t = v.replace(/[^\d.]/g, "");
    const n = t === "" ? null : Math.max(0, Math.round(Number(t) || 0));
    if (n !== (value ?? null)) onSave(n);
    else setV(value != null ? String(value) : "");
  };
  return (
    <input
      className="roi-fee-in roi-fee-ch"
      inputMode="numeric"
      value={v}
      placeholder="—"
      aria-label="媒体費（円/月）"
      onFocus={() => setFocused(true)}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
    />
  );
}

function EditForm({ row, onSave }: { row: CP; onSave: (patch: Partial<CP>) => void }) {
  const [f, setF] = useState({
    tabelog: row.tabelog, gnavi: row.gnavi, hotpepper: row.hotpepper,
    google: row.google, enkaiPlan: row.enkaiPlan, sources: row.sources,
  });
  const upd = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  return (
    <div className="cp-form">
      {MEDIA.map((m) => (
        <label key={m.key} className="cp-fld">
          <span>{m.label} クーポン</span>
          <input value={(f as never)[m.key] as string} onChange={(e) => upd(m.key as keyof typeof f, e.target.value)} placeholder="例：ご来店で生ビール1杯無料 / 10%OFF" />
        </label>
      ))}
      <label className="cp-fld">
        <span>宴会・コース打ち出し</span>
        <textarea rows={2} value={f.enkaiPlan} onChange={(e) => upd("enkaiPlan", e.target.value)} placeholder="例：忘年会コース 飲み放題120分付 4,000円〜" />
      </label>
      <label className="cp-fld">
        <span>出典URL・メモ</span>
        <input value={f.sources} onChange={(e) => upd("sources", e.target.value)} placeholder="確認した媒体ページのURL等" />
      </label>
      <div className="cp-form-foot">
        <button className="cp-save" onClick={() => onSave(f)}><Icon name="ClipboardCheck" size={13} />保存</button>
      </div>
    </div>
  );
}

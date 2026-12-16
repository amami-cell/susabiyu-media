// 「気になる数字」自動検知の共有ロジック（スポットライトとダッシュボードで共用）
import { FW_STORES, FW_STORE_BY_CD } from "./fwStores";
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_PROMO } from "./promoFw";
import { FW_PROMO_RCPT } from "./promoReceipt";
import { computeRoi, DEFAULT_ROI, latestPromoMonth } from "./roi";
import { discountActualOrNull } from "./discount";
import type { CouponPromo as CP } from "./types";

const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const PROMO_MONTH = latestPromoMonth();
export const PROMO_MLABEL = parseInt(PROMO_MONTH.slice(5), 10) + "月";

export type InsightItem = { cd: string; name: string; val: string; sev: number; tier: "crit" | "warn" };
export type InsightGroup = { key: string; title: string; items: InsightItem[] };

// 全店を走査し“見るべき異常値”をカテゴリ別に抽出
export function computeInsights(coupons: CP[]): InsightGroup[] {
  const decline: InsightItem[] = [], cost: InsightItem[] = [];
  for (const s of FW_STORES) {
    const sn = FW_SNAPSHOTS[s.cd]; if (!sn || sn.salesTaxIncl < 3e7) continue; // 稼働店のみ
    const ys = sn.yoySales, yk = sn.yoyKyaku;
    // 前年割れは「70〜100%未満」の実態ある下落のみ（0%＝前年データ無し等のノイズ除外）
    const sDown = ys != null && ys >= 70 && ys < 100, kDown = yk != null && yk >= 70 && yk < 100;
    if (sDown || kDown) {
      const worst = Math.min(sDown ? ys! : 100, kDown ? yk! : 100);
      decline.push({ cd: s.cd, name: s.name, val: `売上 ${ys != null ? ys.toFixed(0) : "—"}%・客数 ${yk != null ? yk.toFixed(0) : "—"}%`, sev: 100 - worst, tier: worst <= 92 ? "crit" : "warn" });
    }
    if (sn.costRate >= 31) cost.push({ cd: s.cd, name: s.name, val: sn.costRate.toFixed(1) + "%", sev: sn.costRate - 30, tier: sn.costRate >= 33 ? "crit" : "warn" });
  }
  const roi: InsightItem[] = [];
  for (const r of coupons) {
    const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
    const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
    const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI, discountActualOrNull(r.cd, PROMO_MONTH));
    if (res && res.state !== "good") roi.push({ cd: r.cd, name: FW_STORE_BY_CD[r.cd]?.name ?? r.store, val: `${res.state === "stop" ? "止めるべき " : ""}${res.roiVal >= 0 ? "+" : "−"}${man(Math.abs(res.roiVal))}/月`, sev: -res.roiVal / 10000 + (res.state === "stop" ? 50 : 0), tier: res.state === "stop" ? "crit" : "warn" });
  }
  const bySev = (a: InsightItem, b: InsightItem) => b.sev - a.sev;
  return [
    { key: "decline", title: "📉 売上・客数が前年割れ", items: decline.sort(bySev).slice(0, 4) },
    { key: "roi", title: "🎫 販促ROIが赤字・止めるべき", items: roi.sort(bySev).slice(0, 4) },
    { key: "cost", title: "🔺 原価率が高い", items: cost.sort(bySev).slice(0, 3) },
  ].filter((g) => g.items.length > 0);
}

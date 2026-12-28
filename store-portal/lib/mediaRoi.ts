// 媒体費ROI分析（全社横断）。各イニシ店のクーポン関与売上から増分粗利を出し、
// 原資＋媒体費を引いた「粗利ROI」を期間合計でランキング。lib/roi.computeRoi を再利用。
// 媒体費はユーザー入力のmediaFees（媒体クーポン画面）があればそれを、無ければ前提の
// 既定媒体費（¥/月）×稼働月数で推計。どの店に媒体投資を寄せると効くかを一覧で判断する。
import { FW_PROMO } from "./promoFw";
import { FW_PROMO_RCPT } from "./promoReceipt";
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORES } from "./fwStores";
import { COUPON_MONTHS } from "./couponData";
import { computeRoi, DEFAULT_ROI, FEE_MEDIA, type RoiAssumptions, type RoiState } from "./roi";

export type MediaRoiRow = {
  cd: string; name: string; ini: boolean;
  activeMonths: number;        // クーポン/値引の実績がある月数
  cq: number; discN: number;   // メニュー型クーポン件数・値引クーポン組数（期間合計）
  C: number;                   // クーポン関与売上（税込・期間合計）
  kyakutanka: number; costRate: number | null;
  incGross: number;            // 増分粗利（税抜・カニバリ控除後）
  genshiCost: number;          // 原資（メニュー型＋値引型）
  media: number;               // 媒体費（実入力 or 既定×稼働月）
  mediaSet: boolean;           // 実媒体費が入っているか
  varProfit: number;           // 変動利益（媒体費前）
  roi: number;                 // 粗利ROI ＝ varProfit − media
  roiPerYen: number | null;    // 媒体費1円あたりの粗利ROI（media>0のみ）
  salesShare: number | null;   // クーポン関与売上の対総売上比%
  state: RoiState;
};

export type MediaRoiResult = {
  rows: MediaRoiRow[];
  totals: { C: number; incGross: number; genshiCost: number; media: number; varProfit: number; roi: number; good: number; warn: number; stop: number };
  a: RoiAssumptions;
};

// cdの期間合計（クーポン件数/実売上・値引レシート）と稼働月数
function aggStore(cd: string, mediaFeesMonthly: Record<string, number> | undefined, a: RoiAssumptions) {
  const s = FW_PROMO[cd];
  const rc = FW_PROMO_RCPT[cd];
  const snap = FW_SNAPSHOTS[cd];
  if (!snap || snap.salesPretax <= 0) return null;
  let cq = 0, discN = 0, discS = 0;
  const active = new Set<string>();
  for (const m of COUPON_MONTHS) {
    const pm = s?.months?.[m];
    const rm = rc?.months?.[m];
    const mcq = pm ? pm.cq : 0;
    const mds = rm ? rm.discS : 0;
    const mdn = rm ? rm.discN : 0;
    cq += mcq; discS += mds; discN += mdn;
    if (mcq > 0 || mds > 0) active.add(m);
  }
  if (cq === 0 && discN === 0) return null; // 販促実績なし＝対象外
  const kyakutanka = snap.kyakutanka || 0;
  const menuCoupon = cq * kyakutanka;        // メニュー型クーポン関与売上（件数×客単価・税込）
  // 媒体費：実入力（月額）があれば稼働月数ぶん、無ければ既定の baitai×稼働月数で推計
  const months = Math.max(1, active.size);
  const feeMonthly = mediaFeesMonthly && FEE_MEDIA.some((m) => mediaFeesMonthly[m.key] != null)
    ? FEE_MEDIA.reduce((t, m) => t + (mediaFeesMonthly[m.key] ?? 0), 0) : null;
  const mediaSet = feeMonthly != null;
  const media = (mediaSet ? feeMonthly! : a.baitai) * months;
  // computeRoi は月次前提なので、ここでは期間合計のC/discSを渡し、媒体費は上で期間化して差し替える
  const base = computeRoi(menuCoupon, discS, snap.costRate, undefined, a);
  if (!base) return null;
  const varProfit = base.varProfit;          // 増分粗利 − 原資（媒体費前）
  const roi = varProfit - media;
  const state: RoiState = roi > 0 ? "good" : varProfit > 0 ? "warn" : "stop";
  const st = FW_STORES.find((x) => x.cd === cd);
  const C = menuCoupon + discS;
  const salesShare = snap.salesTaxIncl && snap.salesTaxIncl > 0 ? (C / snap.salesTaxIncl) * 100 : null;
  return {
    cd, name: st?.name ?? cd, ini: !!st?.ini, activeMonths: active.size,
    cq, discN, C, kyakutanka, costRate: snap.costRate ?? null,
    incGross: base.incGross, genshiCost: base.genshiCost, media, mediaSet,
    varProfit, roi, roiPerYen: media > 0 ? roi / media : null, salesShare, state,
  } as MediaRoiRow;
}

let _cacheKey = "";
let _cache: MediaRoiResult | null = null;

// mediaFeesByCd: 媒体クーポン画面で入力された月額媒体費（cd→{tabelog,gnavi,...}）。
// 未指定なら全店とも既定媒体費で推計。
export function buildMediaRoi(a: RoiAssumptions = DEFAULT_ROI, mediaFeesByCd?: Record<string, Record<string, number>>): MediaRoiResult {
  const key = JSON.stringify(a) + "|" + (mediaFeesByCd ? Object.keys(mediaFeesByCd).sort().join(",") + ":" + JSON.stringify(mediaFeesByCd) : "none");
  if (_cache && _cacheKey === key) return _cache;
  const rows: MediaRoiRow[] = [];
  for (const st of FW_STORES) {
    const r = aggStore(st.cd, mediaFeesByCd?.[st.cd], a);
    if (r) rows.push(r);
  }
  rows.sort((x, y) => y.roi - x.roi);
  const totals = rows.reduce((t, r) => {
    t.C += r.C; t.incGross += r.incGross; t.genshiCost += r.genshiCost; t.media += r.media;
    t.varProfit += r.varProfit; t.roi += r.roi;
    if (r.state === "good") t.good++; else if (r.state === "warn") t.warn++; else t.stop++;
    return t;
  }, { C: 0, incGross: 0, genshiCost: 0, media: 0, varProfit: 0, roi: 0, good: 0, warn: 0, stop: 0 });
  _cache = { rows, totals, a };
  _cacheKey = key;
  return _cache;
}

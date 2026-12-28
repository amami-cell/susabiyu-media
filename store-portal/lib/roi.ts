// 販促ROI試算の共有ロジック（媒体クーポン画面と横断スポットライト ドロワーで共用）
import { FW_PROMO } from "./promoFw";
import { COUPON_MONTHS } from "./couponData";

export type RoiAssumptions = { kani: number; genshiMenu: number; genshiDisc: number; baitai: number };
// 既定の前提（媒体クーポン画面の初期スライダー値と一致させる）
export const DEFAULT_ROI: RoiAssumptions = { kani: 40, genshiMenu: 10, genshiDisc: 8, baitai: 30000 };

// 媒体費（月額）を分けて入力する有料媒体
export const FEE_MEDIA: { key: string; label: string; short: string }[] = [
  { key: "tabelog", label: "食べログ", short: "食べログ" },
  { key: "gnavi", label: "ぐるなび", short: "ぐるなび" },
  { key: "hotpepper", label: "ホットペッパー", short: "HPG" },
];

export type RoiState = "good" | "warn" | "stop";
export type RoiResult = {
  C: number; g: number; cr: number | null; incGross: number;
  genshiMenuC: number; genshiDiscC: number; genshiCost: number; genshiReal: boolean;
  media: number; mediaSet: boolean; varProfit: number; roiVal: number; state: RoiState;
};

// 粗利ROI ＝ 増分粗利 −（原資 ＋ 媒体費）。関与売上が0なら null（対象外）。
// genshiActual を渡すと、値引型の原資を「推計(discS×率)」から「FW実測の値引額」に置換する。
export function computeRoi(
  menuCoupon: number, discS: number, costRate: number | null | undefined,
  mediaFees: Record<string, number> | undefined, a: RoiAssumptions,
  genshiActual?: number | null
): RoiResult | null {
  const C = menuCoupon + discS;            // クーポン関与売上（税込）
  if (C <= 0) return null;
  const cr = costRate ?? null;
  const g = cr != null ? 1 - cr / 100 : 0.70; // 粗利率（原価率データが無い店は70%）
  const incGross = (C / 1.1) * (1 - a.kani / 100) * g; // 増分粗利（税抜・カニバリ控除後）
  const genshiMenuC = menuCoupon * (a.genshiMenu / 100); // 原資（メニュー型・粗利ベース・推計）
  const genshiReal = genshiActual != null;
  // 値引型の原資：実測の値引額があればそれを使用。無ければ discS×率 の推計。
  const genshiDiscC = genshiReal ? genshiActual! : discS * (a.genshiDisc / 100);
  const genshiCost = genshiMenuC + genshiDiscC;
  const fees = mediaFees ?? {};
  const mediaSet = FEE_MEDIA.some((m) => fees[m.key] != null);
  const media = mediaSet ? FEE_MEDIA.reduce((s, m) => s + (fees[m.key] ?? 0), 0) : a.baitai;
  const varProfit = incGross - genshiCost;   // 変動利益（媒体費前）
  const roiVal = varProfit - media;          // 粗利ROI
  const state: RoiState = roiVal > 0 ? "good" : varProfit > 0 ? "warn" : "stop";
  return { C, g, cr, incGross, genshiMenuC, genshiDiscC, genshiCost, genshiReal, media, mediaSet, varProfit, roiVal, state };
}

export const ROI_LABEL: Record<RoiState, string> = { good: "黒字", warn: "赤字", stop: "止めるべき" };

// FW実績（クーポン/ハッピー）が入っている最新月。無ければ最終月。
export function latestPromoMonth(): string {
  for (let i = COUPON_MONTHS.length - 1; i >= 0; i--) {
    const m = COUPON_MONTHS[i];
    if (Object.values(FW_PROMO).some((s) => { const x = s.months?.[m]; return x && (x.cq > 0 || x.hq > 0); })) return m;
  }
  return COUPON_MONTHS[COUPON_MONTHS.length - 1];
}

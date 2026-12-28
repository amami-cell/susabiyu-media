// 値引・クーポンの「実額(原資)」。FW fn29値割引/fn30単品値割引/fn31サービス券の実測。
// 既存 promoReceipt(値引関与売上 discS) を補完し、ROIの原資を推計→実測に置換する。
import RAW from "./discountData.json";

export type DiscType = { name: string; kingaku: number; suryo: number };
export type DiscMonth = { neU: number; neN: number; tanU: number; tanN: number; svU: number; svN: number; types: DiscType[] };
type DiscStore = { name: string; months: Record<string, DiscMonth> };
const DATA = RAW as unknown as Record<string, DiscStore>;

// 値引種別を「媒体系クーポン（外部販促）」か「社内系（スタッフ割・手動値引）」に分類。
// 媒体系＝食べログ/ホットペッパー/ぐるなび/三井SPM/クーポン/シネマ提携/各種%OFF・円OFF・平日割 等。
// 除外＝スタッフ・従業員割、直接入力、名称未登録（媒体か判別不能）。
const EXCLUDE_KW = /スタッフ|従業員|直接入力|名称未登録/;
const MEDIA_KW = /食べログ|ホットペッパー|ホッペ|ＨＰ|HP|ぐるなび|三井|SPM|クーポン|媒体|リピーター|シネマ/i;
const COUPON_VAL = /OFF|ＯＦＦ|[0-9０-９]+\s*[%％]\s*(off|OFF|割引|引)|[0-9０-９]+\s*円\s*(OFF|off|引)/;
export function isMediaDiscount(name: string): boolean {
  if (!name || EXCLUDE_KW.test(name)) return false;
  return MEDIA_KW.test(name) || COUPON_VAL.test(name);
}

// 実測原資（値割引＋単品値割引＋サービス券の合計額）
export function discountActual(cd: string, ym: string): number {
  const m = DATA[cd]?.months?.[ym];
  if (!m) return 0;
  return (m.neU || 0) + (m.tanU || 0) + (m.svU || 0);
}

export type DiscDetail = {
  total: number; media: number; internal: number; ne: number; tan: number; sv: number;
  count: number; mediaTypes: DiscType[]; internalTypes: DiscType[]; types: DiscType[]; hasData: boolean;
};
export function discountDetail(cd: string, ym: string): DiscDetail {
  const m = DATA[cd]?.months?.[ym];
  if (!m) return { total: 0, media: 0, internal: 0, ne: 0, tan: 0, sv: 0, count: 0, mediaTypes: [], internalTypes: [], types: [], hasData: false };
  const total = (m.neU || 0) + (m.tanU || 0) + (m.svU || 0);
  const count = (m.neN || 0) + (m.tanN || 0) + (m.svN || 0);
  // 種別を金額降順に集約（同名統合）
  const map = new Map<string, DiscType>();
  for (const t of m.types || []) { const e = map.get(t.name) || { name: t.name, kingaku: 0, suryo: 0 }; e.kingaku += t.kingaku; e.suryo += t.suryo; map.set(t.name, e); }
  const types = [...map.values()].sort((a, b) => b.kingaku - a.kingaku);
  const mediaTypes = types.filter((t) => isMediaDiscount(t.name));
  const internalTypes = types.filter((t) => !isMediaDiscount(t.name));
  // 媒体系原資 ＝ 媒体系の値割引種別 ＋ サービス券(=クーポン)。単品値引・社内系は除外。
  const media = mediaTypes.reduce((s, t) => s + t.kingaku, 0) + (m.svU || 0);
  const internal = total - media;
  return { total, media, internal, ne: m.neU || 0, tan: m.tanU || 0, sv: m.svU || 0, count, mediaTypes, internalTypes, types, hasData: true };
}

// 媒体系のみの実測原資（ROIの原資に使用）
export function discountMedia(cd: string, ym: string): number {
  return discountDetail(cd, ym).media;
}
export function discountMediaOrNull(cd: string, ym: string): number | null {
  const m = DATA[cd]?.months?.[ym];
  if (!m) return null;
  return discountDetail(cd, ym).media;
}

// 前年同月の媒体系原資（YoY用）
export function discountMediaPrevYear(cd: string, ym: string): number | null {
  const mm = /^(\d{4})-(\d{2})$/.exec(ym); if (!mm) return null;
  const py = `${+mm[1] - 1}-${mm[2]}`;
  if (!DATA[cd]?.months?.[py]) return null;
  return discountMedia(cd, py);
}
// 前年同月の総値引額（参考）
export function discountActualPrevYear(cd: string, ym: string): number | null {
  const mm = /^(\d{4})-(\d{2})$/.exec(ym); if (!mm) return null;
  const py = `${+mm[1] - 1}-${mm[2]}`;
  if (!DATA[cd]?.months?.[py]) return null;
  return discountActual(cd, py);
}

export function hasDiscountData(cd: string): boolean {
  return !!DATA[cd] && Object.keys(DATA[cd].months || {}).length > 0;
}

// 実測原資（収集済みの月はその実額、未収集なら null＝推計にフォールバック）。computeRoi の genshiActual に渡す。
export function discountActualOrNull(cd: string, ym: string): number | null {
  const m = DATA[cd]?.months?.[ym];
  if (!m) return null;
  return (m.neU || 0) + (m.tanU || 0) + (m.svU || 0);
}

// 着地予測の販促反映。値割引明細(fn29)の当月/前年同月を、売上着地と同率で着地換算。
// 媒体系/社内系の分類は discount.ts(isMediaDiscount) を再利用。
import RAW from "./forecastPromoData.json";
import { isMediaDiscount } from "./discount";
import { forecastStore, fcMain } from "./forecast";

type DType = { name: string; kingaku: number };
type PStore = { name: string; curTypes: DType[]; prevTypes: DType[] };
const DATA = RAW as unknown as { month: string; prevMonth: string; stores: Record<string, PStore> };

const sumAll = (ts: DType[]) => ts.reduce((s, t) => s + t.kingaku, 0);
const sumMedia = (ts: DType[]) => ts.reduce((s, t) => s + (isMediaDiscount(t.name) ? t.kingaku : 0), 0);

export type PromoFc = {
  cd: string; name: string;
  curTotal: number; curMedia: number;         // 当月実績（値引総額・うち媒体）
  landTotal: number; landMedia: number;        // 着地換算（売上着地率で引き延ばし）
  prevTotal: number; prevMedia: number;        // 前年同月
  yoyTotal: number | null; yoyMedia: number | null;
  promoRateLand: number | null;                // 販促費率(着地)＝値引着地/売上着地
  promoRatePrev: number | null;                // 前年販促費率
  mediaTypesLand: { name: string; land: number }[]; // 主な媒体クーポン種別（着地換算）
  scale: number;                               // 売上着地/当月累計
  hasData: boolean;
};

export function promoForecast(cd: string): PromoFc | null {
  const s = DATA.stores[cd]; if (!s) return null;
  const f = forecastStore(cd);
  const curNet = f?.curNet ?? 0, land = f ? fcMain(f) ?? curNet : curNet, prevFull = f?.prevFullNet ?? 0;
  const scale = curNet > 0 && land ? land / curNet : 1;

  const curTotal = sumAll(s.curTypes), curMedia = sumMedia(s.curTypes);
  const prevTotal = sumAll(s.prevTypes), prevMedia = sumMedia(s.prevTypes);
  const landTotal = curTotal * scale, landMedia = curMedia * scale;

  const mediaTypesLand = s.curTypes.filter((t) => isMediaDiscount(t.name))
    .map((t) => ({ name: t.name, land: t.kingaku * scale }))
    .sort((a, b) => b.land - a.land).slice(0, 5);

  return {
    cd, name: s.name, curTotal, curMedia, landTotal, landMedia, prevTotal, prevMedia,
    yoyTotal: prevTotal > 0 ? (landTotal / prevTotal) * 100 : null,
    yoyMedia: prevMedia > 0 ? (landMedia / prevMedia) * 100 : null,
    promoRateLand: land && land > 0 ? (landTotal / land) * 100 : null,
    promoRatePrev: prevFull > 0 ? (prevTotal / prevFull) * 100 : null,
    mediaTypesLand, scale,
    hasData: curTotal > 0 || prevTotal > 0,
  };
}

export function groupPromo(): { landTotal: number; landMedia: number; prevTotal: number; prevMedia: number; yoyTotal: number | null; yoyMedia: number | null } {
  let landTotal = 0, landMedia = 0, prevTotal = 0, prevMedia = 0;
  for (const cd of Object.keys(DATA.stores)) {
    const p = promoForecast(cd); if (!p) continue;
    landTotal += p.landTotal; landMedia += p.landMedia; prevTotal += p.prevTotal; prevMedia += p.prevMedia;
  }
  return { landTotal, landMedia, prevTotal, prevMedia,
    yoyTotal: prevTotal > 0 ? (landTotal / prevTotal) * 100 : null,
    yoyMedia: prevMedia > 0 ? (landMedia / prevMedia) * 100 : null };
}

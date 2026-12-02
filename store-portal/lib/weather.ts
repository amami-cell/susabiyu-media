import raw from "./weatherData.json";
export interface WxClass { lab: string; n: number; idx: number; avgSales: number }
export interface WxPt { date: string; precip: number; tmax: number; idx: number; sales: number }
const DATA = raw as unknown as { note: string; loc: string; range: string[]; rainOrder: string[]; tempOrder: string[]; rain: Record<string, WxClass>; temp: Record<string, WxClass>; pts: WxPt[] };
export const WX_NOTE = DATA.note; export const WX_LOC = DATA.loc; export const WX_RANGE = DATA.range;
export const WX_RAIN = DATA.rain; export const WX_TEMP = DATA.temp; export const WX_RAIN_ORDER = DATA.rainOrder; export const WX_TEMP_ORDER = DATA.tempOrder; export const WX_PTS = DATA.pts;

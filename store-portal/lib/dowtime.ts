// 曜日×時間帯クロスのデータ層。
// 単日の時間帯別売上(SalesHourly)を曜日×時間に集計した1日平均(客数・売上)。
import raw from "./dowtimeData.json";

export interface DtStore { cd: string; nm: string; period: string; kyaku: number[][]; uriage: number[][]; dc: number[] }
const DATA = raw as unknown as {
  period: string; note: string; wdjp: string[];
  group: { kyaku: number[][]; uriage: number[][] };
  stores: DtStore[];
};

export const DT_PERIOD = DATA.period;
export const DT_NOTE = DATA.note;
export const DT_WD = DATA.wdjp; // ['月'..'日']
export const DT_STORES: { cd: string; nm: string }[] = DATA.stores.map((s) => ({ cd: s.cd, nm: s.nm }));

export type DtMetric = "kyaku" | "uriage";

export interface DtView { nm: string; kyaku: number[][]; uriage: number[][] }
export function getView(cd: string): DtView {
  if (cd === "all") return { nm: "全社（合算）", kyaku: DATA.group.kyaku, uriage: DATA.group.uriage };
  const s = DATA.stores.find((x) => x.cd === cd);
  return { nm: s?.nm || "", kyaku: s?.kyaku || [], uriage: s?.uriage || [] };
}

export function matrix(v: DtView, m: DtMetric): number[][] {
  return m === "kyaku" ? v.kyaku : v.uriage;
}

// 営業している時間だけに絞る（全曜日で値0の時間は除外）
export function openHours(mat: number[][]): number[] {
  const hrs: number[] = [];
  const order = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (const h of order) {
    let any = false;
    for (let w = 0; w < 7; w++) if ((mat[w]?.[h] || 0) > 0) { any = true; break; }
    if (any) hrs.push(h);
  }
  return hrs;
}

export function maxVal(mat: number[][]): number {
  let mx = 0;
  for (let w = 0; w < 7; w++) for (let h = 0; h < 24; h++) mx = Math.max(mx, mat[w]?.[h] || 0);
  return mx || 1;
}

export const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
export const hh = (h: number) => String(h).padStart(2, "0");

import raw from "./catMapData.json";
export interface CatRow { cd: string; nm: string; total: number; share: Record<string, number> }
const DATA = raw as unknown as { period: string; note: string; cats: string[]; catLab: Record<string, string>; rows: CatRow[]; gshare: Record<string, number> };
export const CM_PERIOD = DATA.period; export const CM_NOTE = DATA.note; export const CM_CATS = DATA.cats;
export const CM_LAB = DATA.catLab; export const CM_ROWS = DATA.rows; export const CM_GSHARE = DATA.gshare;

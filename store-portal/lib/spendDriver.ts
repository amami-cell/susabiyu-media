// 客単価ドライバー分解。売上の前年差を「客数要因 × 客単価(単価)要因」に加法分解し、
// 不振店が“客数型”か“単価型”かを金額で切り分ける。集客奪還ストーリーと直結。
//   売上 = 客数 × 客単価
//   Δ売上 = (Δ客数 × 客単価_前年) + (客数_今年 × Δ客単価)   … 2項で過不足なく一致
//   客数要因＝Δ客数×客単価_前年 / 単価要因＝客数_今年×Δ客単価
// データ源: computeScorecard()（FW_SNAPSHOTS の yoySales / yoyKyaku から前年水準を復元）。
import { computeScorecard } from "@/lib/scorecard";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";

export type Driver = "dual" | "traffic" | "spend" | "growth";
export const DRIVER_INFO: Record<Driver, { label: string; cls: string; action: string }> = {
  dual:    { label: "両面不振",   cls: "sd-dual",    action: "最優先。集客で土台を戻しつつ単価もテコ入れ" },
  traffic: { label: "客数型 減",  cls: "sd-traffic", action: "集客販促：新規・再来店クーポン、媒体露出・口コミ強化" },
  spend:   { label: "単価型 減",  cls: "sd-spend",   action: "単価アップ：コース/セット誘導、もう一品・ドリンク提案、値付け見直し" },
  growth:  { label: "増収",       cls: "sd-growth",  action: "好調維持。勝ち筋を横展開のお手本に" },
};
export const DRIVER_ORDER: Driver[] = ["dual", "traffic", "spend", "growth"];

export type SdRow = {
  cd: string; name: string; ini: boolean;
  salesCur: number; salesPrev: number; dSales: number;      // 売上(税込)
  kyakuCur: number; kyakuPrev: number;
  tankaCur: number; tankaPrev: number;                       // 客単価(税込)
  trafFactor: number;                                        // 客数要因(¥)
  spendFactor: number;                                       // 単価要因(¥)
  yoyS: number; yoyK: number; yoyT: number;                  // 前年比(%)
  grossRecover: number;                                      // 前年水準まで戻した時の粗利回復余地(税抜)
  driver: Driver;
};

function driverOf(dSales: number, traf: number, spend: number): Driver {
  if (dSales >= 0) return "growth";
  if (traf < 0 && spend < 0) return "dual";
  return Math.abs(traf) >= Math.abs(spend) ? "traffic" : "spend";
}

export function buildSpendDrivers(): SdRow[] {
  const out: SdRow[] = [];
  for (const r of computeScorecard()) {
    if (r.disc) continue; // 新店・再開など非連続店は前年比が無意味
    const yoyS = r.raw.yoyS, yoyK = r.raw.yoyK;
    if (yoyS == null || yoyK == null || yoyS <= 0 || yoyK <= 0) continue;
    const s = FW_SNAPSHOTS[r.cd];
    if (!s || s.salesTaxIncl <= 0 || s.kyaku <= 0) continue;

    const salesCur = s.salesTaxIncl, kyakuCur = s.kyaku;
    const salesPrev = salesCur / (yoyS / 100);
    const kyakuPrev = kyakuCur / (yoyK / 100);
    const tankaCur = salesCur / kyakuCur;
    const tankaPrev = salesPrev / kyakuPrev;
    const dSales = salesCur - salesPrev;
    const trafFactor = (kyakuCur - kyakuPrev) * tankaPrev;
    const spendFactor = kyakuCur * (tankaCur - tankaPrev);
    const yoyT = (yoyS / yoyK) * 100;

    // 粗利回復余地: 前年水準まで戻した場合の税抜ベース粗利増（減収店のみ正値）
    const taxRatio = s.salesTaxIncl > 0 ? s.salesPretax / s.salesTaxIncl : 1;
    const grossMargin = 1 - (s.costRate || 0) / 100;
    const grossRecover = Math.max(0, -dSales) * taxRatio * grossMargin;

    out.push({
      cd: r.cd, name: r.name, ini: r.ini,
      salesCur, salesPrev, dSales, kyakuCur, kyakuPrev, tankaCur, tankaPrev,
      trafFactor, spendFactor, yoyS, yoyK, yoyT, grossRecover,
      driver: driverOf(dSales, trafFactor, spendFactor),
    });
  }
  return out.sort((a, b) => a.dSales - b.dSales); // 悪い順（減収が上）
}

export type SdSummary = {
  n: number; nDecl: number; nUp: number;
  dSales: number; traf: number; spend: number;
  grossRecover: number;
};

export function sdSummary(rows: SdRow[]): SdSummary {
  const s: SdSummary = { n: rows.length, nDecl: 0, nUp: 0, dSales: 0, traf: 0, spend: 0, grossRecover: 0 };
  for (const r of rows) {
    s.dSales += r.dSales; s.traf += r.trafFactor; s.spend += r.spendFactor;
    s.grossRecover += r.grossRecover;
    if (r.dSales < 0) s.nDecl++; else s.nUp++;
  }
  return s;
}

export const driverCounts = (rows: SdRow[]): Record<Driver, number> => {
  const c: Record<Driver, number> = { dual: 0, traffic: 0, spend: 0, growth: 0 };
  for (const r of rows) c[r.driver]++;
  return c;
};

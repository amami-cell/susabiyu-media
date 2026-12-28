// 月次経営レポート。FW実測＋前年比＋弱点をまとめ、印刷/PDF可能な1枚に。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";
import { storeYoy } from "@/lib/yoyAbc";
import { buildSuggestions, BAND_LAB } from "@/lib/dowHeat";

export type MrRow = {
  cd: string; name: string; ini: boolean;
  sales: number; gp: number; costRate: number; kyaku: number;
  salesYoY: number | null; yoyPartial: boolean;
  worstJp: string | null; worstRatio: number; thinBandLab: string | null;
  action: string;
};
export type MrResult = {
  rows: MrRow[]; nStores: number;
  totalSales: number; totalGp: number; wavgRate: number;
  salesYoY: number | null; // マッチ集合での全社前年比
  medRate: number;
};

export function buildMonthlyReport(iniOnly: boolean): MrResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN || s.costRate <= 0 || s.salesPretax <= 0) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  const rates = cds.map((cd) => FW_SNAPSHOTS[cd].costRate).sort((a, b) => a - b);
  const medRate = rates.length ? rates[Math.floor((rates.length - 1) / 2)] : 0;
  const sugg = Object.fromEntries(buildSuggestions().map((s) => [s.cd, s]));

  let totalSales = 0, totalGp = 0, curM = 0, prevM = 0;
  const rows: MrRow[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd];
    const fw = FW_STORE_BY_CD[cd];
    const sales = s.salesPretax, gp = sales * (1 - s.costRate / 100);
    totalSales += sales; totalGp += gp;
    const y = storeYoy(fw?.name ?? cd);
    if (y.salesYoY != null && y.prevSales != null) { prevM += y.prevSales; curM += y.prevSales * (y.salesYoY / 100); }
    const g = sugg[cd];
    const worstJp = g && g.ratio <= 0.9 ? g.worstJp : null;
    const thinBandLab = g && g.thinBand ? BAND_LAB[g.thinBand] : null;
    // 推奨打ち手
    let action: string;
    if (s.costRate >= medRate + 2) action = `原価改善（原価率${s.costRate.toFixed(1)}%・中央値+${(s.costRate - medRate).toFixed(1)}pt）`;
    else if (worstJp) action = `${worstJp}曜の集客強化（曜日限定クーポン／予約導線）`;
    else if (thinBandLab) action = `${thinBandLab}帯の販促（薄い時間帯の底上げ）`;
    else if (y.salesYoY != null && y.salesYoY < 95) action = `前年割れ（${y.salesYoY.toFixed(0)}%）→ 集客施策で回復`;
    else action = "好調維持・勝ち筋を横展開";
    return {
      cd, name: fw?.name ?? cd, ini: fw?.ini ?? false,
      sales, gp, costRate: s.costRate, kyaku: s.kyaku,
      salesYoY: y.salesYoY, yoyPartial: y.partial,
      worstJp, worstRatio: g?.ratio ?? 1, thinBandLab, action,
    };
  }).sort((a, b) => b.sales - a.sales);

  return {
    rows, nStores: cds.length, totalSales, totalGp,
    wavgRate: totalSales > 0 ? (1 - totalGp / totalSales) * 100 : 0,
    salesYoY: prevM > 0 ? (curM / prevM) * 100 : null, medRate,
  };
}

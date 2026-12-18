// 稼ぐ時間帯（FW#73の人件費抜き簡易版）。時間帯別の粗利（売上税抜−原価）で
// 「利益貢献の大きい時間帯」を可視化。稼ぐ指数＝粗利構成比−売上構成比。
// timebandData を使用（新規データ収集なし／人件費は含まない）。
import { BANDS, aggregate, grossProfit, costRate, monthsWithData, TB_STORES, TB_YEARS, type BandKey } from "@/lib/timeband";

export { TB_STORES as PB_STORES, TB_YEARS as PB_YEARS, BANDS as PB_BANDS } from "@/lib/timeband";

export type BandProfit = {
  key: BandKey; label: string; range: string; cls: string;
  net: number; gp: number; costRate: number;
  salesShare: number; gpShare: number; index: number; // 稼ぐ指数＝gpShare-salesShare（%ポイント）
};
export type ProfitResult = { bands: BandProfit[]; totalNet: number; totalGp: number; months: number[]; year: string; topKey: BandKey | null };

// 1店（cd）または "all"（全社＝イニシエート合算）で、指定年の全データ月を集計
export function profitByBand(cd: string, year: string): ProfitResult {
  const stores = cd === "all" ? TB_STORES.map((s) => s.cd) : [cd];
  // 対象月＝いずれかの店でデータのある月の和集合
  const mset = new Set<number>();
  for (const c of stores) for (const m of monthsWithData(c, year)) mset.add(m);
  const months = [...mset].sort((a, b) => a - b);

  const raw = BANDS.map((b) => {
    let net = 0, gp = 0, genka = 0;
    for (const c of stores) {
      const a = aggregate(c, year, months, new Set(b.hours));
      net += a.net; gp += grossProfit(a); genka += a.genka;
    }
    return { b, net, gp, cr: net > 0 ? (genka / net) * 100 : 0 };
  });
  const totalNet = raw.reduce((s, x) => s + x.net, 0);
  const totalGp = raw.reduce((s, x) => s + x.gp, 0);
  const bands: BandProfit[] = raw.map(({ b, net, gp, cr }) => {
    const salesShare = totalNet > 0 ? (net / totalNet) * 100 : 0;
    const gpShare = totalGp > 0 ? (gp / totalGp) * 100 : 0;
    return { key: b.key, label: b.label, range: b.range, cls: b.cls, net, gp, costRate: cr, salesShare, gpShare, index: gpShare - salesShare };
  });
  const topKey = bands.length ? bands.reduce((a, b) => (b.gp > a.gp ? b : a)).key : null;
  return { bands, totalNet, totalGp, months, year, topKey };
}

// 値引き・ロス分析。discountData（FW実測の値割引/単品値割引/サービス券）を
// 店別・年初来(1〜11月)で集計し、媒体クーポン／スタッフ割引／その他に分解。
// 値引きは粗利を直接削るため、値引き率の高い店・スタッフ割引過多を可視化。
import { discountDetail, hasDiscountData } from "@/lib/discount";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";

const MONTHS = Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, "0")); // 01..11
const STAFF_RE = /スタッフ|従業員/;

export type DaBuckets = { total: number; media: number; staff: number; other: number };
function periodBuckets(cd: string, year: number): DaBuckets {
  let total = 0, media = 0, staff = 0;
  for (const mm of MONTHS) {
    const dd = discountDetail(cd, `${year}-${mm}`);
    if (!dd.hasData) continue;
    total += dd.total; media += dd.media;
    for (const t of dd.internalTypes) if (STAFF_RE.test(t.name)) staff += t.kingaku;
  }
  return { total, media, staff, other: Math.max(0, total - media - staff) };
}

export type DaRow = {
  cd: string; name: string; ini: boolean;
  total: number; media: number; staff: number; other: number;
  sales: number; rate: number; staffShare: number;
  prevTotal: number | null; yoy: number | null; hasPrev: boolean;
};
export type DaResult = {
  rows: DaRow[]; n: number;
  totalDisc: number; totalSales: number; avgRate: number;
  media: number; staff: number; other: number;
  prevTotal: number | null; yoy: number | null; medRate: number;
};

export function buildDiscountAnalysis(iniOnly: boolean): DaResult {
  const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
    const s = FW_SNAPSHOTS[cd];
    if (!s || s.salesTaxIncl < ACTIVE_MIN) return false;
    if (!hasDiscountData(cd)) return false;
    return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
  });
  let totalDisc = 0, totalSales = 0, media = 0, staff = 0, other = 0, curM = 0, prevM = 0;
  const rows: DaRow[] = cds.map((cd) => {
    const s = FW_SNAPSHOTS[cd]; const fw = FW_STORE_BY_CD[cd];
    const b = periodBuckets(cd, 2026);
    const p = periodBuckets(cd, 2025);
    const hasPrev = p.total > 0;
    const sales = s.salesTaxIncl;
    totalDisc += b.total; totalSales += sales; media += b.media; staff += b.staff; other += b.other;
    if (hasPrev) { curM += b.total; prevM += p.total; }
    return {
      cd, name: fw?.name ?? cd, ini: fw?.ini ?? false,
      total: b.total, media: b.media, staff: b.staff, other: b.other,
      sales, rate: sales > 0 ? (b.total / sales) * 100 : 0, staffShare: b.total > 0 ? (b.staff / b.total) * 100 : 0,
      prevTotal: hasPrev ? p.total : null, yoy: hasPrev && p.total > 0 ? (b.total / p.total) * 100 : null, hasPrev,
    };
  }).sort((a, b) => b.rate - a.rate);
  const rates = rows.map((r) => r.rate).sort((a, b) => a - b);
  const medRate = rates.length ? rates[Math.floor((rates.length - 1) / 2)] : 0;
  return {
    rows, n: rows.length, totalDisc, totalSales, avgRate: totalSales > 0 ? (totalDisc / totalSales) * 100 : 0,
    media, staff, other, prevTotal: prevM > 0 ? prevM : null, yoy: prevM > 0 ? (curM / prevM) * 100 : null, medRate,
  };
}

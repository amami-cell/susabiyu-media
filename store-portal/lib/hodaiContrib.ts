// 飲み放題・お通し寄与分析。全店の fwSnapshots から「浸透率（対客数）」と「売上寄与」を算出。
//   お通し浸透率 = お通し数量 ÷ 客数 ／ お通し売上寄与 = お通し売上 ÷ 総売上（お通しは原価僅少＝ほぼ粗利）
//   飲み放題浸透率 = 飲み放題利用 ÷ 客数（＝アップセル指標）
// 低浸透×客数多の店はアップセル余地が大きく、横展開（他店の勝ち筋）の反映先。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";

// 飲み放題1名あたり粗利の目安（税抜）。飲み放題平均 約¥1,000 ×粗利率50% の想定。余地の金額換算に使用。
export const NOMI_GP_PER_HEAD = 500;
const OTO_RE = /お通し|おとおし|お通|突出|つきだし|ｵﾄｵｼ/;

export type HdRow = {
  cd: string; name: string; ini: boolean;
  kyaku: number; sales: number;
  hasOto: boolean; otoQty: number; otoPen: number; otoSales: number; otoUnit: number; otoContrib: number;
  hasNomi: boolean; nomiQty: number; nomiPen: number;
};

function row(cd: string): HdRow | null {
  const s = FW_SNAPSHOTS[cd];
  if (!s || s.salesTaxIncl < ACTIVE_MIN || s.kyaku <= 0) return null;
  const fw = FW_STORE_BY_CD[cd];
  const otoLine = s.top?.find((t) => OTO_RE.test(t.nm));
  const otoQty = s.otoshi || (otoLine ? otoLine.q : 0);
  const otoSales = otoLine ? otoLine.sales : 0;
  return {
    cd, name: fw?.name ?? cd, ini: fw?.ini ?? false,
    kyaku: s.kyaku, sales: s.salesTaxIncl,
    hasOto: otoQty > 0,
    otoQty, otoPen: otoQty / s.kyaku,
    otoSales, otoUnit: otoQty > 0 ? otoSales / otoQty : 0,
    otoContrib: s.salesTaxIncl > 0 ? otoSales / s.salesTaxIncl : 0,
    hasNomi: (s.nomi || 0) > 0,
    nomiQty: s.nomi || 0, nomiPen: (s.nomi || 0) / s.kyaku,
  };
}

export function buildHodai(): HdRow[] {
  return Object.keys(FW_SNAPSHOTS).map(row).filter((r): r is HdRow => r != null);
}

function pctile(vals: number[], p: number): number {
  if (!vals.length) return 0;
  const a = [...vals].sort((x, y) => x - y);
  const i = Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * p)));
  return a[i];
}

export type HdSummary = {
  n: number;
  otoN: number; otoPenAvg: number; otoSalesTotal: number; otoContrib: number;
  nomiN: number; nomiPenAvg: number; nomiTarget: number;
};

// 飲み放題の到達目標＝対象内の浸透率 上位25%ライン（現実的な横展開目標）
export function hdSummary(rows: HdRow[]): HdSummary {
  const oto = rows.filter((r) => r.hasOto);
  const nomi = rows.filter((r) => r.hasNomi);
  const sumK = (a: HdRow[]) => a.reduce((s, r) => s + r.kyaku, 0);
  const otoK = sumK(oto), nomiK = sumK(nomi);
  return {
    n: rows.length,
    otoN: oto.length,
    otoPenAvg: otoK > 0 ? oto.reduce((s, r) => s + r.otoQty, 0) / otoK : 0,
    otoSalesTotal: rows.reduce((s, r) => s + r.otoSales, 0),
    otoContrib: rows.reduce((s, r) => s + r.sales, 0) > 0 ? rows.reduce((s, r) => s + r.otoSales, 0) / rows.reduce((s, r) => s + r.sales, 0) : 0,
    nomiN: nomi.length,
    nomiPenAvg: nomiK > 0 ? nomi.reduce((s, r) => s + r.nomiQty, 0) / nomiK : 0,
    nomiTarget: pctile(nomi.map((r) => r.nomiPen), 0.75),
  };
}

export type HdUpside = {
  cd: string; name: string; ini: boolean;
  kyaku: number; nomiPen: number; gapPt: number; addHeads: number; upsideGp: number;
};

// 飲み放題アップセル余地：目標浸透率に満たない店の、追加利用見込（人）と粗利換算
export function nomiUpside(rows: HdRow[], target: number): HdUpside[] {
  const out: HdUpside[] = [];
  for (const r of rows) {
    if (!r.hasNomi) continue;              // 飲み放題運用のある店が対象
    const gap = target - r.nomiPen;
    if (gap <= 0.005) continue;            // すでに目標水準
    const addHeads = gap * r.kyaku;
    out.push({ cd: r.cd, name: r.name, ini: r.ini, kyaku: r.kyaku, nomiPen: r.nomiPen, gapPt: gap, addHeads, upsideGp: addHeads * NOMI_GP_PER_HEAD });
  }
  return out.sort((a, b) => b.upsideGp - a.upsideGp);
}

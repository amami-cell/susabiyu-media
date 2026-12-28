// ネット予約・モバイル活用度。FWレシートのネット予約/決済（HPG等）の組数・金額を全社集計。
// 会計全体に対する構成比でランキングし、未活用・低活用店＝ネット集客の強化余地を提示。
import { FW_PROMO_RCPT } from "./promoReceipt";
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORES } from "./fwStores";

export type NrRow = {
  cd: string; name: string; ini: boolean;
  kakeN: number; kakeK: number; kakeS: number;  // ネット予約/決済 組数・客数・会計額（税込・期間合計）
  allS: number;                                  // 会計全体（税込）
  netShare: number | null;                       // ネット予約の会計構成比%
  perGroup: number | null;                       // 1組あたり会計
  level: "high" | "mid" | "low" | "none";
};

export type NetReserveResult = {
  rows: NrRow[];
  totals: { kakeN: number; kakeS: number; stores: number; medianShare: number; noneCount: number };
};

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: NetReserveResult | null = null;

export function buildNetReserve(): NetReserveResult {
  if (_cache) return _cache;
  const rows: NrRow[] = [];
  for (const st of FW_STORES) {
    const rc = FW_PROMO_RCPT[st.cd];
    const snap = FW_SNAPSHOTS[st.cd];
    if (!rc || !snap || snap.salesPretax <= 0) continue;
    let kakeN = 0, kakeK = 0, kakeS = 0, allS = 0;
    for (const k in rc.months) { const m = rc.months[k]; kakeN += m.kakeN || 0; kakeK += m.kakeK || 0; kakeS += m.kakeS || 0; allS += m.allS || 0; }
    const netShare = allS > 0 ? (kakeS / allS) * 100 : null;
    const perGroup = kakeN > 0 ? kakeS / kakeN : null;
    const level: NrRow["level"] = kakeN === 0 ? "none" : netShare == null ? "low" : netShare >= 5 ? "high" : netShare >= 2 ? "mid" : "low";
    rows.push({ cd: st.cd, name: st.name.replace(/[\s　]/g, " "), ini: !!st.ini, kakeN, kakeK, kakeS, allS, netShare, perGroup, level });
  }
  rows.sort((a, b) => (b.netShare ?? -1) - (a.netShare ?? -1));
  _cache = {
    rows,
    totals: {
      kakeN: rows.reduce((s, r) => s + r.kakeN, 0), kakeS: rows.reduce((s, r) => s + r.kakeS, 0), stores: rows.length,
      medianShare: median(rows.map((r) => r.netShare ?? 0)), noneCount: rows.filter((r) => r.level === "none").length,
    },
  };
  return _cache;
}

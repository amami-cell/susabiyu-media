// 時間帯別 客単価マップ（全社）。FW時刻別の売上÷客数で時間帯ごとの客単価を全社集計。
// 高単価帯/低単価帯を可視化し、どの時間帯に単価施策（セット・コース・プレミアム）を打つべきかを示す。
import { DT_STORES, DT_YEARS, HOUR_ORDER, hourTotal } from "./dowtime";

export type BtHour = { hour: number; net: number; kyaku: number; tanka: number };
export type BtBand = { key: string; lab: string; net: number; kyaku: number; tanka: number; share: number };

export type BandTankaResult = {
  year: string;
  hours: BtHour[];          // 営業時刻（客数降順ではなく営業日順）
  bands: BtBand[];
  overallTanka: number;
  maxTanka: number;
  totalKyaku: number;
};

// 帯定義は timeband.ts と統一（昼11-13 / アイドル14-16 / ディナー17-22 / 深夜23-翌10）。
// ページ間で同じ帯名の数字が一致するよう正準に揃える（旧版は22時を深夜に算入していた）。
const BANDS: { key: string; lab: string; hrs: number[] }[] = [
  { key: "lunch", lab: "ランチ (11-13時)", hrs: [11, 12, 13] },
  { key: "idle", lab: "アイドル (14-16時)", hrs: [14, 15, 16] },
  { key: "dinner", lab: "ディナー (17-22時)", hrs: [17, 18, 19, 20, 21, 22] },
  { key: "late", lab: "深夜 (23-翌10時)", hrs: [23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
];

let _cache: BandTankaResult | null = null;

export function buildBandTanka(): BandTankaResult {
  if (_cache) return _cache;
  const year = DT_YEARS[0] ?? "2026";
  const byHour: Record<number, { net: number; kyaku: number }> = {};
  for (const h of HOUR_ORDER) byHour[h] = { net: 0, kyaku: 0 };
  for (const st of DT_STORES) for (const h of HOUR_ORDER) { const c = hourTotal(st.cd, year, h); byHour[h].net += c.net; byHour[h].kyaku += c.kyaku; }
  const hours: BtHour[] = HOUR_ORDER.filter((h) => byHour[h].kyaku > 0).map((h) => ({ hour: h, net: byHour[h].net, kyaku: byHour[h].kyaku, tanka: byHour[h].kyaku > 0 ? byHour[h].net / byHour[h].kyaku : 0 }));
  let totNet = 0, totKyaku = 0;
  const bands: BtBand[] = BANDS.map((b) => {
    let net = 0, kyaku = 0;
    for (const h of b.hrs) { net += byHour[h]?.net ?? 0; kyaku += byHour[h]?.kyaku ?? 0; }
    return { key: b.key, lab: b.lab, net, kyaku, tanka: kyaku > 0 ? net / kyaku : 0, share: 0 };
  });
  for (const h of hours) { totNet += h.net; totKyaku += h.kyaku; }
  for (const b of bands) b.share = totKyaku > 0 ? (b.kyaku / totKyaku) * 100 : 0;
  _cache = {
    year, hours, bands,
    overallTanka: totKyaku > 0 ? totNet / totKyaku : 0,
    maxTanka: Math.max(1, ...hours.map((h) => h.tanka)),
    totalKyaku: totKyaku,
  };
  return _cache;
}

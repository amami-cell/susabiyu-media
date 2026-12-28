// ハッピーアワー最適化。FW実測のHH件数・実売上を全社集計。対売上比・アイドル帯構成と合わせ、
// 活用店のランキングと、HH未導入のイニシ店（アイドル帯に余地）を抽出。
import { FW_PROMO } from "./promoFw";
import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_STORES } from "./fwStores";

export type HhRow = {
  cd: string; name: string; ini: boolean;
  hq: number; hu: number;          // HH件数・実売上（税込・期間合計）
  hhShare: number | null;          // 対売上比%
  idleShare: number | null;        // アイドル帯の客数構成比%
  salesTaxIncl: number;
  adopted: boolean;
};

export type HappyHourResult = {
  active: HhRow[];       // HH実績あり（実売上降順）
  notAdopted: HhRow[];   // イニシ・HH未導入（アイドル構成比降順＝導入余地大）
  totals: { hq: number; hu: number; activeStores: number; medianShare: number };
};

const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: HappyHourResult | null = null;

export function buildHappyHour(): HappyHourResult {
  if (_cache) return _cache;
  const rows: HhRow[] = [];
  for (const st of FW_STORES) {
    const s = FW_PROMO[st.cd];
    const snap = FW_SNAPSHOTS[st.cd];
    if (!snap || snap.salesPretax <= 0) continue;
    let hq = 0, hu = 0;
    if (s) for (const k in s.months) { hq += s.months[k].hq || 0; hu += s.months[k].hu || 0; }
    const bands = snap.bands;
    const bandTot = bands ? bands.lunch + bands.idle + bands.dinner + bands.late : 0;
    const idleShare = bandTot > 0 ? (bands.idle / bandTot) * 100 : null;
    const hhShare = snap.salesTaxIncl > 0 ? (hu / snap.salesTaxIncl) * 100 : null;
    rows.push({ cd: st.cd, name: st.name.replace(/[\s　]/g, " "), ini: !!st.ini, hq, hu, hhShare, idleShare, salesTaxIncl: snap.salesTaxIncl, adopted: hq > 0 });
  }
  const active = rows.filter((r) => r.adopted).sort((a, b) => b.hu - a.hu);
  const notAdopted = rows.filter((r) => !r.adopted && r.ini).sort((a, b) => (b.idleShare ?? 0) - (a.idleShare ?? 0));
  _cache = {
    active, notAdopted,
    totals: { hq: rows.reduce((s, r) => s + r.hq, 0), hu: rows.reduce((s, r) => s + r.hu, 0), activeStores: active.length, medianShare: median(active.map((r) => r.hhShare ?? 0)) },
  };
  return _cache;
}

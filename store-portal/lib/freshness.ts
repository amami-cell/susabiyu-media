import { FW_SNAPSHOTS } from "./fwSnapshots";
import { FW_PROMO } from "./promoFw";
import { FW_PROMO_RCPT } from "./promoReceipt";
import { buildCostImpact } from "./costImpact";

export type Freshness = {
  key: string;
  label: string;
  latest: string | null; // ISO-ish "YYYY-MM-DDTHH:mm:ss"
  ageDays: number | null;
  stale: boolean; // しきい値超過（既定14日）
};

const STALE_DAYS = 14;

function parse(d?: string | null): number | null {
  if (!d) return null;
  const t = Date.parse(d);
  return Number.isFinite(t) ? t : null;
}

// Record<cd, {collectedAt?}> から最新の collectedAt を拾う（防御的）
function maxCollected(rec: unknown): string | null {
  if (!rec || typeof rec !== "object") return null;
  let best: number | null = null;
  let bestStr: string | null = null;
  for (const v of Object.values(rec as Record<string, unknown>)) {
    const ca = (v as { collectedAt?: string } | null)?.collectedAt;
    const t = parse(ca);
    if (t != null && (best == null || t > best)) { best = t; bestStr = ca!; }
  }
  return bestStr;
}

function entry(key: string, label: string, latest: string | null): Freshness {
  const t = parse(latest);
  const ageDays = t == null ? null : Math.max(0, Math.floor((Date.now() - t) / 86400000));
  return { key, label, latest, ageDays, stale: ageDays != null && ageDays > STALE_DAYS };
}

// 主要データソースの収集時刻を集約。各ソースは try/catch で保護し、失敗しても他に影響しない。
export function buildFreshness(): Freshness[] {
  const out: Freshness[] = [];
  try { out.push(entry("fw", "POS実績（FW：売上・客数・ABC）", maxCollected(FW_SNAPSHOTS))); } catch { /* noop */ }
  try { out.push(entry("promo", "クーポン・ハッピーアワー（FW）", maxCollected(FW_PROMO))); } catch { /* noop */ }
  try { out.push(entry("rcpt", "レシート割引（FW）", maxCollected(FW_PROMO_RCPT))); } catch { /* noop */ }
  try { out.push(entry("infomart", "仕入（Infomart）", buildCostImpact()?.collectedAt ?? null)); } catch { /* noop */ }
  return out.filter((e) => e.latest != null);
}

// 全ソース中で最も古い鮮度（全体の鮮度サマリー用）。空なら null。
export function overallFreshness(list?: Freshness[]): { latest: string | null; oldestAgeDays: number | null; anyStale: boolean } {
  const fs = list ?? buildFreshness();
  if (!fs.length) return { latest: null, oldestAgeDays: null, anyStale: false };
  const latest = fs.reduce<string | null>((a, e) => (!a || (e.latest && e.latest > a) ? e.latest : a), null);
  const oldest = fs.reduce<number | null>((a, e) => (e.ageDays == null ? a : a == null ? e.ageDays : Math.max(a, e.ageDays)), null);
  return { latest, oldestAgeDays: oldest, anyStale: fs.some((e) => e.stale) };
}

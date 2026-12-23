// 業態タイプ別ベンチマーク。CatMix の業態タイプ（宴会型/食べ放題型/アラカルト型等）を
// ピアグループとして、同業態内で原価率・客単価・客数前年比を比較し、外れ値を自動検出。
import { computeCatMix, type CmType } from "./catmix";
import { FW_SNAPSHOTS } from "./fwSnapshots";

const median = (xs: number[]) => {
  const a = xs.filter((x) => Number.isFinite(x)).sort((p, q) => p - q);
  return a.length ? a[Math.floor((a.length - 1) / 2)] : 0;
};

export type BenchFlag = { kind: "costHigh" | "costLow" | "tankaLow" | "tankaHigh" | "yoyWeak" | "yoyStrong"; text: string };

export type BenchRow = {
  cd: string; name: string; type: CmType;
  salesPretax: number;
  costRate: number | null; costDelta: number | null;   // 対 業態中央値 pt
  kyakutanka: number | null; tankaDelta: number | null; // 対 業態中央値 円
  yoyKyaku: number | null; yoyDelta: number | null;     // 対 業態中央値 pt
  flags: BenchFlag[];
};

export type BenchGroup = {
  type: CmType; count: number;
  medCost: number; medTanka: number; medYoy: number;
  rows: BenchRow[];
};

export type TypeBenchResult = { groups: BenchGroup[]; totalStores: number; outliers: number };

let _cache: TypeBenchResult | null = null;

export function buildTypeBench(): TypeBenchResult {
  if (_cache) return _cache;
  const cm = computeCatMix().filter((s) => s.ini && s.cd && (FW_SNAPSHOTS[s.cd]?.salesPretax ?? 0) > 0);
  const byType = new Map<CmType, typeof cm>();
  for (const s of cm) { const t = s.type; if (!byType.has(t)) byType.set(t, []); byType.get(t)!.push(s); }

  const groups: BenchGroup[] = [];
  let outliers = 0;
  for (const [type, arr] of byType) {
    const snaps = arr.map((s) => ({ s, snap: FW_SNAPSHOTS[s.cd as string] }));
    const costs = snaps.map((x) => x.snap.costRate).filter((x) => x != null) as number[];
    const tankas = snaps.map((x) => x.snap.kyakutanka).filter((x) => x != null) as number[];
    const yoys = snaps.map((x) => x.snap.yoyKyaku).filter((x) => x != null) as number[];
    const medCost = median(costs), medTanka = median(tankas), medYoy = median(yoys);
    const rows: BenchRow[] = snaps.map(({ s, snap }) => {
      const costRate = snap.costRate ?? null;
      const kyakutanka = snap.kyakutanka ?? null;
      const yoyKyaku = snap.yoyKyaku ?? null;
      const costDelta = costRate != null ? costRate - medCost : null;
      const tankaDelta = kyakutanka != null ? kyakutanka - medTanka : null;
      const yoyDelta = yoyKyaku != null ? yoyKyaku - medYoy : null;
      const flags: BenchFlag[] = [];
      if (costDelta != null && costDelta >= 2) flags.push({ kind: "costHigh", text: `原価率が業態平均+${costDelta.toFixed(1)}pt` });
      else if (costDelta != null && costDelta <= -2) flags.push({ kind: "costLow", text: `原価率が業態平均${costDelta.toFixed(1)}pt（良）` });
      if (tankaDelta != null && medTanka > 0 && tankaDelta <= -medTanka * 0.12) flags.push({ kind: "tankaLow", text: `客単価が業態平均−¥${Math.round(-tankaDelta).toLocaleString()}` });
      else if (tankaDelta != null && medTanka > 0 && tankaDelta >= medTanka * 0.12) flags.push({ kind: "tankaHigh", text: `客単価が業態平均+¥${Math.round(tankaDelta).toLocaleString()}` });
      if (yoyDelta != null && yoyDelta <= -5) flags.push({ kind: "yoyWeak", text: `客数前年比が業態平均${yoyDelta.toFixed(1)}pt` });
      else if (yoyDelta != null && yoyDelta >= 5) flags.push({ kind: "yoyStrong", text: `客数前年比が業態平均+${yoyDelta.toFixed(1)}pt（好）` });
      if (flags.some((f) => f.kind === "costHigh" || f.kind === "tankaLow" || f.kind === "yoyWeak")) outliers++;
      return { cd: s.cd as string, name: s.name, type, salesPretax: snap.salesPretax, costRate, costDelta, kyakutanka, tankaDelta, yoyKyaku, yoyDelta, flags };
    }).sort((a, b) => b.salesPretax - a.salesPretax);
    groups.push({ type, count: arr.length, medCost, medTanka, medYoy, rows });
  }
  // 店数の多い業態順
  groups.sort((a, b) => b.count - a.count);
  _cache = { groups, totalStores: cm.length, outliers };
  return _cache;
}

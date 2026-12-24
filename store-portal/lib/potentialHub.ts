// 全社ポテンシャル統合。これまで作成した各「余地」ビルダーを横断集計し、打ち手（レバー）別・
// 店舗別に金額を積み上げる。主要レバー（原価・値引き・値上げ・曜日底上げ・宴会）は機構が異なるため
// 合算を「総余地」とし、重複しうる切り口（カテゴリ原価・端数・客単価取りこぼし）は参考として併記。
import { buildPriceRollup } from "./priceRollup";
import { buildBestPractice } from "./bestPractice";
import { buildWeekdayUplift } from "./weekdayUplift";
import { buildEnkaiPotential } from "./enkaiPotential";
import { buildCatCostMatrix } from "./catCostMatrix";
import { buildPricingEndings } from "./pricingEndings";
import { buildSpendComponents } from "./spendComponents";

export type LeverKey = "cost" | "disc" | "priceUp" | "weekday" | "enkai" | "catCost" | "endings" | "spend";
export type LeverKind = "粗利" | "売上";
export type LeverConf = "高" | "中" | "参考";

export type Lever = { key: LeverKey; label: string; amount: number; kind: LeverKind; conf: LeverConf; page: string; core: boolean; note: string };

export type PotRow = {
  cd: string; name: string;
  cost: number; disc: number; priceUp: number; weekday: number; enkai: number; // コア（合算）
  endings: number; catCost: number; spend: number;                              // 参考
  total: number;  // コア合算
};

export type PotentialHubResult = {
  levers: Lever[];
  rows: PotRow[];
  coreTotal: number;
};

const num = (n: number | undefined | null) => (Number.isFinite(n as number) ? (n as number) : 0);

let _cache: PotentialHubResult | null = null;

export function buildPotentialHub(): PotentialHubResult {
  if (_cache) return _cache;
  const pr = buildPriceRollup();
  const bp = buildBestPractice();
  const wu = buildWeekdayUplift();
  const en = buildEnkaiPotential();
  const cc = buildCatCostMatrix();
  const pe = buildPricingEndings();
  const sp = buildSpendComponents();

  const levers: Lever[] = ([
    { key: "cost", label: "原価率改善（ベスト25%水準）", amount: num(bp.totals.costGain), kind: "粗利", conf: "高", page: "bestpractice", core: true, note: "全店をベスト25%の原価率に揃えた粗利増" },
    { key: "priceUp", label: "値ごろ帯 値上げ（+¥50）", amount: num(pr.totals.up50), kind: "粗利", conf: "中", page: "pricerollup", core: true, note: "値ごろ帯を一律+¥50（需要一定の短期試算）" },
    { key: "enkai", label: "宴会 底上げ（業態中央値まで）", amount: num(en.totals.potential), kind: "売上", conf: "中", page: "enkaipotential", core: true, note: "宴会構成比を業態中央値まで引き上げた増収" },
    { key: "weekday", label: "弱い曜日の底上げ", amount: num(wu.totals.upSales), kind: "売上", conf: "中", page: "weekdayuplift", core: true, note: "弱曜日を店平均まで回復した増収（上限）" },
    { key: "disc", label: "値引き率改善（ベスト25%水準）", amount: num(bp.totals.discGain), kind: "粗利", conf: "高", page: "bestpractice", core: true, note: "値引き率をベスト25%に揃えた粗利増" },
    { key: "catCost", label: "カテゴリ原価 是正（中央値まで）", amount: num(cc.totals.gain), kind: "粗利", conf: "参考", page: "catcostmatrix", core: false, note: "原価率改善の別切り口（コアの原価と一部重複）" },
    { key: "endings", label: "端数 切り上げ（¥00化）", amount: num(pe.totals.roundUpUplift), kind: "粗利", conf: "参考", page: "pricingendings", core: false, note: "値上げの別切り口（値ごろ帯値上げと一部重複）" },
    { key: "spend", label: "客単価 取りこぼし（業態平均まで）", amount: num(sp.totals.gapYen), kind: "売上", conf: "参考", page: "spendcomponents", core: false, note: "業態差を含む上限値。宴会・値上げと一部重複" },
  ] as Lever[]).sort((a, b) => (a.core === b.core ? b.amount - a.amount : a.core ? -1 : 1));

  // 店舗別の積み上げ
  const map = new Map<string, PotRow>();
  const ensure = (cd: string, name: string) => {
    let r = map.get(cd);
    if (!r) { r = { cd, name, cost: 0, disc: 0, priceUp: 0, weekday: 0, enkai: 0, endings: 0, catCost: 0, spend: 0, total: 0 }; map.set(cd, r); }
    return r;
  };
  for (const x of bp.rows) { const r = ensure(x.cd, x.name); r.cost += num(x.costGain); r.disc += num(x.discGain); }
  for (const x of pr.rows) { const r = ensure(x.cd, x.name); r.priceUp += num(x.up50); }
  for (const x of wu.rows) { const r = ensure(x.cd, x.name); r.weekday += num(x.upSales); }
  for (const x of en.rows) { const r = ensure(x.cd, x.name); r.enkai += num(x.potential); }
  for (const x of cc.rows) { if (x.cd) { const r = ensure(x.cd, x.name); r.catCost += num(x.totalGain); } }
  for (const x of sp.rows) { const r = ensure(x.cd, x.name); r.spend += num(x.totalGapYen); }
  for (const x of pe.roundUp) { const r = ensure(x.cd, x.store); r.endings += num(x.uplift); }

  const rows = [...map.values()].map((r) => ({ ...r, total: r.cost + r.disc + r.priceUp + r.weekday + r.enkai }));
  rows.sort((a, b) => b.total - a.total);
  const coreTotal = levers.filter((l) => l.core).reduce((s, l) => s + l.amount, 0);
  _cache = { levers, rows, coreTotal };
  return _cache;
}

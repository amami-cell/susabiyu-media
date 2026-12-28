// 食べ放題／飲み放題の一人原価・原価率を算出する共通ロジック（FWの計上ルールに基づく）。
//
// FWには2つの計上パターンがある:
//  (1) ちゃーちゃん型 … 放題プラン行は売価のみ(原価0)。実際に提供した料理=「放）」行・ドリンク=「飲）」行に
//      原価だけが乗る。→ 放）合計を食べ飲み放題利用件数で、飲）合計を全放題利用人数で割って一人原価を出す。
//  (2) 原価内包型 … 放題/コースのプラン行自体に原価(cost)と原価率(cr)が乗っている。→ そのまま使用。
//  (※) UMAMI等の独自タグ店は per-store オーバーライド（HODAI_OVERRIDE）で定義。
//
// ¥0ラッパー（単品ドリンク90/120分・タイムサービス）は収集時に除外済み。放題延長は売上のみ(kind=ext)。
import { FW_MENU_COST, type HodaiPlan } from "./menuCost";
import { FW_STORES } from "./fwStores";
import { HODAI_OVERRIDE, type HodaiOverride } from "./hodaiOverride";

const nameOf = (cd: string) => FW_STORES.find((s) => s.cd === cd)?.name ?? cd;
const TAX = 1.1;

export type PlanEcon = {
  nm: string;
  kind: string;          // tabenomi/tabe/nomi/pan/ext
  uses: number;
  priceX: number;        // 一人売価(税抜)
  salesIn: number;       // 期間売上合計(税抜)
  costPerHead: number | null; // 一人原価(税抜)
  costRatio: number | null;   // 原価率(%)
  basis: "内包" | "プール" | "推計" | "店別" | "延長" | "不明";
};

export type HodaiEcon = {
  cd: string;
  name: string;
  has: boolean;          // 放題プランがあるか
  model: "cha" | "internal" | "override" | "mixed" | "none";
  plans: PlanEcon[];
  // 代表値（食べ飲み放題のヘッドライン）
  food: number | null;   // 料理 一人原価
  drink: number | null;  // ドリンク 一人原価
  foodQtyPerHead: number | null;  // 一人あたり出品数(皿)
  foodUnitCost: number | null;    // 一皿あたり原価
  drinkQtyPerHead: number | null; // 一人あたり出杯数(杯)
  drinkUnitCost: number | null;   // 一杯あたり原価
  perHead: number | null;// 食べ飲み放題 一人原価
  price: number | null;  // 食べ飲み放題 代表売価(税抜)
  costRatio: number | null;
  tabenomiUses: number;
  nomiUses: number;
  note: string;
};

const KIND_LABEL: Record<string, string> = {
  tabenomi: "食べ飲み放題", tabe: "食べ放題", nomi: "単品飲み放題", pan: "パン食べ放題", ext: "放題延長",
};
export const kindLabel = (k: string) => KIND_LABEL[k] ?? k;

export function hasHodai(cd: string): boolean {
  const m = FW_MENU_COST[cd];
  return !!(m && (m.plans.length > 0 || HODAI_OVERRIDE[cd]));
}

// 放題のある店舗cd一覧（食べ飲み放題利用の多い順）
export function hodaiStoreCds(): string[] {
  return Object.keys(FW_MENU_COST)
    .filter((cd) => hasHodai(cd))
    .sort((a, b) => hodaiWeight(b) - hodaiWeight(a));
}
function hodaiWeight(cd: string): number {
  const m = FW_MENU_COST[cd];
  if (!m) return 0;
  return m.plans.reduce((s, p) => s + (p.kind === "ext" ? 0 : p.uses), 0);
}

function priceX(p: HodaiPlan): number {
  // salesIn は税抜(uriage_gaku)想定。uses>0 のとき一人売価。
  return p.uses > 0 ? Math.round(p.salesIn / p.uses) : 0;
}

export function hodaiEconomics(cd: string): HodaiEcon {
  const name = nameOf(cd);
  const ov = HODAI_OVERRIDE[cd];
  if (ov) return fromOverride(cd, name, ov);

  const m = FW_MENU_COST[cd];
  const base: HodaiEcon = {
    cd, name, has: false, model: "none", plans: [],
    food: null, drink: null, foodQtyPerHead: null, foodUnitCost: null, drinkQtyPerHead: null, drinkUnitCost: null,
    perHead: null, price: null, costRatio: null,
    tabenomiUses: 0, nomiUses: 0, note: "",
  };
  if (!m || m.plans.length === 0) return base;

  const tabenomiUses = m.plans.filter((p) => p.kind === "tabenomi").reduce((s, p) => s + p.uses, 0);
  const tabeUses = m.plans.filter((p) => p.kind === "tabe").reduce((s, p) => s + p.uses, 0);
  const nomiUses = m.plans.filter((p) => p.kind === "nomi").reduce((s, p) => s + p.uses, 0);
  const allDrinkUses = tabenomiUses + nomiUses; // ドリンクパックを使う人数
  const foodUses = tabenomiUses + tabeUses;     // 放題で料理を食べる人数

  const foodPerHead = m.foodCost > 0 && foodUses > 0 ? Math.round(m.foodCost / foodUses) : null;
  const drinkPerHead = m.drinkCost > 0 && allDrinkUses > 0 ? Math.round(m.drinkCost / allDrinkUses) : null;

  // フォールバック: 放)飲)タグが無い店は「売価0・原価>0の全プール(consumedCost)」を、
  // 原価が別計上(¥0計上)のプランの利用件数で割って一人原価を推計（飲み放題のみ店が大半）。
  // プラン行に原価内包のプランは自身のcrを使うため、推計の分母からは除く。
  const poolPlans = m.plans.filter((p) => p.kind !== "ext" && !(p.cost > 0 && p.cr > 0));
  const poolKinds = new Set(poolPlans.map((p) => p.kind));
  const poolNomiUses = poolPlans.filter((p) => p.kind === "nomi").reduce((s, p) => s + p.uses, 0);
  const poolTabeUses = poolPlans.filter((p) => p.kind === "tabe").reduce((s, p) => s + p.uses, 0);
  const noTag = m.foodCost === 0 && m.drinkCost === 0;
  let estFood: number | null = null, estDrink: number | null = null, estimated = false;
  if (noTag && m.consumedCost > 0 && poolKinds.size === 1) {
    if (poolKinds.has("nomi") && poolNomiUses > 0) { estDrink = Math.round(m.consumedCost / poolNomiUses); estimated = true; }
    else if (poolKinds.has("tabe") && poolTabeUses > 0) { estFood = Math.round(m.consumedCost / poolTabeUses); estimated = true; }
  }
  const foodPH = foodPerHead ?? estFood;
  const drinkPH = drinkPerHead ?? estDrink;

  let hasInternal = false, hasPool = false;
  const plans: PlanEcon[] = m.plans.map((p) => {
    const px = priceX(p);
    const salesIn = Math.round(p.salesIn);
    if (p.kind === "ext") return { nm: p.nm, kind: p.kind, uses: p.uses, priceX: px, salesIn, costPerHead: null, costRatio: null, basis: "延長" };
    // 原価内包（プラン行に原価が乗る）
    if (p.cost > 0 && p.cr > 0) {
      hasInternal = true;
      const cph = p.uses > 0 ? Math.round(p.cost / p.uses) : null;
      return { nm: p.nm, kind: p.kind, uses: p.uses, priceX: px, salesIn, costPerHead: cph, costRatio: Math.round(p.cr * 10) / 10, basis: "内包" };
    }
    // ¥0計上プラン → 放）飲）プール（無ければ推計プール）から一人原価
    let cph: number | null = null;
    if (p.kind === "tabenomi") cph = (foodPH ?? 0) + (drinkPH ?? 0) || null;
    else if (p.kind === "tabe") cph = foodPH;
    else if (p.kind === "nomi") cph = drinkPH;
    if (cph != null) hasPool = true;
    return {
      nm: p.nm, kind: p.kind, uses: p.uses, priceX: px, salesIn,
      costPerHead: cph, costRatio: cph != null && px > 0 ? Math.round((cph / px) * 1000) / 10 : null,
      basis: cph != null ? (estimated ? "推計" : "プール") : "不明",
    };
  });

  // ヘッドライン（食べ飲み放題 > 食べ放題 > 飲み放題 の代表）
  const headKind = tabenomiUses > 0 ? "tabenomi" : tabeUses > 0 ? "tabe" : nomiUses > 0 ? "nomi" : null;
  const headPlans = plans.filter((p) => p.kind === headKind);
  const headUses = headPlans.reduce((s, p) => s + p.uses, 0);
  const headPrice = headUses > 0 ? Math.round(headPlans.reduce((s, p) => s + p.priceX * p.uses, 0) / headUses) : null;
  const food = headKind === "tabenomi" || headKind === "tabe" ? foodPH : null;
  const drink = headKind === "tabenomi" || headKind === "nomi" ? drinkPH : null;
  const perHead = (food ?? 0) + (drink ?? 0) || null;
  const costRatio = perHead != null && headPrice ? Math.round((perHead / headPrice) * 1000) / 10 : null;

  // 一人あたり出品数(皿) / 出杯数(杯) と 一品(杯)あたり原価
  // 放)飲)タグ型はそのqty、推計型はconsumedQtyから。内包型は明細がタグ化されていないため不可。
  const r1 = (n: number) => Math.round(n * 10) / 10;
  let foodQtyPerHead: number | null = null, foodUnitCost: number | null = null;
  let drinkQtyPerHead: number | null = null, drinkUnitCost: number | null = null;
  if (food != null) {
    if (m.foodQty > 0 && foodUses > 0) { foodQtyPerHead = r1(m.foodQty / foodUses); foodUnitCost = Math.round(m.foodCost / m.foodQty); }
    else if (estimated && estFood != null && m.consumedQty > 0 && poolTabeUses > 0) { foodQtyPerHead = r1(m.consumedQty / poolTabeUses); foodUnitCost = Math.round(m.consumedCost / m.consumedQty); }
  }
  if (drink != null) {
    if (m.drinkQty > 0 && allDrinkUses > 0) { drinkQtyPerHead = r1(m.drinkQty / allDrinkUses); drinkUnitCost = Math.round(m.drinkCost / m.drinkQty); }
    else if (estimated && estDrink != null && m.consumedQty > 0 && poolNomiUses > 0) { drinkQtyPerHead = r1(m.consumedQty / poolNomiUses); drinkUnitCost = Math.round(m.consumedCost / m.consumedQty); }
  }

  const model: HodaiEcon["model"] = hasInternal && hasPool ? "mixed" : hasInternal ? "internal" : hasPool ? "cha" : "none";
  const note =
    estimated ? "飲み放題等の原価は「放）/飲）」タグが無く別計上。売価0・原価>0の商品原価を利用件数で割った推計値（FWで放題ドリンクの部門/タグ整備で精緻化可能）。" :
    model === "cha" ? "放題プランは¥0計上・原価は「放）/飲）」行に計上。料理原価÷食べ放題人数、ドリンク原価÷全放題人数で一人原価を算出。" :
    model === "internal" ? "プラン行に原価が計上済み（原価内包型）。FWの原価率をそのまま使用。" :
    model === "mixed" ? "原価内包プランと¥0計上プランが混在。" :
    "放題プランを検出。料理/ドリンクが混在しFW上タグ分けされていないため一人原価は要確認（食べ放題と飲み放題の内訳をFWで分離推奨）。";

  return {
    cd, name, has: true, model, plans,
    food, drink, foodQtyPerHead, foodUnitCost, drinkQtyPerHead, drinkUnitCost,
    perHead, price: headPrice, costRatio,
    tabenomiUses, nomiUses, note,
  };
}

function fromOverride(cd: string, name: string, ov: HodaiOverride): HodaiEcon {
  const plans: PlanEcon[] = ov.plans.map((p) => ({
    nm: p.nm, kind: p.kind, uses: p.uses, priceX: p.priceX, salesIn: Math.round(p.priceX * p.uses),
    costPerHead: p.costPerHead, costRatio: p.costRatio, basis: "店別",
  }));
  const head = ov.plans.find((p) => p.kind === "tabenomi") ?? ov.plans.find((p) => p.kind === "tabe") ?? ov.plans[0];
  return {
    cd, name, has: true, model: "override", plans,
    food: ov.food ?? null, drink: ov.drink ?? null,
    foodQtyPerHead: ov.foodQtyPerHead ?? null, foodUnitCost: ov.foodUnitCost ?? null,
    drinkQtyPerHead: ov.drinkQtyPerHead ?? null, drinkUnitCost: ov.drinkUnitCost ?? null,
    perHead: head?.costPerHead ?? null, price: head?.priceX ?? null, costRatio: head?.costRatio ?? null,
    tabenomiUses: ov.plans.filter((p) => p.kind === "tabenomi").reduce((s, p) => s + p.uses, 0),
    nomiUses: ov.plans.filter((p) => p.kind === "nomi").reduce((s, p) => s + p.uses, 0),
    note: ov.note,
  };
}

// 0円原価アラート（原価0・売上>0の商品＝原価未設定の疑い。料金/値引行は収集時に除外済み）
// count/sum は全件、items は上位12件サンプル（データ量抑制のため収集時に上位のみ保持）。
export type ZeroCostAlert = { cd: string; name: string; ini: boolean; count: number; sum: number; items: { nm: string; q: number; u: number; dept: string }[] };
export function zeroCostAlerts(): ZeroCostAlert[] {
  return Object.entries(FW_MENU_COST)
    .map(([cd, m]) => ({ cd, name: nameOf(cd), ini: FW_STORES.find((s) => s.cd === cd)?.ini ?? false, count: m.zeroCostCount, sum: m.zeroCostSum, items: m.zeroCost }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}

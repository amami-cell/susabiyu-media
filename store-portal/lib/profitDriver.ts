// 利益ドライバー統合診断。店舗別P&L＋前年比(fwSnapshots)を統合し、
// 各店の営業利益を最も改善できるドライバー（原価/人件費/客単価/客数）を円換算で診断。
import { buildProfitLoss } from "./profitLoss";
import { FW_SNAPSHOTS } from "./fwSnapshots";

export type DriverKey = "cost" | "labor" | "tanka" | "kyaku";
export type Driver = { key: DriverKey; lab: string; impact: number; action: string };
export type PdStore = {
  cd: string; name: string; ini: boolean;
  sales: number; opProfit: number; opRate: number; kyakutanka: number;
  costRate: number; laborRate: number;
  drivers: Driver[];     // impact 降順
  top: Driver;           // 最優先ドライバー
  totalUpside: number;   // 全ドライバー改善の合算ポテンシャル（年・利益）
};
export type PdResult = {
  period: string; year: string;
  stores: PdStore[];     // top.impact 降順
  med: { cost: number; labor: number; tanka: number };
  driverTotals: { key: DriverKey; lab: string; total: number; count: number }[];
  grandUpside: number;   // 各店 top ドライバーの合算（最優先だけ実行した場合）
};

const DLAB: Record<DriverKey, string> = { cost: "原価", labor: "人件費", tanka: "客単価", kyaku: "客数" };
const median = (xs: number[]) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

let _cache: PdResult | null = null;

export function buildProfitDriver(): PdResult {
  if (_cache) return _cache;
  const pl = buildProfitLoss();
  const S = pl.stores;
  // 客単価・客数は fwSnapshots（ABC/日報ベースの実客数）を使う。P&Lの客数行は未入力店が多く信頼できないため。
  const snapTanka = (cd: string) => { const sn: any = (FW_SNAPSHOTS as any)[cd]; return sn && sn.kyakutanka > 0 ? sn.kyakutanka : 0; };
  const medCost = median(S.map((s) => s.costRate));
  const medLabor = median(S.map((s) => s.laborRate));
  const medTanka = median(S.map((s) => snapTanka(s.cd)));

  const stores: PdStore[] = S.map((s) => {
    const margin = (100 - s.costRate) / 100;
    const snap: any = (FW_SNAPSHOTS as any)[s.cd];
    const tanka = snap && snap.kyakutanka > 0 ? snap.kyakutanka : 0; // 税込・実客単価
    const kyaku = snap && snap.kyaku > 0 ? snap.kyaku : 0;           // 実客数
    const yoy = snap && typeof snap.yoyKyaku === "number" ? snap.yoyKyaku : null;

    const costImpact = s.costRate > medCost ? ((s.costRate - medCost) / 100) * s.sales : 0;
    const laborImpact = s.laborRate > medLabor ? ((s.laborRate - medLabor) / 100) * s.sales : 0;
    // 客単価アップは非現実的に大きくならないよう、売上増を現売上の15%までにクリップ
    // ※ tanka/medTanka は税込客単価。売上(s.sales)・margin は税抜基準のため /1.1 で税抜に揃える。
    const tankaImpact = tanka > 0 && tanka < medTanka && kyaku > 0
      ? Math.min(((medTanka - tanka) * kyaku) / 1.1, s.sales * 0.15) * margin : 0;
    // 前年割れ店のみ：前年並み客数に戻した場合の利益増（上限は現売上の30%相当でクリップ）
    let kyakuImpact = 0;
    if (yoy != null && yoy > 40 && yoy < 100 && kyaku > 0 && tanka > 0) {
      const deficit = kyaku / (yoy / 100) - kyaku;
      kyakuImpact = Math.min((deficit * tanka / 1.1) * margin, s.sales * 0.3 * margin);
    }
    const drivers: Driver[] = ([
      { key: "cost", lab: DLAB.cost, impact: Math.round(costImpact), action: `原価率を全社中央値(${medCost}%)まで改善：レシピ見直し・歩留り・仕入・ロス削減` },
      { key: "labor", lab: DLAB.labor, impact: Math.round(laborImpact), action: `人件費率を中央値(${medLabor}%)まで：人時・シフトの最適化（アイドル削減・ピーク寄せ）` },
      { key: "tanka", lab: DLAB.tanka, impact: Math.round(tankaImpact), action: `客単価を中央値(¥${medTanka.toLocaleString()})まで：＋1品・セット・コース・プレミアム訴求` },
      { key: "kyaku", lab: DLAB.kyaku, impact: Math.round(kyakuImpact), action: `客数を前年並みに回復：集客・販促・リピート（前年比${yoy ?? "-"}%）` },
    ] as Driver[]).sort((a, b) => b.impact - a.impact);

    return {
      cd: s.cd, name: s.name, ini: s.ini,
      sales: s.sales, opProfit: s.opProfit, opRate: s.opRate, kyakutanka: tanka,
      costRate: s.costRate, laborRate: s.laborRate,
      drivers, top: drivers[0], totalUpside: drivers.reduce((a, d) => a + Math.max(0, d.impact), 0),
    };
  }).filter((s) => s.top.impact > 0).sort((a, b) => b.top.impact - a.top.impact);

  const driverTotals = (["cost", "labor", "tanka", "kyaku"] as DriverKey[]).map((k) => {
    const rel = stores.filter((s) => s.top.key === k);
    return { key: k, lab: DLAB[k], total: rel.reduce((a, s) => a + s.top.impact, 0), count: rel.length };
  }).sort((a, b) => b.total - a.total);

  _cache = {
    period: pl.period, year: pl.year, stores,
    med: { cost: medCost, labor: medLabor, tanka: medTanka },
    driverTotals,
    grandUpside: stores.reduce((a, s) => a + s.top.impact, 0),
  };
  return _cache;
}

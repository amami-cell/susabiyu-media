// abc-collect-dept.mjs が出力した収集JSON（{year, ABC_REAL, ...}）を、
// アプリが読む lib/abcReal.ts（当年）と lib/abcReal2025.json（前年）へ変換する決定論コンバータ。
// これにより「収集→生成」が完全自動化され、月次タスクが人手の分類作業なしに再生成できる。
//
// 使い方（いずれか/両方）:
//   SRC2026=/abs/abc2026.json SRC2025=/abs/abc2025.json node scripts/abc-write.mjs
// 出力先は OUT2026 / OUT2025 で上書き可（既定: lib/abcReal.ts / lib/abcReal2025.json）。
// 収集JSONは { year:"2026", collectedAt, ABC_REAL:{ 店名:{ cat:[12ヶ月] } } } 形式。
import { readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const LIB = resolve(__dirname, "../lib");

const CAT_KEYS = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"];

// ABC_REAL からデータのある最終月（1..12）を求める
function monthsWithData(ABC_REAL) {
  let last = 0;
  for (const store of Object.values(ABC_REAL)) {
    for (const k of CAT_KEYS) {
      for (const r of store[k] || []) if ((r.kyakusu || 0) > 0 && r.month > last) last = r.month;
    }
  }
  return last || 12;
}
function loadSrc(p) {
  const j = JSON.parse(readFileSync(p, "utf8"));
  const ABC_REAL = j.ABC_REAL || j.stores; // 収集JSONは ABC_REAL、万一 stores 形式でも許容
  if (!ABC_REAL || typeof ABC_REAL !== "object") throw new Error(`ABC_REAL not found in ${p}`);
  const year = String(j.year || "");
  return { year, ABC_REAL };
}

// 当年 → lib/abcReal.ts（byte安定：JSON.stringifyのコンパクト形）
function writeAbcRealTs(src, outPath) {
  const { year, ABC_REAL } = src;
  const mwd = monthsWithData(ABC_REAL);
  const period = `${year}年1〜${mwd}月（FW実データ・税抜）`;
  const labels = Array.from({ length: mwd }, (_, i) => `${i + 1}月`);
  const stores = Object.keys(ABC_REAL);
  const ts = `// 自動生成: FW ABC分析 実データ（fn28メニュー明細・月別・税抜）。scripts/abc-collect-dept.mjs で再生成。
// 業態分類：menu_cd先頭6桁の部門コードで分類。ランチ部門=「定食/ランチ/日替/御膳」を含む品目のある部門（晩)除く）。丼物もランチに含む。
// 指標: kyakusu=販売点数, uriage=税抜売上, genkaritsu=原価率, kyakutanka=売上/点数, avgPerDay=点数/暦日, uriageKosei=当月売上構成比。12月は未到来で0。
import type { StoreYear } from "./abcData";

export const ABC_PERIOD = ${JSON.stringify(period)};
export const ABC_MONTHS_WITH_DATA = ${mwd};
export const ABC_PERIOD_LABELS: string[] = ${JSON.stringify(labels)};
export const ABC_STORES: string[] = ${JSON.stringify(stores)};

export const ABC_REAL: Record<string, StoreYear> = ${JSON.stringify(ABC_REAL)};
`;
  writeFileSync(outPath, ts);
  return { period, mwd, nStores: stores.length };
}

// 前年 → lib/abcReal2025.json（{period, year, monthsWithData, collectedAt, stores}）
function writePrevJson(src, outPath) {
  const { year, ABC_REAL } = src;
  const mwd = monthsWithData(ABC_REAL);
  const period = `${year}年1〜${mwd}月（FW実データ・税抜）`;
  const obj = { period, year: Number(year), monthsWithData: mwd, collectedAt: new Date().toISOString(), stores: ABC_REAL };
  writeFileSync(outPath, JSON.stringify(obj));
  return { period, mwd, nStores: Object.keys(ABC_REAL).length };
}

let did = false;
if (process.env.SRC2026) {
  const out = process.env.OUT2026 || resolve(LIB, "abcReal.ts");
  const r = writeAbcRealTs(loadSrc(process.env.SRC2026), out);
  console.log(`[abcReal.ts] ${out}  period=${r.period} 店数=${r.nStores} monthsWithData=${r.mwd}`);
  did = true;
}
if (process.env.SRC2025) {
  const out = process.env.OUT2025 || resolve(LIB, "abcReal2025.json");
  const r = writePrevJson(loadSrc(process.env.SRC2025), out);
  console.log(`[abcReal2025.json] ${out}  period=${r.period} 店数=${r.nStores} monthsWithData=${r.mwd}`);
  did = true;
}
if (!did) { console.error("SRC2026 か SRC2025 を指定してください"); process.exit(1); }

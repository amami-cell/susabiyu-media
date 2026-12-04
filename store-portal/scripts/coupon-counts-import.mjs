// 媒体クーポンの「月別クーポン利用件数」をCSVから取り込む雛形。
// 各媒体の管理画面(ホットペッパー/ぐるなび)からエクスポートした件数を、
// 店舗×月で couponData.ts の counts に反映する（クーポン文と同じく再生成で消えない）。
//
// 使い方:
//   node scripts/coupon-counts-import.mjs <CSVパス> [--dry]
//   例: node scripts/coupon-counts-import.mjs ./coupon_202610.csv
//
// CSVの形式（ヘッダー必須・列順は自由・BOM可）:
//   店舗名,年月,件数
//   すさび湯 歌舞伎町,2026-10,120
//   GOLD京都ポルタ店,2026/10,54
//   ※「店舗名」は cd(例 0001015) でも可。
//   ※「年月」は 2026-10 / 2026/10 / 2026年10月 / 10月(2026年扱い) いずれも可。
//   ※ヘッダー名の別名も許容: 店舗/店/store, 月/month, 件数/利用件数/count
//
// 取り込み後、couponData.ts を自動で再生成する（--dry では書き込みのみスキップ）。
import { readFileSync, writeFileSync, existsSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { execFileSync } from "child_process";
const __dirname = dirname(fileURLToPath(import.meta.url));

const csvPath = process.argv[2];
const DRY = process.argv.includes("--dry");
if (!csvPath) { console.error("使い方: node scripts/coupon-counts-import.mjs <CSVパス> [--dry]"); process.exit(1); }
if (!existsSync(csvPath)) { console.error("CSVが見つかりません:", csvPath); process.exit(1); }

// 店名→cd（fwStores）。cd 直接指定にも対応。
const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => String(s || "").replace(/[\s　]/g, "");
const cdByNorm = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s.cd]));
const cdSet = new Set(FW_STORES.map((s) => s.cd));

// 最小CSVパーサ（ダブルクオート対応）
function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (c === "\r") { /* skip */ }
    else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
}

// 年月の正規化 → "YYYY-MM"
function normMonth(v) {
  const s = String(v || "").trim();
  let m = s.match(/(\d{4})\D+(\d{1,2})/);           // 2026-10 / 2026/10 / 2026年10月
  if (m) return `${m[1]}-${String(+m[2]).padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})月?$/);                      // 10 / 10月 → 2026年扱い
  if (m) return `2026-${String(+m[1]).padStart(2, "0")}`;
  return null;
}

// ヘッダー列の同定
function colIndex(header, aliases) {
  for (let i = 0; i < header.length; i++) if (aliases.includes(norm(header[i]))) return i;
  return -1;
}

const rows = parseCsv(readFileSync(csvPath, "utf8"));
if (rows.length < 2) { console.error("データ行がありません（ヘッダー＋1行以上が必要）"); process.exit(1); }
const header = rows[0];
const iStore = colIndex(header, ["店舗名", "店舗", "店", "store", "tenpo", "cd"]);
const iMonth = colIndex(header, ["年月", "月", "month", "ym"]);
const iCount = colIndex(header, ["件数", "利用件数", "クーポン利用件数", "count", "uses"]);
if (iStore < 0 || iMonth < 0 || iCount < 0) {
  console.error("ヘッダーに 店舗名 / 年月 / 件数 の列が必要です。認識した列:", header.join(" | "));
  process.exit(1);
}

// 既存の counts を読み込み（cd → {YYYY-MM: 件数}）
const countsPath = resolve(__dirname, "coupon_counts.json");
let counts = {};
try { counts = JSON.parse(readFileSync(countsPath, "utf8")); } catch {}

let ok = 0; const unknown = [], badMonth = [], badCount = [];
for (let r = 1; r < rows.length; r++) {
  const row = rows[r];
  const rawStore = (row[iStore] || "").trim();
  const cd = cdSet.has(rawStore) ? rawStore : cdByNorm[norm(rawStore)];
  const month = normMonth(row[iMonth]);
  const n = parseInt(String(row[iCount]).replace(/[^\d-]/g, ""), 10);
  if (!cd) { unknown.push(rawStore); continue; }
  if (!month) { badMonth.push(`${rawStore}:${row[iMonth]}`); continue; }
  if (!Number.isFinite(n) || n < 0) { badCount.push(`${rawStore}:${row[iCount]}`); continue; }
  counts[cd] = { ...(counts[cd] || {}), [month]: n };
  ok++;
}

console.log(`取り込み: ${ok}行 反映`);
if (unknown.length) console.log(`  店舗名が未解決(${unknown.length}): ${[...new Set(unknown)].join(", ")}`);
if (badMonth.length) console.log(`  年月が不正(${badMonth.length}): ${badMonth.join(", ")}`);
if (badCount.length) console.log(`  件数が不正(${badCount.length}): ${badCount.join(", ")}`);

if (DRY) { console.log("--dry のため書き込みはスキップしました。"); process.exit(0); }
if (ok === 0) { console.log("有効な行がなかったため何も書き込みませんでした。"); process.exit(0); }

writeFileSync(countsPath, JSON.stringify(counts, null, 1) + "\n");
console.log("書き出し:", countsPath);
// couponData.ts を再生成（counts を反映）
execFileSync("node", [resolve(__dirname, "coupon-seed.mjs")], { stdio: "inherit" });
console.log("完了: couponData.ts にクーポン利用件数を反映しました。ビルド/コミットは別途実施してください。");

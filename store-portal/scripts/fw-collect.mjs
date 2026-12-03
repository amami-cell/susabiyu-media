// FW（FOODING JOURNAL）オンデマンド収集スクリプト（近隣比較・Phase2）。
// 任意の tenpoCd 群について、ABC分析(fn28)から部門非依存の指標を集計し、
// lib/fwSnapshots.json にスナップショットを書き出す。アプリ(NeighborCompare)が読む。
//
// FWはAngularログインのためサーバーレスでは叩けない。本スクリプトは Playwright で
// ログイン→gateway.php を叩く「収集ジョブ」。CI/サーバーレスのビルド経路には含めない
// （playwright は devDependency 任意）。ローカル/自己ホスト/ワーカーで実行する。
//
// 使い方:
//   FWID=xxxx FWPW=xxxx node store-portal/scripts/fw-collect.mjs \
//     --cds 0001001,0001089,0001725,0008012 --from 2026/01/01 --to 2026/10/31
//
// 認証情報は必ず環境変数で渡す（コードに書かない）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
// playwright は devDependency（収集ジョブ専用）。通常は "playwright" で解決。
// このリポジトリに未導入の実行環境では PW_MODULE=/abs/path/to/playwright を指定可。
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/fwSnapshots.json");

function arg(name, def) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
const CDS = arg("cds", "").split(",").map((s) => s.trim()).filter(Boolean);
const FROM = arg("from", "2026/01/01");
const TO = arg("to", "2026/10/31");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }
if (!CDS.length) { console.error("--cds 0001001,... を指定してください"); process.exit(1); }

async function login(p) {
  for (let a = 0; a < 4; a++) {
    await p.goto("https://www2.pros-asp.net/corp/hassin/index", { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(3500);
    try {
      await p.locator('input.validation-field[type="text"]').first().focus();
      await p.keyboard.type(FWID, { delay: 110 });
      await p.locator('input.validation-field[type="password"]').first().focus();
      await p.keyboard.type(FWPW, { delay: 110 });
      await p.keyboard.press("Tab"); await p.waitForTimeout(500);
      await p.locator('button:has-text("ログイン")').first().click({ force: true, timeout: 6000 });
      await p.waitForTimeout(6000);
      if (/app\/top/.test(p.url())) return true;
    } catch (e) {}
  }
  return false;
}

function classifyDept(name) {
  const n = name || "";
  if (/飲み放題|飲放|放題/.test(n) && !/食べ放題/.test(n)) return "nomihodai";
  if (/食べ放題/.test(n)) return "tabehodai";
  if (/ランチ|定食|昼/.test(n)) return "lunch";
  if (/宴会|コース|パーティ/.test(n)) return "enkai";
  return "arakaruto";
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({ force: true, timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2000);

  const snap = {};
  for (const cd of CDS) {
    const data = await p.evaluate(async ({ cd, FROM, TO }) => {
      const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
      const r = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
        body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) });
      const j = await r.json();
      return (j.detailData || [])[0] || [];
    }, { cd, FROM, TO });

    let sales = 0, cost = 0, otoshi = 0, nomi = 0, items = 0;
    const byCat = { arakaruto: 0, lunch: 0, enkai: 0, tabehodai: 0, nomihodai: 0 };
    let hasDept = false;
    const menus = [];
    for (const it of data) {
      const u = +it.uriage_gaku || 0, g = +it.genka_gaku || 0, q = +it.hanbai_su || 0;
      const nm = it.menu_name || "";
      sales += u; cost += g; items++;
      if (/お通し/.test(nm)) otoshi += q;
      if (/飲み放題|飲放|放題/.test(nm) && !/食べ放題/.test(nm)) nomi += q;
      if (it.deptname) { hasDept = true; byCat[classifyDept(it.deptname)] += u; }
      menus.push({ nm, q, sales: u });
    }
    menus.sort((a, c) => c.sales - a.sales);
    snap[cd] = {
      period: FROM + "〜" + TO,
      salesPretax: Math.round(sales),
      costRate: sales > 0 ? Math.round((cost / sales) * 1000) / 10 : 0,
      otoshi, nomi, itemCount: items,
      byCat: hasDept ? byCat : null,
      top: menus.slice(0, 10),
      collectedAt: new Date().toISOString(),
    };
    console.log(`${cd}: 税抜¥${snap[cd].salesPretax.toLocaleString()} 原価率${snap[cd].costRate}% お通し${otoshi} 飲放${nomi} 部門${hasDept ? "有" : "無"}`);
    await new Promise((z) => setTimeout(z, 400));
  }
  await b.close();

  let prev = {};
  try { prev = JSON.parse(readFileSync(OUT, "utf8")); } catch {}
  const merged = { ...prev, ...snap };
  mkdirSync(dirname(OUT), { recursive: true });
  // データキャッシュ(.json・マージ用)
  writeFileSync(OUT, JSON.stringify(merged, null, 1));
  // アプリが import する .ts モジュール（生成物・.jsonと同期）
  const TS = resolve(__dirname, "../lib/fwSnapshots.ts");
  const head =
    "// 自動生成: FW オンデマンド収集スナップショット（scripts/fw-collect.mjs）。手動編集しない。\n" +
    "// 生成元: FW ABC分析 fn28・期間集計・税抜。cd=tenpoCd。\n" +
    "export type FwSnapshot = {\n" +
    "  period: string; salesPretax: number; costRate: number; otoshi: number; nomi: number;\n" +
    "  itemCount: number; byCat: Record<string, number> | null;\n" +
    "  top: { nm: string; q: number; sales: number }[]; collectedAt: string;\n};\n" +
    "export const FW_SNAPSHOTS: Record<string, FwSnapshot> = ";
  writeFileSync(TS, head + JSON.stringify(merged, null, 1) + ";\n");
  console.log("書き出し:", OUT, "/", TS, "全", Object.keys(merged).length, "店");
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

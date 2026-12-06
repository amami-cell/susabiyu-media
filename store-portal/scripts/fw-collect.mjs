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

  // fn214(日報・前年) の対象：year と months（FROM〜TO を同一年の月レンジとみなす）
  const year = FROM.split("/")[0];
  const mFrom = +FROM.split("/")[1], mTo = +TO.split("/")[1];
  const months = [];
  for (let m = mFrom; m <= mTo; m++) months.push(String(m));
  // 時間帯バンド（時刻→帯）
  const BANDS = { lunch: [10, 11, 12, 13], idle: [14, 15, 16], dinner: [17, 18, 19, 20, 21], late: [22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] };

  // チェックポイント保存：store単位で呼び、既存とマージして都度書き出す（途中で落ちても消えない）。
  const TS = resolve(__dirname, "../lib/fwSnapshots.ts");
  const TS_HEAD =
    "// 自動生成: FW オンデマンド収集スナップショット（scripts/fw-collect.mjs）。手動編集しない。\n" +
    "// 生成元: FW ABC分析 fn28・期間集計・税抜。cd=tenpoCd。\n" +
    "export type FwSnapshot = {\n" +
    "  period: string; salesPretax: number; costRate: number; otoshi: number; nomi: number;\n" +
    "  itemCount: number; byCat: Record<string, number> | null;\n" +
    "  top: { nm: string; q: number; sales: number }[];\n" +
    "  kyaku: number; salesTaxIncl: number; kyakutanka: number;\n" +
    "  yoyKyaku: number | null; yoySales: number | null;\n" +
    "  bands: { lunch: number; idle: number; dinner: number; late: number };\n" +
    "  dow: Record<string, number>;\n" +
    "  collectedAt: string;\n};\n" +
    "export const FW_SNAPSHOTS: Record<string, FwSnapshot> = ";
  function save(snapObj) {
    let prev = {};
    try { prev = JSON.parse(readFileSync(OUT, "utf8")); } catch {}
    const merged = { ...prev, ...snapObj };
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify(merged, null, 1));
    writeFileSync(TS, TS_HEAD + JSON.stringify(merged, null, 1) + ";\n");
    return Object.keys(merged).length;
  }

  const snap = {};
  const failed = [];
  for (const cd of CDS) {
    let raw = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        raw = await p.evaluate(async ({ cd, FROM, TO, year, months }) => {
      const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
      const post = (body) => fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify(body) }).then((r) => r.json());
      // fn28 ABC（メニュー明細）
      const abc = await post({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" });
      const items = (abc.detailData || [])[0] || [];
      // fn214 日報（月別・前年付き）：客数・売上・前年を合算、曜日別客数も集計
      let kyaku = 0, salesTax = 0, preKyaku = 0, preSales = 0;
      const dow = { 月: 0, 火: 0, 水: 0, 木: 0, 金: 0, 土: 0, 日: 0 };
      for (const m of months) {
        try {
          const j = await post({ tenpoCd: cd, salesType: "0", compareType: "0", franchise: "0", year, month: m, functionId: 214, phpCallClassName: "SearchMonthlyDailySalesEachDay", category: "sales", requestMethod: "POST" });
          for (const d of j.eachDayData || []) {
            const k = +d.kyaku_su || 0;
            kyaku += k; salesTax += +d.sales || 0; preKyaku += +d.pre_kyaku_su || 0; preSales += +d.pre_sales || 0;
            const w = d.week; if (w && dow[w] !== undefined) dow[w] += k;
          }
        } catch (e) {}
        await new Promise((z) => setTimeout(z, 60));
      }
      // fn27 時間帯（レンジ集計）：時刻別客数
      let hours = [];
      try { const j = await post({ tenpoCd: cd, fromDate: FROM, toDate: TO, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" }); hours = (j.data || []).map((x) => ({ h: +x.jikan, kyaku: +x.kyaku_su || 0 })); } catch (e) {}
          return { items, kyaku, salesTax, preKyaku, preSales, hours, dow };
        }, { cd, FROM, TO, year, months });
        break; // 成功
      } catch (e) {
        console.log(`  ${cd} 試行${attempt}/3 失敗: ${String(e).slice(0, 60)}`);
        if (attempt < 3) await new Promise((z) => setTimeout(z, 1500 * attempt));
      }
    }
    if (!raw) { failed.push(cd); console.log(`${cd}: ✗ 取得失敗（スキップ・次回再収集で回収）`); continue; }

    // ABC集計
    let sales = 0, cost = 0, otoshi = 0, nomi = 0, itemsN = 0;
    const byCat = { arakaruto: 0, lunch: 0, enkai: 0, tabehodai: 0, nomihodai: 0 };
    let hasDept = false;
    const menus = [];
    for (const it of raw.items) {
      const u = +it.uriage_gaku || 0, g = +it.genka_gaku || 0, q = +it.hanbai_su || 0;
      const nm = it.menu_name || "";
      sales += u; cost += g; itemsN++;
      if (/お通し/.test(nm)) otoshi += q;
      if (/飲み放題|飲放|放題/.test(nm) && !/食べ放題/.test(nm)) nomi += q;
      if (it.deptname) { hasDept = true; byCat[classifyDept(it.deptname)] += u; }
      menus.push({ nm, q, sales: u });
    }
    menus.sort((a, c) => c.sales - a.sales);
    // 時間帯バンド（客数）
    const bands = { lunch: 0, idle: 0, dinner: 0, late: 0 };
    for (const hr of raw.hours) for (const [band, hs] of Object.entries(BANDS)) if (hs.includes(hr.h)) bands[band] += hr.kyaku;
    const kyaku = raw.kyaku;
    snap[cd] = {
      period: FROM + "〜" + TO,
      salesPretax: Math.round(sales),
      costRate: sales > 0 ? Math.round((cost / sales) * 1000) / 10 : 0,
      otoshi, nomi, itemCount: itemsN,
      byCat: hasDept ? byCat : null,
      top: menus.slice(0, 10),
      kyaku,
      salesTaxIncl: Math.round(raw.salesTax),
      kyakutanka: kyaku > 0 ? Math.round(raw.salesTax / kyaku) : 0,
      yoyKyaku: raw.preKyaku > 0 ? Math.round((kyaku / raw.preKyaku) * 1000) / 10 : null,
      yoySales: raw.preSales > 0 ? Math.round((raw.salesTax / raw.preSales) * 1000) / 10 : null,
      bands,
      dow: raw.dow,
      collectedAt: new Date().toISOString(),
    };
    const s = snap[cd];
    console.log(`${cd}: 税抜¥${s.salesPretax.toLocaleString()} 原価率${s.costRate}% 客数${kyaku.toLocaleString()} 客単価¥${s.kyakutanka} YoY客数${s.yoyKyaku ?? "-"}% 時間帯[昼${bands.lunch}/夜${bands.dinner}] 部門${hasDept ? "有" : "無"}`);
    save(snap); // ★店単位チェックポイント保存（ここまでの収集は必ず残る）
    await new Promise((z) => setTimeout(z, 400));
  }
  await b.close();

  const total = save(snap);
  console.log("書き出し:", OUT, "/", TS, "全", total, "店" + (failed.length ? ` ／ 取得失敗${failed.length}店: ${failed.join(",")}（--cds で再収集を）` : ""));
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

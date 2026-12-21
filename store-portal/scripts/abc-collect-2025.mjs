// 2025年のABC分析（月別・カテゴリ別・税抜）を FW fn28 から収集し、新規ファイル
// lib/abcReal2025.json に出力する。既存 lib/abcReal.ts（2026年）は変更しない（読み取りのみ）。
// 使い方: FWID=.. FWPW=.. PW_MODULE=/opt/node-tools/node_modules/playwright \
//          node store-portal/scripts/abc-collect-2025.mjs
import { readFileSync, writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));

const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }
const YEAR = "2025";
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; // 2025は通年
const CAL_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CAT_KEYS = ["arakaruto", "lunch", "enkai", "tabehodai", "nomihodai"];
const LOG = resolve(__dirname, "../../_abc2025.log");
const log = (m) => { const s = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s + "\n"); } catch {} };

const abcSrc = readFileSync(resolve(__dirname, "../lib/abcReal.ts"), "utf8");
const ABC_STORES = JSON.parse(abcSrc.match(/ABC_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => s.replace(/[\s　]/g, "");
const cdByNorm = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s.cd]));

function classifyBiz(dept, name) {
  const n = dept || name || "";
  if (/飲み放題|飲放|放題/.test(n) && !/食べ放題/.test(n)) return "nomihodai";
  if (/食べ放題/.test(n)) return "tabehodai";
  if (/ランチ|定食|日替|昼/.test(n)) return "lunch";
  if (/宴会|コース|パーティ|宴/.test(n)) return "enkai";
  return "arakaruto";
}
function zero(m) { return { month: m, kyakusu: 0, uriage: 0, genkaritsu: 0, days: CAL_DAYS[m - 1], kyakutanka: 0, avgPerDay: 0, uriageKosei: 0 }; }

async function login(p) {
  for (let a = 0; a < 4; a++) {
    await p.goto("https://www2.pros-asp.net/corp/hassin/index", { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(3500);
    try {
      await p.locator('input.validation-field[type="text"]').first().focus(); await p.keyboard.type(FWID, { delay: 110 });
      await p.locator('input.validation-field[type="password"]').first().focus(); await p.keyboard.type(FWPW, { delay: 110 });
      await p.keyboard.press("Tab"); await p.waitForTimeout(500);
      await p.locator('button:has-text("ログイン")').first().click({ force: true, timeout: 6000 });
      await p.waitForTimeout(6000);
      if (/app\/top/.test(p.url())) return true;
    } catch (e) {}
  }
  return false;
}

(async () => {
  log(`開始: ${ABC_STORES.length}店 × ${MONTHS.length}ヶ月（${YEAR}年）`);
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { log("LOGIN FAILED"); await b.close(); process.exit(1); }
  log("ログイン成功");
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({ force: true, timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2000);

  const ABC_REAL = {};
  let done = 0;
  for (const name of ABC_STORES) {
    const cd = cdByNorm[norm(name)];
    const year = {}; for (const k of CAT_KEYS) year[k] = [];
    if (!cd) { log(`${name}: cd不明→0埋め`); for (const k of CAT_KEYS) for (let m = 1; m <= 12; m++) year[k].push(zero(m)); ABC_REAL[name] = year; continue; }
    const perMonth = await p.evaluate(async ({ cd, year, months }) => {
      const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
      const out = {};
      for (const m of months) {
        const from = `${year}/${String(m).padStart(2, "0")}/01`;
        const to = `${year}/${String(m).padStart(2, "0")}/${new Date(+year, m, 0).getDate()}`;
        try {
          const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
            body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: from, toDate: to, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
          out[m] = (j.detailData || [])[0] || [];
        } catch (e) { out[m] = []; }
        await new Promise((z) => setTimeout(z, 70));
      }
      return out;
    }, { cd, year: YEAR, months: MONTHS });

    for (const m of MONTHS) {
      const items = perMonth[m] || [];
      const agg = {}; for (const k of CAT_KEYS) agg[k] = { q: 0, u: 0, g: 0 };
      for (const it of items) {
        const k = classifyBiz(it.deptname, it.menu_name);
        agg[k].q += +it.hanbai_su || 0; agg[k].u += +it.uriage_gaku || 0; agg[k].g += +it.genka_gaku || 0;
      }
      const totalU = CAT_KEYS.reduce((s, k) => s + agg[k].u, 0);
      const days = CAL_DAYS[m - 1];
      for (const k of CAT_KEYS) {
        const a = agg[k];
        year[k].push({
          month: m, kyakusu: a.q, uriage: Math.round(a.u),
          genkaritsu: a.u > 0 ? Math.round((a.g / a.u) * 1000) / 10 : 0,
          days, kyakutanka: a.q > 0 ? Math.round(a.u / a.q) : 0,
          avgPerDay: Math.round(a.q / days),
          uriageKosei: totalU > 0 ? Math.round((a.u / totalU) * 1000) / 10 : 0,
        });
      }
    }
    ABC_REAL[name] = year;
    done++;
    const yr = CAT_KEYS.reduce((s, k) => s + year[k].reduce((a, r) => a + r.uriage, 0), 0);
    const lunchYr = year.lunch.reduce((a, r) => a + r.kyakusu, 0);
    log(`(${done}/${ABC_STORES.length}) ${name}: 税抜¥${Math.round(yr / 1e4).toLocaleString()}万・ランチ出品${lunchYr.toLocaleString()}点`);
  }
  await b.close();

  const outObj = {
    period: `${YEAR}年1〜12月（FW実データ・税抜）`,
    year: Number(YEAR),
    monthsWithData: 12,
    collectedAt: new Date().toISOString(),
    stores: ABC_REAL,
  };
  writeFileSync(resolve(__dirname, "../lib/abcReal2025.json"), JSON.stringify(outObj));
  log(`完了: lib/abcReal2025.json 出力（${Object.keys(ABC_REAL).length}店）`);
})().catch((e) => { log("FATAL " + String(e).slice(0, 200)); process.exit(1); });

// FW 月別予算（BudgetMonthly / profitloss fn90）収集。
// Initial で line_number→item_name を取得し、Search（店舗別・月別）の budget_value を品目に紐付け。
// 売上・粗利・人件費・FL・店舗利益の予算を通期合算し lib/budgetData.json へ。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-budget.mjs [--year 2026] [--from 1] [--to 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/budgetData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);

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
    } catch {}
  }
  return false;
}

const numf = (v) => { if (v == null || v === "") return 0; const n = +String(v).replace(/,/g, ""); return Number.isNaN(n) ? 0 : n; };
// 品目名→出力キー
function classify(nm) {
  if (!nm) return null;
  if (/売上高/.test(nm)) return "sales";
  if (/売上総利益/.test(nm)) return "gross";
  if (/人件費小計/.test(nm)) return "labor";
  if (/ＦＬ小計|FL小計/.test(nm)) return "fl";
  if (/予想利益/.test(nm)) return "profit";
  if (/客数/.test(nm)) return "kyaku";
  return null;
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  // Initial：line_number → item_name
  const lineMap = await p.evaluate(async () => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/profitloss/gateway.php";
    const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
      body: JSON.stringify({ functionId: 90, phpCallClassName: "BudgetMonthlyInitial", category: "profitloss", requestMethod: "POST" }) }).then((r) => r.json());
    const m = {};
    for (const row of j.data || []) if (row.line_number != null) m[row.line_number] = row.item_name;
    return m;
  });
  const keyByLine = {}; for (const [ln, nm] of Object.entries(lineMap)) { const k = classify(nm); if (k) keyByLine[ln] = k; }
  console.log("予算レイアウト品目数:", Object.keys(lineMap).length, "／ 紐付け:", JSON.stringify(keyByLine));

  const stores = [];
  let done = 0, withBudget = 0;
  for (const st of FW_STORES) {
    const cd = st.cd;
    const acc = { sales: 0, gross: 0, labor: 0, fl: 0, profit: 0, kyaku: 0 };
    let any = false, monthsN = 0;
    for (let m = MFROM; m <= MTO; m++) {
      const mm = String(m).padStart(2, "0");
      let rows = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          rows = await p.evaluate(async ({ cd, YEAR, mm }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/profitloss/gateway.php";
            const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
              body: JSON.stringify({ tenpoCd: cd, targetYear: YEAR, targetMonth: mm, targetpage: 0, functionId: 90, phpCallClassName: "BudgetMonthlySearch", category: "profitloss", requestMethod: "POST" }) }).then((r) => r.json());
            return (j.data || []).map((d) => ({ ln: d.item_line_number, v: d.budget_value }));
          }, { cd, YEAR, mm });
          break;
        } catch (e) { if (attempt < 2) await new Promise((z) => setTimeout(z, 1000)); }
      }
      if (!rows || !rows.length) continue;
      let mAny = false;
      for (const row of rows) { const k = keyByLine[row.ln]; if (!k) continue; const v = numf(row.v); if (v) { acc[k] += v; mAny = true; } }
      if (mAny) { any = true; monthsN++; }
      await new Promise((z) => setTimeout(z, 70));
    }
    done++;
    if (any && acc.sales > 0) {
      withBudget++;
      stores.push({ cd, name: st.name, months: monthsN, budgetSales: acc.sales, budgetGross: acc.gross, budgetLabor: acc.labor, budgetFl: acc.fl, budgetProfit: acc.profit, budgetKyaku: acc.kyaku });
    }
    if (done % 10 === 0 || (any && acc.sales > 0)) console.log(`(${done}/${FW_STORES.length}) ${st.name}: ${any && acc.sales > 0 ? `予算売上¥${Math.round(acc.sales).toLocaleString()} 利益¥${Math.round(acc.profit).toLocaleString()}` : "予算なし"}`);
    writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, monthsRange: [MFROM, MTO], collectedAt: new Date().toISOString(), stores }, null, 0));
  }
  await b.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, monthsRange: [MFROM, MTO], collectedAt: new Date().toISOString(), stores }, null, 0));
  console.log(`書き出し: ${OUT} / 予算あり${withBudget}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

// FW 時間帯別人件費（TimeZoneExpense / sales fn943）収集。
// 日別×時間(0-23)の 売上・人件費・人時 を時間帯バンドに集計 → lib/timeExpenseData.json。
// イニシエート店・指定月（既定 2026年11月）。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-timeexpense.mjs [--year 2026] [--month 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/timeExpenseData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = arg("year", "2026"), MONTH = arg("month", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const INI = FW_STORES.filter((s) => s.ini);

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

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  const stores = [];
  let done = 0;
  for (const st of INI) {
    const cd = st.cd;
    let agg = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        agg = await p.evaluate(async ({ cd, YEAR, MONTH }) => {
          const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
          const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
            body: JSON.stringify({ year: YEAR, month: MONTH, tenpoCd: "'" + cd + "'", salesType: "0", functionId: 943, phpCallClassName: "TimeZoneExpenseSearch", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
          const f = (v) => { if (v == null || v === "") return 0; const n = +String(v).replace(/,/g, ""); return Number.isNaN(n) ? 0 : n; };
          const band = (h) => (h >= 10 && h <= 13 ? "lunch" : h >= 14 && h <= 16 ? "idle" : h >= 17 && h <= 21 ? "dinner" : "late");
          const byHour = {}; const byBand = { lunch: { sales: 0, expense: 0, people: 0 }, idle: { sales: 0, expense: 0, people: 0 }, dinner: { sales: 0, expense: 0, people: 0 }, late: { sales: 0, expense: 0, people: 0 } };
          let dayTotalExpense = 0; // days_total_expense の合算（検証用）
          for (const row of j.data || []) {
            dayTotalExpense += f(row.days_total_expense);
            for (let h = 0; h < 24; h++) {
              const sales = f(row["times_value_profit" + h]);
              const expense = f(row["times_value_expense" + h]);
              const people = f(row["times_value_people" + h]);
              if (sales === 0 && expense === 0 && people === 0) continue;
              (byHour[h] ||= { sales: 0, expense: 0, people: 0 });
              byHour[h].sales += sales; byHour[h].expense += expense; byHour[h].people += people;
              const bd = band(h); byBand[bd].sales += sales; byBand[bd].expense += expense; byBand[bd].people += people;
            }
          }
          const total = { sales: 0, expense: 0, people: 0 };
          for (const bd of Object.values(byBand)) { total.sales += bd.sales; total.expense += bd.expense; total.people += bd.people; }
          return { byHour, byBand, total, dayTotalExpense, nDays: (j.data || []).length };
        }, { cd, YEAR, MONTH });
        break;
      } catch (e) { if (attempt < 3) await new Promise((z) => setTimeout(z, 1300 * attempt)); }
    }
    if (!agg) { console.log(`${st.name}: ✗ 取得失敗`); continue; }
    // 丸め
    const r2 = (o) => ({ sales: Math.round(o.sales), expense: Math.round(o.expense), people: Math.round(o.people * 10) / 10 });
    const byHour = {}; for (const [h, v] of Object.entries(agg.byHour)) byHour[h] = r2(v);
    const byBand = {}; for (const [k, v] of Object.entries(agg.byBand)) byBand[k] = r2(v);
    stores.push({ cd, name: st.name, total: r2(agg.total), byBand, byHour });
    done++;
    const t = agg.total;
    // 検証：時間別人件費の合計 vs days_total_expense 合計（一致すれば日次・正しい）
    console.log(`(${done}/${INI.length}) ${st.name}: 売上¥${Math.round(t.sales).toLocaleString()} 人件費¥${Math.round(t.expense).toLocaleString()} 人時${Math.round(t.people)} 人件費率${t.sales > 0 ? (t.expense / t.sales * 100).toFixed(1) : 0}% [検証:days_total合算¥${Math.round(agg.dayTotalExpense).toLocaleString()} ${agg.nDays}日]`);
    writeFileSync(OUT, JSON.stringify({ year: YEAR, month: MONTH, period: `${YEAR}年${MONTH}月`, collectedAt: new Date().toISOString(), stores }, null, 0));
  }
  await b.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, month: MONTH, period: `${YEAR}年${MONTH}月`, collectedAt: new Date().toISOString(), stores }, null, 0));
  console.log(`書き出し: ${OUT} / ${stores.length}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

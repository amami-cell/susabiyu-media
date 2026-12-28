// FW 店舗別損益計算書（fn96）を 2026・2025 の月別で収集 → lib/plMonthly.json。
// 前年比P&L（A）と月次トレンド（B）の共通データ。1回のPOSTで全店ぶん返る。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-pl-monthly.mjs [--from 1] [--to 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/plMonthly.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
const YEARS = ["2026", "2025"];
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => String(s || "").replace(/\s|　/g, "").replace(/[（(].*?[）)]/g, "").toLowerCase();
const cdByNorm = {}; for (const s of FW_STORES) cdByNorm[norm(s.name)] = s.cd;
const iniByCd = {}; for (const s of FW_STORES) iniByCd[s.cd] = !!s.ini;
const CDLIST = FW_STORES.map((s) => "'" + s.cd + "'").join(",");

const LINE = { "売上高（税抜き）": "sales", "（客数）": "kyaku", "【売上総利益】": "gross", "【人件費小計】": "labor", "【ＦＬ小計】": "fl", "【合計　販管費】": "sga", "予想利益": "profit" };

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

  // store cd -> { name, ini, "2026":[{m,...}], "2025":[{m,...}] }
  const acc = {};
  for (const YEAR of YEARS) {
    for (let m = MFROM; m <= MTO; m++) {
      const mm = String(m).padStart(2, "0");
      let res = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          res = await p.evaluate(async ({ CDLIST, YEAR, mm, LINE }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/profitloss/gateway.php";
            const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
              body: JSON.stringify({ tenpoCd: CDLIST, targetYear: YEAR, targetMonth: mm, unitFlag: 0, functionId: 96, phpCallClassName: "EarningsStatementStoreSearch", category: "profitloss", requestMethod: "POST" }) }).then((r) => r.json());
            const header = j.headerData || [];
            const out = header.map((h, i) => ({ name: h && h.name ? h.name : "", lines: {} }));
            for (const row of j.data || []) {
              const key = LINE[row.item_name]; if (!key) continue;
              for (let i = 0; i < out.length; i++) { const v = row["results_amount" + i]; const num = v == null || v === "" ? 0 : +String(v).replace(/,/g, ""); if (!Number.isNaN(num)) out[i].lines[key] = num; }
            }
            return out;
          }, { CDLIST, YEAR, mm, LINE });
          break;
        } catch (e) { if (attempt < 3) await new Promise((z) => setTimeout(z, 1500 * attempt)); }
      }
      if (!res) { console.log(`${YEAR}/${mm}: ✗`); continue; }
      let n = 0;
      for (const st of res) {
        if (!st.name) continue;
        const cd = cdByNorm[norm(st.name)] || "名称:" + st.name;
        const L = st.lines; const sales = L.sales || 0;
        if (sales <= 0) continue;
        const a = (acc[cd] ||= { cd, name: st.name, ini: iniByCd[cd] ?? false, "2026": [], "2025": [] });
        a[YEAR].push({ m, sales, kyaku: L.kyaku || 0, gross: L.gross || 0, labor: L.labor || 0, fl: L.fl || 0, sga: L.sga || 0, profit: L.profit || 0 });
        n++;
      }
      console.log(`${YEAR}/${mm}: ${n}店`);
      await new Promise((z) => setTimeout(z, 450));
    }
  }
  await b.close();

  const stores = Object.values(acc).filter((a) => a["2026"].length || a["2025"].length);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ collectedAt: new Date().toISOString(), years: YEARS, monthsRange: [MFROM, MTO], stores }, null, 0));
  const n26 = stores.filter((s) => s["2026"].length).length, n25 = stores.filter((s) => s["2025"].length).length;
  console.log(`書き出し: ${OUT} / 2026=${n26}店 2025=${n25}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

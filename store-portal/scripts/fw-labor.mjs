// FW レイバーコントロール（SearchLaborControlDailyV39 / working fn5038）収集。
// 店舗×日の 売上(税抜)・原価額・人件費・労働時間(人時)・客数 を取得し、月別・通期に集計。
// → 人件費率・FL比率・人時売上高・人時生産性・労働分配率（実データ）を lib/laborData.json に書き出す。
// イニシエート（詳細データ対象）店のみ。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-labor.mjs [--year 2026] [--from 1] [--to 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/laborData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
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

const numf = (v) => { if (v == null || v === "") return 0; const n = +String(v).replace(/,/g, ""); return Number.isNaN(n) ? 0 : n; };

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  const stores = [];
  let done = 0;
  for (const st of INI) {
    const cd = st.cd;
    const months = [];
    for (let m = MFROM; m <= MTO; m++) {
      const mm = String(m).padStart(2, "0");
      // total_* 列は「月初からの累計(MTD)」。日次を合算すると二重計上になるため、
      // 各月は累計の最大値（=月末日=月合計）を採用する。
      let mon = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          mon = await p.evaluate(async ({ cd, YEAR, mm }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/working/gateway.php";
            const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
              body: JSON.stringify({ year: YEAR, month: mm, SelectType: "3", tenpoCd: "'" + cd + "'", user_cert: "4", loginTenpoCd: "7000001", franchise: "0", companyCd: null, companyKbn: null, salesType: "0", functionId: 5038, phpCallClassName: "SearchLaborControlDailyV39", category: "working", requestMethod: "POST" }) }).then((r) => r.json());
            const f = (v) => { if (v == null || v === "") return 0; const n = +String(v).replace(/,/g, ""); return Number.isNaN(n) ? 0 : n; };
            const mx = { sales: 0, jinkenhi: 0, genka: 0, kyaku: 0, hours: 0 };
            for (const d of j.data || []) {
              mx.sales = Math.max(mx.sales, f(d.total_sales));
              mx.jinkenhi = Math.max(mx.jinkenhi, f(d.total_jinkenhi));
              mx.genka = Math.max(mx.genka, f(d.total_genka_gaku));
              mx.kyaku = Math.max(mx.kyaku, f(d.total_kyakusu));
              mx.hours = Math.max(mx.hours, f(d.total_total));
            }
            return mx;
          }, { cd, YEAR, mm });
          break;
        } catch (e) { if (attempt < 3) await new Promise((z) => setTimeout(z, 1200 * attempt)); }
      }
      if (!mon) { continue; }
      if (mon.sales > 0 || mon.jinkenhi > 0) months.push({ m, sales: Math.round(mon.sales), jinkenhi: Math.round(mon.jinkenhi), genka: Math.round(mon.genka), kyaku: mon.kyaku, hours: Math.round(mon.hours * 10) / 10 });
      await new Promise((z) => setTimeout(z, 120));
    }
    const sum = (f) => months.reduce((s, x) => s + f(x), 0);
    const sales = sum((x) => x.sales), jinkenhi = sum((x) => x.jinkenhi), genka = sum((x) => x.genka), kyaku = sum((x) => x.kyaku), hours = sum((x) => x.hours);
    const gross = sales - genka;
    stores.push({
      cd, name: st.name, ini: true,
      sales, jinkenhi, genka, kyaku, hours, gross,
      laborRate: sales > 0 ? Math.round((jinkenhi / sales) * 1000) / 10 : 0,
      costRate: sales > 0 ? Math.round((genka / sales) * 1000) / 10 : 0,
      flRate: sales > 0 ? Math.round(((genka + jinkenhi) / sales) * 1000) / 10 : 0,
      jiUriage: hours > 0 ? Math.round(sales / hours) : 0,          // 人時売上高
      jiSeisan: hours > 0 ? Math.round(gross / hours) : 0,          // 人時生産性（粗利/人時）
      roudouBunpai: gross > 0 ? Math.round((jinkenhi / gross) * 1000) / 10 : 0, // 労働分配率
      months,
    });
    done++;
    console.log(`(${done}/${INI.length}) ${st.name}: 売上¥${sales.toLocaleString()} 人件費率${stores[stores.length - 1].laborRate}% FL${stores[stores.length - 1].flRate}% 人時売上¥${stores[stores.length - 1].jiUriage} 人時${hours}`);
    writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, monthsRange: [MFROM, MTO], collectedAt: new Date().toISOString(), stores }, null, 0));
  }
  await b.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, monthsRange: [MFROM, MTO], collectedAt: new Date().toISOString(), stores }, null, 0));
  console.log(`書き出し: ${OUT} / ${stores.length}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

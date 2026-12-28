// FW 店舗別損益計算書（EarningsStatementStore / profitloss fn96）収集。
// 1回のPOSTで全店の損益計算書（売上→FOOD/DRINK→粗利→人件費→FL→販管費→予想利益）が返る。
// 月ごとに1回（全店リストを渡す）× 1〜N月 を合算して、店舗別の通期P&Lを lib/plData.json に書き出す。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-pl.mjs [--year 2026] [--from 1] [--to 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/plData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

// 全店 tenpoCd（lib/fwStores.ts から）
const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => String(s || "").replace(/\s|　/g, "").replace(/[（(].*?[）)]/g, "").toLowerCase();
const cdByNorm = {}; for (const s of FW_STORES) cdByNorm[norm(s.name)] = s.cd;
const CDLIST = FW_STORES.map((s) => "'" + s.cd + "'").join(",");

// 取り込む損益行（item_name → 出力キー）
const LINE = {
  "売上高（税抜き）": "sales", "（客数）": "kyaku",
  "ＦＯＯＤ": "food", "その他ＦＯＯＤ": "foodOther", "ＤＲＩＮＫ": "drink", "その他ＤＲＩＮＫ": "drinkOther",
  "【売上総利益】": "grossProfit",
  "社員人件費": "laborShain", "アルバイト人件費": "laborBaito", "派遣人件費": "laborHaken",
  "【人件費小計】": "laborSub", "【ＦＬ小計】": "flSub",
  "地代家賃": "rent", "宣伝広告費": "ad", "求人費": "recruit", "水道光熱費": "utility",
  "販売促進費": "promo", "【合計　販管費】": "sgaTotal", "【経費合計】": "expTotal",
  "予想利益": "opProfit",
};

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

  // 店舗別に通期合算（amountは加算、ratio/客単価は後で再計算）
  const acc = {}; // cd -> { name, lines:{key:sum}, months:Set }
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
          const out = header.map((h, i) => ({ name: h && h.name ? h.name : "", idx: i, lines: {} }));
          for (const row of j.data || []) {
            const key = LINE[row.item_name];
            if (!key) continue;
            for (let i = 0; i < out.length; i++) {
              const v = row["results_amount" + i];
              const num = v == null || v === "" ? 0 : +String(v).replace(/,/g, "");
              if (!Number.isNaN(num)) out[i].lines[key] = num;
            }
          }
          return out;
        }, { CDLIST, YEAR, mm, LINE });
        break;
      } catch (e) { console.log(`  ${YEAR}/${mm} 試行${attempt}/3 失敗: ${String(e).slice(0, 60)}`); if (attempt < 3) await new Promise((z) => setTimeout(z, 1500 * attempt)); }
    }
    if (!res) { console.log(`${YEAR}/${mm}: ✗ 取得失敗`); continue; }
    let stn = 0;
    for (const st of res) {
      if (!st.name) continue;
      const cd = cdByNorm[norm(st.name)] || "名称:" + st.name;
      const a = (acc[cd] ||= { cd, name: st.name, lines: {}, months: 0 });
      let any = false;
      for (const [k, v] of Object.entries(st.lines)) { a.lines[k] = (a.lines[k] || 0) + v; if (v) any = true; }
      if (any) { a.months++; stn++; }
    }
    console.log(`${YEAR}/${mm}: ${stn}店 取得`);
    await new Promise((z) => setTimeout(z, 500));
  }
  await b.close();

  // 出力：店舗別P&L（amount合算＋派生指標）
  const stores = Object.values(acc).map((a) => {
    const L = a.lines; const sales = L.sales || 0;
    const pct = (x) => (sales > 0 ? Math.round(((x || 0) / sales) * 1000) / 10 : 0);
    return {
      cd: a.cd, name: a.name, months: a.months,
      sales, kyaku: L.kyaku || 0,
      food: (L.food || 0) + (L.foodOther || 0), drink: (L.drink || 0) + (L.drinkOther || 0),
      grossProfit: L.grossProfit || 0,
      laborShain: L.laborShain || 0, laborBaito: L.laborBaito || 0, laborHaken: L.laborHaken || 0,
      laborSub: L.laborSub || 0, flSub: L.flSub || 0,
      rent: L.rent || 0, ad: L.ad || 0, recruit: L.recruit || 0, utility: L.utility || 0, promo: L.promo || 0,
      sgaTotal: L.sgaTotal || 0, expTotal: L.expTotal || 0, opProfit: L.opProfit || 0,
      costRate: sales > 0 ? Math.round(((sales - (L.grossProfit || 0)) / sales) * 1000) / 10 : 0,
      laborRate: pct(L.laborSub), flRate: pct(L.flSub), opRate: pct(L.opProfit),
      kyakutanka: (L.kyaku || 0) > 0 ? Math.round(sales / L.kyaku) : 0,
    };
  }).filter((s) => s.sales > 0).sort((a, b) => b.opProfit - a.opProfit);

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, monthsRange: [MFROM, MTO], collectedAt: new Date().toISOString(), stores }, null, 0));
  const tot = stores.reduce((s, x) => s + x.sales, 0), op = stores.reduce((s, x) => s + x.opProfit, 0);
  console.log(`書き出し: ${OUT} / ${stores.length}店 / 全社売上税抜¥${Math.round(tot).toLocaleString()} 営業利益¥${Math.round(op).toLocaleString()}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

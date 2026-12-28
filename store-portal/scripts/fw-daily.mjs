// FW 日別売上（SearchMonthlyDailySalesEachDay / sales fn214）収集。
// 店舗×日の 売上・客数・前年 を取得し、曜日別平均・異常日（急落/急増）・休業日・前年比を集計。
// 日別の生データは保存せず、要約と異常日リストのみ lib/dailyData.json へ。全店・2026年1〜11月。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-daily.mjs [--year 2026] [--from 1] [--to 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/dailyData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const DOW = ["月", "火", "水", "木", "金", "土", "日"];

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

const median = (xs) => { const a = xs.filter((x) => x > 0).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  const stores = [];
  let done = 0;
  for (const st of FW_STORES) {
    const cd = st.cd;
    let days = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        days = await p.evaluate(async ({ cd, YEAR, MFROM, MTO }) => {
          const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
          const out = [];
          for (let m = MFROM; m <= MTO; m++) {
            try {
              const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
                body: JSON.stringify({ tenpoCd: cd, salesType: "0", compareType: "0", franchise: "0", year: YEAR, month: String(m), functionId: 214, phpCallClassName: "SearchMonthlyDailySalesEachDay", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
              let idx = 0;
              for (const d of j.eachDayData || []) {
                idx++;
                const sales = +d.sales || 0, kyaku = +d.kyaku_su || 0, pre = +d.pre_sales || 0;
                out.push({ m, day: +(d.day || d.hiduke || idx), week: d.week || "", sales, kyaku, pre });
              }
            } catch (e) {}
            await new Promise((z) => setTimeout(z, 50));
          }
          return out;
        }, { cd, YEAR, MFROM, MTO });
        break;
      } catch (e) { if (attempt < 2) await new Promise((z) => setTimeout(z, 1200)); }
    }
    done++;
    if (!days || !days.length) { console.log(`(${done}/${FW_STORES.length}) ${st.name}: データなし`); continue; }

    const open = days.filter((d) => d.sales > 0);
    const med = median(open.map((d) => d.sales));
    // 曜日別平均＋曜日別中央値（異常判定は曜日別中央値比で行い、曜日変動を誤検知しない）
    const dowAgg = {}; const dowVals = {}; for (const w of DOW) { dowAgg[w] = { sum: 0, n: 0 }; dowVals[w] = []; }
    for (const d of open) if (dowAgg[d.week]) { dowAgg[d.week].sum += d.sales; dowAgg[d.week].n++; dowVals[d.week].push(d.sales); }
    const byDow = {}; const dowMed = {}; for (const w of DOW) { byDow[w] = dowAgg[w].n > 0 ? Math.round(dowAgg[w].sum / dowAgg[w].n) : 0; dowMed[w] = median(dowVals[w]); }
    // 異常日：同じ曜日の中央値から±40%外れ
    const low = [], high = [];
    for (const d of open) {
      const base = dowMed[d.week] || med;
      const ratio = base > 0 ? d.sales / base : 1;
      if (ratio <= 0.6) low.push({ m: d.m, day: d.day, week: d.week, sales: d.sales, ratio: Math.round(ratio * 100) });
      else if (ratio >= 1.6) high.push({ m: d.m, day: d.day, week: d.week, sales: d.sales, ratio: Math.round(ratio * 100) });
    }
    low.sort((a, c) => a.ratio - c.ratio); high.sort((a, c) => c.ratio - a.ratio);
    const closedCount = days.filter((d) => d.sales === 0 && d.kyaku === 0).length;
    const totSales = open.reduce((a, d) => a + d.sales, 0), totPre = days.reduce((a, d) => a + d.pre, 0);
    stores.push({
      cd, name: st.name, ini: !!st.ini,
      openDays: open.length, avgDaily: med, closedCount,
      yoy: totPre > 0 ? Math.round((totSales / totPre) * 1000) / 10 : null,
      byDow, low: low.slice(0, 8), high: high.slice(0, 5),
      lowCount: low.length, highCount: high.length,
    });
    console.log(`(${done}/${FW_STORES.length}) ${st.name}: 営業${open.length}日 中央値¥${Math.round(med).toLocaleString()} 急落${low.length}日 急増${high.length}日 休業${closedCount}日`);
    writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, collectedAt: new Date().toISOString(), dow: DOW, stores }, null, 0));
  }
  await b.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, period: `${YEAR}年${MFROM}〜${MTO}月`, collectedAt: new Date().toISOString(), dow: DOW, stores }, null, 0));
  console.log(`書き出し: ${OUT} / ${stores.length}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

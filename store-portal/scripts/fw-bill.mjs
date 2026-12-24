// FW 会計明細（BillList / sales fn1071）収集。レシート単位の 客単価・組数・組人数を
// ブラウザ内で集計し、個人情報（担当者名・伝票明細）を除いたヒストグラムだけを lib/billData.json に書き出す。
// イニシエート店・指定月（既定 2026年11月）。週単位でチャンク取得して応答サイズを抑える。
//
// 使い方:
//   FWID=.. FWPW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-bill.mjs [--year 2026] [--month 11]
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/billData.json");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const YEAR = +arg("year", "2026"), MONTH = +arg("month", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }
const USER_ID = (FWID.split("@")[0]) || FWID;

const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const INI = FW_STORES.filter((s) => s.ini);

const pad = (n) => String(n).padStart(2, "0");
const lastDay = new Date(YEAR, MONTH, 0).getDate();
// 週チャンク（1-7, 8-14, 15-21, 22-28, 29-末）
const CHUNKS = [];
for (let d = 1; d <= lastDay; d += 7) CHUNKS.push([d, Math.min(d + 6, lastDay)]);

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
    // チャンクごとに集計を加算
    const agg = { receipts: 0, covers: 0, items: 0, sales: 0,
      tanka: [0, 0, 0, 0, 0, 0], party: [0, 0, 0, 0, 0, 0], partyCovers: [0, 0, 0, 0, 0, 0],
      bands: {} };
    for (const [d1, d2] of CHUNKS) {
      const from = `${YEAR}/${pad(MONTH)}/${pad(d1)}`, to = `${YEAR}/${pad(MONTH)}/${pad(d2)}`;
      let part = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          part = await p.evaluate(async ({ cd, from, to, USER_ID }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
            const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
              body: JSON.stringify({ tenpo_cd: "'" + cd + "'", adjustment_type: ["1","2","3","4","5","6","7","8","9"], filter_receipts_by_adjustment_type: false, should_get_grikake_comment: false, bill_kbn: [1,2,3,4,5,6,7,8,9,10,11,12], from_date: from, to_date: to, from_time: "00:00", to_time: "23:59", is_show_basic_item: true, is_show_bill_free_data: false, is_show_bill_adjustment: false, is_show_bill_adjustment_detail: false, menu_name: "", menu_CD: "", user_id: USER_ID, functionId: 1071, phpCallClassName: "BillListSearch", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
            // ブラウザ内で集計（レシート個票は返さない＝個人情報を外に出さない）
            const r = { receipts: 0, covers: 0, items: 0, sales: 0,
              tanka: [0,0,0,0,0,0], party: [0,0,0,0,0,0], partyCovers: [0,0,0,0,0,0], bands: {} };
            const tbkt = (v) => v < 1000 ? 0 : v < 2000 ? 1 : v < 3000 ? 2 : v < 5000 ? 3 : v < 8000 ? 4 : 5;
            const pbkt = (n) => n <= 1 ? 0 : n === 2 ? 1 : n === 3 ? 2 : n === 4 ? 3 : n <= 6 ? 4 : 5;
            for (const row of j.data || []) {
              const kingaku = +String(row.total_kingaku || "0").replace(/,/g, "");
              const ku = +row.kyaku_su || 0;
              const ms = +row.menu_su || 0;
              if (kingaku <= 0) continue;
              r.receipts++; r.sales += kingaku; r.covers += ku; r.items += ms;
              if (ku > 0) { const per = kingaku / ku; r.tanka[tbkt(per)]++; const pb = pbkt(ku); r.party[pb]++; r.partyCovers[pb] += ku; }
              const bn = row.name || "その他";
              (r.bands[bn] ||= { receipts: 0, covers: 0, sales: 0 });
              r.bands[bn].receipts++; r.bands[bn].covers += ku; r.bands[bn].sales += kingaku;
            }
            return r;
          }, { cd, from, to, USER_ID });
          break;
        } catch (e) { if (attempt < 3) await new Promise((z) => setTimeout(z, 1500 * attempt)); }
      }
      if (!part) continue;
      agg.receipts += part.receipts; agg.covers += part.covers; agg.items += part.items; agg.sales += part.sales;
      for (let i = 0; i < 6; i++) { agg.tanka[i] += part.tanka[i]; agg.party[i] += part.party[i]; agg.partyCovers[i] += part.partyCovers[i]; }
      for (const [bn, v] of Object.entries(part.bands)) { (agg.bands[bn] ||= { receipts: 0, covers: 0, sales: 0 }); agg.bands[bn].receipts += v.receipts; agg.bands[bn].covers += v.covers; agg.bands[bn].sales += v.sales; }
      await new Promise((z) => setTimeout(z, 150));
    }
    const bands = Object.entries(agg.bands).map(([name, v]) => ({ name, ...v })).sort((a, c) => c.sales - a.sales);
    stores.push({
      cd, name: st.name, ini: true,
      receipts: agg.receipts, covers: agg.covers, items: agg.items, sales: Math.round(agg.sales),
      avgGroupSpend: agg.receipts > 0 ? Math.round(agg.sales / agg.receipts) : 0,  // 組単価（税込）
      avgPerCover: agg.covers > 0 ? Math.round(agg.sales / agg.covers) : 0,         // 客単価（税込）
      avgParty: agg.receipts > 0 ? Math.round((agg.covers / agg.receipts) * 10) / 10 : 0,
      itemsPerCover: agg.covers > 0 ? Math.round((agg.items / agg.covers) * 10) / 10 : 0,
      tanka: agg.tanka, party: agg.party, partyCovers: agg.partyCovers, bands,
    });
    done++;
    const s = stores[stores.length - 1];
    console.log(`(${done}/${INI.length}) ${st.name}: 伝票${s.receipts}組 客${s.covers} 組単価¥${s.avgGroupSpend} 客単価¥${s.avgPerCover}`);
    writeFileSync(OUT, JSON.stringify({ year: YEAR, month: MONTH, period: `${YEAR}年${MONTH}月`, collectedAt: new Date().toISOString(), tankaLabels: ["〜999", "1,000-", "2,000-", "3,000-", "5,000-", "8,000円〜"], partyLabels: ["1名", "2名", "3名", "4名", "5-6名", "7名〜"], stores }, null, 0));
  }
  await b.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ year: YEAR, month: MONTH, period: `${YEAR}年${MONTH}月`, collectedAt: new Date().toISOString(), tankaLabels: ["〜999", "1,000-", "2,000-", "3,000-", "5,000-", "8,000円〜"], partyLabels: ["1名", "2名", "3名", "4名", "5-6名", "7名〜"], stores }, null, 0));
  console.log(`書き出し: ${OUT} / ${stores.length}店`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

// Infomart 実仕入「月別」収集。既存 lib/infomartData.json に 各店の months:[{m,purchase}] を追加マージする。
// 通算の byCat / purchase / grandTotal は変更しない（月次推移グラフ用の店舗×月×仕入額のみ追加）。
// 分類別金額表（グループ店舗別）を 2026/01〜2026/11 の各月で1回ずつ作成依頼→PDF→グループ店舗合計をパース。
// 認証情報は環境変数 INFOMART_ID / INFOMART_PW から読む。絶対に出力しない。
//   PW_MODULE=/opt/node-tools/node_modules/playwright node store-portal/scripts/fw-infomart-monthly.mjs
import { createRequire } from "module";
import { readFileSync, writeFileSync, mkdtempSync } from "fs";
import { execFileSync } from "child_process";
import { tmpdir } from "os";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dir = dirname(fileURLToPath(import.meta.url));
const LIB = join(__dir, "..", "lib");

const ID = process.env.INFOMART_ID, PW = process.env.INFOMART_PW;
if (!ID || !PW) { console.error("INFOMART_ID / INFOMART_PW を環境変数で指定してください"); process.exit(1); }
const BASE = "https://www2.infomart.co.jp";
const END = { 1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30 };
const MONTHS = (process.env.MONTHS ? process.env.MONTHS.split(",").map(Number) : Object.keys(END).map(Number));
const pad = (n) => String(n).padStart(2, "0");

async function login(p) {
  await p.goto("https://www.infomart.co.jp/scripts/logon.asp?CS=1", { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForTimeout(1500);
  await p.locator('input[name="UID"]').first().fill(ID);
  await p.locator('input[name="PWD"]').first().fill(PW);
  await p.locator('input[name="Logon"]').first().click({ force: true });
  await p.waitForTimeout(6000);
  return (await p.locator('input[name="PWD"]').count()) === 0;
}
async function openBatList(p) {
  await p.goto(`${BASE}/employment/tools_menu.page`, { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForTimeout(1200);
  await p.locator('a:has-text("データ作成依頼一覧")').first().click();
  await p.waitForTimeout(2500);
}
async function catRows(p) {
  const rows = await p.evaluate(() => { const o = []; document.querySelectorAll("table").forEach(t => { for (const r of t.rows) { const c = Array.from(r.cells).map(x => (x.innerText || "").replace(/\s+/g, " ").trim()); if (c.join("").length > 5) o.push(c); } }); return o; });
  return rows.map(c => ({ id: (c[0] || "").match(/^\d{6,}$/) ? c[0] : null, state: c[2] || "", isCat: c.includes("分類別金額表") })).filter(r => r.id && r.isCat);
}
async function submitReport(p, f, t) {
  await p.goto(`${BASE}/employment/tools_menu.page`, { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForTimeout(1500);
  await p.locator('a:has-text("分類別金額表")').first().click();
  await p.waitForTimeout(3500);
  await p.evaluate(({ f, t }) => {
    const fd = document.querySelector('input[name="f_date"]'), td = document.querySelector('input[name="t_date"]');
    if (fd) fd.value = f; if (td) td.value = t;
    document.querySelectorAll('input[name="rdoVariety"]').forEach(r => { r.checked = (r.value === "2"); });
    const two = document.querySelector('input[name="rdoVariety"][value="2"]'); if (two) two.dispatchEvent(new Event("click", { bubbles: true }));
  }, { f, t });
  await p.waitForTimeout(1000);
  await p.locator('a:has-text("データ作成依頼"), input[value*="データ作成依頼"]').first().click();
  await p.waitForTimeout(4000);
}
async function fetchPdf(ctx, p, id) {
  try { await p.evaluate((pid) => { if (typeof fReceives === "function") fReceives(pid, "trade_money_category.rpx", ""); }, id); await p.waitForTimeout(4000); } catch {}
  const u = `${BASE}/employment/task/task_preview.page?id=${id}&pdfNm=trade_money_category.rpx&url=/employment/task/task_preview.page&exe_mode=ON&dmode=`;
  for (let i = 0; i < 6; i++) {
    const r = await ctx.request.get(u, { timeout: 90000, headers: { referer: `${BASE}/employment/task/bat_detail.page` } });
    const buf = await r.body();
    if (buf.slice(0, 5).toString("latin1").startsWith("%PDF")) return buf;
    await p.waitForTimeout(9000);
  }
  return null;
}
function parsePdfText(txt) {
  const lines = txt.split(/\r?\n/);
  const yen = (s) => Number(String(s).replace(/[\\¥,\s]/g, "")) || 0;
  const stores = {}; let cur = null, grand = 0;
  for (const ln of lines) {
    const mh = ln.match(/^\s*(\d{3,4}):\s*(.+?)\s*$/);
    if (mh) { const code = mh[1]; if (!stores[code]) stores[code] = { code, total: 0 }; cur = stores[code]; continue; }
    const mg = ln.match(/^\s*総合計\s+\\?([\d,]+)/); if (mg) { grand = yen(mg[1]); continue; }
    const ms = ln.match(/^\s*グループ店舗合計\s+\\?([\d,]+)/); if (ms && cur) { cur.total = yen(ms[1]); continue; }
  }
  return { grand, stores: Object.values(stores) };
}

async function collectMonth(ctx, p, m) {
  const f = `2026/${pad(m)}/01`, t = `2026/${pad(m)}/${pad(END[m])}`;
  await openBatList(p);
  const before = await catRows(p);
  const maxBefore = before.reduce((a, r) => Math.max(a, Number(r.id)), 0);
  await submitReport(p, f, t);
  for (let i = 0; i < 30; i++) {
    await openBatList(p);
    const rows = await catRows(p);
    const fresh = rows.filter(r => Number(r.id) > maxBefore && /完了/.test(r.state)).sort((a, b) => Number(b.id) - Number(a.id));
    if (fresh.length) {
      const pdf = await fetchPdf(ctx, p, fresh[0].id);
      if (pdf) {
        const tmp = mkdtempSync(join(tmpdir(), "im-m-"));
        const pf = join(tmp, "c.pdf"), tf = join(tmp, "c.txt");
        writeFileSync(pf, pdf); execFileSync("pdftotext", ["-layout", pf, tf]);
        const parsed = parsePdfText(readFileSync(tf, "utf8"));
        console.log(`  月${m}: PDF ${pdf.length}B 店数${parsed.stores.length} 総合計¥${parsed.grand.toLocaleString()}`);
        return parsed;
      }
    }
    await p.waitForTimeout(15000);
  }
  console.warn(`  月${m}: 取得失敗`);
  return null;
}

(async () => {
  const data = JSON.parse(readFileSync(join(LIB, "infomartData.json"), "utf8"));
  const byCode = {}; for (const s of data.stores) byCode[s.code] = s;
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  if (!await login(p)) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  const monthly = {}; // code -> {m: total}
  for (const m of MONTHS) {
    const parsed = await collectMonth(ctx, p, m);
    if (!parsed) continue;
    for (const s of parsed.stores) { (monthly[s.code] ||= {})[m] = s.total; }
  }
  await b.close();

  // マージ：各店に months:[{m,purchase}]
  let withM = 0;
  for (const s of data.stores) {
    const mm = monthly[s.code]; if (!mm) continue;
    s.months = MONTHS.filter(m => mm[m] != null).map(m => ({ m, purchase: mm[m] }));
    if (s.months.length) withM++;
  }
  data.monthlyMonths = MONTHS;
  data.monthlyNote = "月別は分類別金額表（グループ店舗別）を月ごとに作成依頼し、各店のグループ店舗合計（税抜）をパース。通算値（purchase/byCat/grandTotal）とは独立に取得。";
  data.monthlyCollectedAt = new Date().toISOString().slice(0, 10);
  writeFileSync(join(LIB, "infomartData.json"), JSON.stringify(data, null, 2));

  // 検証：Σ月 vs 通算
  for (const s of data.stores.slice(0, 8)) {
    if (!s.months) continue;
    const sm = s.months.reduce((a, x) => a + x.purchase, 0);
    const diff = s.purchase ? ((sm - s.purchase) / s.purchase * 100).toFixed(1) : "—";
    console.log(`  ${s.name}: Σ月¥${sm.toLocaleString()} / 通算¥${s.purchase.toLocaleString()} (差${diff}%)`);
  }
  console.log(`月別マージ完了: ${withM}店 / 月 ${MONTHS.join(",")}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

// Infomart（BtoBプラットフォーム 受発注）実仕入データ収集。lib/infomartData.json を生成。
// ※Infomartは画面ログイン型（Cookieセッション／Wicket・ASPのHTML）。固定トークンAPIは無い。
// 認証情報は環境変数 INFOMART_ID / INFOMART_PW から読む（FWの FWID/FWPW と同じ方式）。絶対に出力しない。
//
// ログインフロー（2026-12 実画面で確認）:
//   ログインページ : https://www.infomart.co.jp/scripts/logon.asp?CS=1
//   ID=input[name="UID"] / PW=input[name="PWD"] / ログイン=input[name="Logon"]（画像ボタン）→ logon_check.asp
//   ログイン後は www2.infomart.co.jp/mypage/mypage_fb.page に着地（Cookieセッション共有）。
//
// 収集方式（確定）: 運用・分析 → 「分類別金額表（グループ店舗別）」の非同期バッチ帳票。
//   1) tools_menu.page → 分類別金額表(trade_money_category.page)。f_date/t_date に期間、rdoVariety=2(グループ店舗別・全店) を設定し「データ作成依頼」。
//   2) データ作成依頼一覧(bat_detail.page) で当該依頼が「完了」になるまでポーリング。
//   3) PDFを GET（/employment/task/task_preview.page?id=ID&pdfNm=trade_money_category.rpx&exe_mode=ON&dmode=）で取得。
//      ※ 受信ポップアップ(fReceives)で帳票生成をウォームアップしてから GET すると安定。
//   4) pdftotext -layout でテキスト化 → 店舗ヘッダ "code:店名" と "大分類 合計 \金額" / "グループ店舗合計 \金額" をパース。
//   5) Infomart店舗コード → FW店舗cd に対応づけ、店舗×商品分類×金額の集計のみを lib/infomartData.json へ保存。
//      （取引先個別名・伝票内の個人データは一切保持しない。店舗×商品分類×金額の集計のみ）
//
// 使い方（資格情報を環境変数に入れて新セッションで）:
//   PW_MODULE=/opt/node-tools/node_modules/playwright INFOMART_ID=.. INFOMART_PW=.. node store-portal/scripts/fw-infomart.mjs
//   期間を変える場合: 環境変数 FDATE / TDATE（既定: 2026/01/01 〜 2026/11/30）。
import { createRequire } from "module";
import { readFileSync, writeFileSync, mkdtempSync } from "fs";
import { execFileSync } from "child_process";
import { tmpdir } from "os";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dir = dirname(fileURLToPath(import.meta.url));
const LIB = join(__dir, "..", "lib");

const ID = process.env.INFOMART_ID, PW = process.env.INFOMART_PW;
if (!ID || !PW) { console.error("INFOMART_ID / INFOMART_PW を環境変数で指定してください"); process.exit(1); }
const FDATE = process.env.FDATE || "2026/01/01";
const TDATE = process.env.TDATE || "2026/11/30";
const BASE = "https://www2.infomart.co.jp";

// Infomart店舗コード(3桁・旧コード)→FW cd（groupcode一覧＋店名突合で確定）。4桁(1xxx/2xxx)は "000"+code。
const SMALL_TO_CD = { "956":"0001006","973":"0001097","936":"0002004","924":"0001137","923":"0001111","960":"0001131","974":"0001162","922":"0001154","926":"0001069","925":"0001115" };
const toCd = (code) => SMALL_TO_CD[code] || (code.length === 4 ? "000" + code : null);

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
async function fetchPdf(ctx, p, id) {
  // ポップアップで帳票生成をウォームアップ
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
  const stores = {}; let cur = null, period = "", grand = 0;
  for (const ln of lines) {
    const mp = ln.match(/期間：(.+?)\s*$/); if (mp && !period) period = mp[1].replace(/\s+/g, "");
    const mh = ln.match(/^\s*(\d{3,4}):\s*(.+?)\s*$/);
    if (mh) { const code = mh[1]; const name = mh[2].replace(/\s+/g, " ").replace(/（ＨＡＳＳＩＮ）|\(ＨＡＳＳＩＮ\)/g, "").trim(); if (!stores[code]) stores[code] = { code, name, total: 0, byCat: {} }; cur = stores[code]; continue; }
    const mg = ln.match(/^\s*総合計\s+\\?([\d,]+)/); if (mg) { grand = yen(mg[1]); continue; }
    const ms = ln.match(/^\s*グループ店舗合計\s+\\?([\d,]+)/); if (ms && cur) { cur.total = yen(ms[1]); continue; }
    const mc = ln.match(/^\s*(\S[^\\]*?)\s+合計\s+\\?([\d,]+)\s*$/);
    if (mc && cur) { const cat = mc[1].replace(/\s+/g, ""); if (cat === "グループ店舗" || cat === "総") continue; cur.byCat[cat] = (cur.byCat[cat] || 0) + yen(mc[2]); }
  }
  return { period, grand, stores: Object.values(stores) };
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  if (!await login(p)) { console.error("LOGIN FAILED（ID/PWまたは追加認証を確認）"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");

  // 投入前の最大依頼ID（新規完了を識別するため）
  await openBatList(p);
  const before = await catRows(p);
  const maxBefore = before.reduce((m, r) => Math.max(m, Number(r.id)), 0);

  // 分類別金額表（グループ店舗別・全期間）を投入
  await p.goto(`${BASE}/employment/tools_menu.page`, { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForTimeout(1500);
  await p.locator('a:has-text("分類別金額表")').first().click();
  await p.waitForTimeout(3500);
  await p.evaluate(({ f, t }) => {
    const fd = document.querySelector('input[name="f_date"]'), td = document.querySelector('input[name="t_date"]');
    if (fd) fd.value = f; if (td) td.value = t;
    document.querySelectorAll('input[name="rdoVariety"]').forEach(r => { r.checked = (r.value === "2"); });
    const two = document.querySelector('input[name="rdoVariety"][value="2"]'); if (two) two.dispatchEvent(new Event("click", { bubbles: true }));
  }, { f: FDATE, t: TDATE });
  await p.waitForTimeout(1000);
  await p.locator('a:has-text("データ作成依頼"), input[value*="データ作成依頼"]').first().click();
  await p.waitForTimeout(4000);
  console.log(`依頼投入: ${FDATE}〜${TDATE}（グループ店舗別）`);

  // 完了ポーリング → PDF取得
  let pdf = null;
  for (let i = 0; i < 24; i++) {
    await openBatList(p);
    const rows = await catRows(p);
    const fresh = rows.filter(r => Number(r.id) > maxBefore && /完了/.test(r.state)).sort((a, bb) => Number(bb.id) - Number(a.id));
    console.log(`poll#${i}`, rows.slice(0, 3).map(r => `${r.id}:${r.state}`).join(" "));
    if (fresh.length) { pdf = await fetchPdf(ctx, p, fresh[0].id); if (pdf) { console.log("PDF取得:", fresh[0].id, pdf.length, "bytes"); break; } }
    await p.waitForTimeout(15000);
  }
  await b.close();
  if (!pdf) { console.error("帳票PDFを取得できませんでした（生成遅延・画面変更の可能性）"); process.exit(1); }

  // pdftotext -layout でテキスト化 → パース
  const tmp = mkdtempSync(join(tmpdir(), "infomart-"));
  const pdfPath = join(tmp, "cat.pdf"), txtPath = join(tmp, "cat.txt");
  writeFileSync(pdfPath, pdf);
  execFileSync("pdftotext", ["-layout", pdfPath, txtPath]);
  const parsed = parsePdfText(readFileSync(txtPath, "utf8"));
  const sum = parsed.stores.reduce((a, s) => a + s.total, 0);
  if (parsed.grand !== sum) console.warn(`警告: 総合計(${parsed.grand}) ≠ Σ店舗合計(${sum})。パース要確認。`);

  // FW cd対応 → infomartData.json
  const fwSrc = readFileSync(join(LIB, "fwStores.ts"), "utf8");
  const FW = JSON.parse(fwSrc.match(/FW_STORES:\s*FwStore\[\]\s*=\s*(\[[\s\S]*?\]);/)[1]);
  const FW_BY_CD = Object.fromEntries(FW.map(s => [s.cd, s]));
  const stores = [], unmatched = [];
  for (const s of parsed.stores) {
    const cd = toCd(s.code), fw = cd ? FW_BY_CD[cd] : null;
    if (!fw) { unmatched.push(`${s.code}:${s.name}`); continue; }
    stores.push({ cd, code: s.code, name: fw.name, ini: !!fw.ini, purchase: s.total, byCat: s.byCat });
  }
  stores.sort((a, c) => c.purchase - a.purchase);
  const out = {
    period: `${FDATE.replace(/\//g, "/")}〜${TDATE.replace(/\//g, "/")}`,
    periodLabel: "2026年1〜11月（税抜・仕入金額）",
    source: "Infomart 受発注「分類別金額表（グループ店舗別）」＝実仕入額（税抜）。店舗×商品分類×金額の集計のみ（取引先個別名・個人情報は保持しない）。",
    collectedAt: new Date().toISOString().slice(0, 10),
    storeCount: stores.length, grandTotal: parsed.grand,
    note: "仕入≠売上原価（期末棚卸増減・Infomart未経由の現金仕入は含まれない）。差は原価管理の指標で、厳密な会計上のロス額ではない。",
    stores,
  };
  writeFileSync(join(LIB, "infomartData.json"), JSON.stringify(out, null, 2));
  console.log(`lib/infomartData.json 生成: ${stores.length}店（ini ${stores.filter(s => s.ini).length}店）総額 ¥${parsed.grand.toLocaleString()}　未対応: ${unmatched.join(", ") || "なし"}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

// FW クーポン/ハッピーアワー 月別収集（イニシエート店のみ・Phase3）。
// fn28 ABCメニュー明細を月ごとに叩き、メニュー名から クーポン / ハッピーアワー 行を抽出して
// 月別の 件数・実売上 を集計。lib/promoFw.ts に書き出す（アプリが読む）。
//
// 使い方:
//   FWID=xxxx FWPW=xxxx node store-portal/scripts/fw-coupon-collect.mjs \
//     --cds 0001006,0001111,... --year 2026 --from 1 --to 10
//
// 認証情報は必ず環境変数で渡す（コードに書かない）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/promoFw.ts");

function arg(name, def) { const i = process.argv.indexOf("--" + name); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def; }
const CDS = arg("cds", "").split(",").map((s) => s.trim()).filter(Boolean);
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "10");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }
if (!CDS.length) { console.error("--cds 0001006,... を指定してください"); process.exit(1); }

// クーポン/ハッピー 判定（安全ガードで誤検出を除外）
const EXCL = /(LINE ?Pay|LINEﾍﾟｲ|ラインペイ|タワー|ﾀﾜｰ|パワー|ﾊﾟﾜｰ|シャワー|ﾌﾗﾜｰ|フラワー)/i;
const COUPON = /(クーポン|ｸｰﾎﾟﾝ|coupon|LINE|ﾗｲﾝ|ライン)/i;
const HAPPY = /(ハッピー|ﾊｯﾋﾟｰ|happy|HH|アワー|ｱﾜｰ)/i;

async function login(p) {
  for (let a = 0; a < 4; a++) {
    await p.goto("https://www2.pros-asp.net/corp/hassin/index", { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(3500);
    try {
      await p.locator('input.validation-field[type="text"]').first().focus(); await p.keyboard.type(FWID, { delay: 110 });
      await p.locator('input.validation-field[type="password"]').first().focus(); await p.keyboard.type(FWPW, { delay: 110 });
      await p.keyboard.press("Tab"); await p.waitForTimeout(500);
      await p.locator('button:has-text("ログイン")').first().click({ force: true, timeout: 6000 }); await p.waitForTimeout(6000);
      if (/app\/top/.test(p.url())) return true;
    } catch (e) {}
  }
  return false;
}

const HEAD =
  "// 自動生成: FW クーポン/ハッピーアワー 月別収集（scripts/fw-coupon-collect.mjs）。手動編集しない。\n" +
  "// 生成元: FW ABC分析 fn28・メニュー名マッチ・税込実売上。cd=tenpoCd。イニシエート店のみ。\n" +
  "// cq=クーポン件数, cu=クーポン実売上, hq=ハッピーアワー件数, hu=ハッピーアワー実売上。\n" +
  "export type PromoMonth = { cq: number; cu: number; hq: number; hu: number };\n" +
  "export type PromoStore = { months: Record<string, PromoMonth>; collectedAt: string };\n" +
  "export const FW_PROMO: Record<string, PromoStore> = ";

function save(obj) {
  let prev = {};
  try { const t = readFileSync(OUT, "utf8"); const mk = "FW_PROMO: Record<string, PromoStore> = "; prev = JSON.parse(t.slice(t.indexOf(mk) + mk.length, t.lastIndexOf(";"))); } catch {}
  const merged = { ...prev };
  // 店単位・月単位でマージ（既存月を保持しつつ、収集した月だけ上書き）
  for (const cd in obj) merged[cd] = { months: { ...(prev[cd]?.months || {}), ...obj[cd].months }, collectedAt: obj[cd].collectedAt };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, HEAD + JSON.stringify(merged, null, 1) + ";\n");
  return Object.keys(merged).length;
}

// クーポン/ハッピー 個別行の明細（名称ごとの件数・実売上）を lib/promoLines.ts に書き出す。
const OUT_LINES = resolve(__dirname, "../lib/promoLines.ts");
const HEAD_LINES =
  "// 自動生成: FW クーポン/ハッピーアワー 個別行明細（scripts/fw-coupon-collect.mjs）。手動編集しない。\n" +
  "// 各クーポン/HAメニューの名称・件数・実売上(税込)。cd=tenpoCd・月(YYYY-MM)。\n" +
  "export type PromoLine = { nm: string; q: number; u: number };\n" +
  "export type PromoLinesMonth = { coupon: PromoLine[]; happy: PromoLine[] };\n" +
  "export type PromoLinesStore = { months: Record<string, PromoLinesMonth>; collectedAt: string };\n" +
  "export const FW_PROMO_LINES: Record<string, PromoLinesStore> = ";
function saveLines(obj) {
  let prev = {};
  try { const t = readFileSync(OUT_LINES, "utf8"); const mk = "FW_PROMO_LINES: Record<string, PromoLinesStore> = "; prev = JSON.parse(t.slice(t.indexOf(mk) + mk.length, t.lastIndexOf(";"))); } catch {}
  const merged = { ...prev };
  for (const cd in obj) merged[cd] = { months: { ...(prev[cd]?.months || {}), ...obj[cd].months }, collectedAt: obj[cd].collectedAt };
  mkdirSync(dirname(OUT_LINES), { recursive: true });
  writeFileSync(OUT_LINES, HEAD_LINES + JSON.stringify(merged, null, 1) + ";\n");
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("=== LOGIN OK ===", YEAR, MFROM, "-", MTO, "月 ／", CDS.length, "店");

  const out = {};
  const outLines = {};
  const failed = [];
  for (const cd of CDS) {
    const months = {};
    const monthsLines = {};
    let ok = true;
    for (let m = MFROM; m <= MTO; m++) {
      const mm = String(m).padStart(2, "0");
      const last = new Date(+YEAR, m, 0).getDate();
      const FROM = `${YEAR}/${mm}/01`, TO = `${YEAR}/${mm}/${String(last).padStart(2, "0")}`;
      const key = `${YEAR}-${mm}`;
      let r = null;
      for (let a = 1; a <= 3; a++) {
        try {
          r = await p.evaluate(async ({ cd, FROM, TO }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
            const abc = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((x) => x.json());
            return ((abc.detailData || [])[0] || []).map((it) => ({ nm: it.menu_name || "", q: +it.hanbai_su || 0, u: +it.uriage_gaku || 0 }));
          }, { cd, FROM, TO });
          break;
        } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1200 * a)); }
      }
      if (!r) { ok = false; console.log(`  ${cd} ${key} ✗`); continue; }
      let cq = 0, cu = 0, hq = 0, hu = 0;
      const cMap = {}, hMap = {}; // 名称→{q,u} 個別行（同名はまとめる）
      for (const x of r) {
        if (EXCL.test(x.nm)) continue;
        if (COUPON.test(x.nm)) { cq += x.q; cu += x.u; const e = cMap[x.nm] || (cMap[x.nm] = { nm: x.nm, q: 0, u: 0 }); e.q += x.q; e.u += x.u; }
        else if (HAPPY.test(x.nm)) { hq += x.q; hu += x.u; const e = hMap[x.nm] || (hMap[x.nm] = { nm: x.nm, q: 0, u: 0 }); e.q += x.q; e.u += x.u; } // クーポン優先、重複計上しない
      }
      months[key] = { cq, cu: Math.round(cu), hq, hu: Math.round(hu) };
      const srt = (o) => Object.values(o).map((e) => ({ nm: e.nm, q: e.q, u: Math.round(e.u) })).filter((e) => e.q > 0).sort((a, b) => b.q - a.q);
      monthsLines[key] = { coupon: srt(cMap), happy: srt(hMap) };
      await new Promise((z) => setTimeout(z, 120));
    }
    out[cd] = { months, collectedAt: new Date().toISOString() };
    outLines[cd] = { months: monthsLines, collectedAt: new Date().toISOString() };
    if (!ok) failed.push(cd);
    const tot = Object.values(months).reduce((a, x) => ({ cq: a.cq + x.cq, cu: a.cu + x.cu, hq: a.hq + x.hq, hu: a.hu + x.hu }), { cq: 0, cu: 0, hq: 0, hu: 0 });
    console.log(`${cd}: クーポン ${tot.cq}件 ¥${tot.cu.toLocaleString()} ／ ハッピー ${tot.hq}件 ¥${tot.hu.toLocaleString()}`);
    save(out); saveLines(outLines); // 店単位チェックポイント
  }
  await b.close();
  const n = save(out); saveLines(outLines);
  console.log("書き出し:", OUT, "/", OUT_LINES, "全", n, "店" + (failed.length ? ` ／ 一部月失敗: ${failed.join(",")}` : ""));
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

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
// 販促候補検出から外す基本項目（お通し/席料/チャージ等＝日常の基本料で販促ではない）
const DETECT_EXCL = /(お通し?|おとおし|ｵﾄｵｼ|付出|付き?だし|付き出し|突き?出し|突出し|つきだし|ﾂｷﾀﾞｼ|ツキダシ|チャージ|ﾁｬｰｼﾞ|charge|table\s*charge|席料|お席|外\s*table|ｻｰﾋﾞｽ料|サービス料|消費税|会員)/i;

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

// 販促候補（年間通して出ていない限定・フェア・キャンペーン等メニュー）を lib/promoDetect.ts に書き出す。
const OUT_DETECT = resolve(__dirname, "../lib/promoDetect.ts");
const HEAD_DETECT =
  "// 自動生成: FW ABCメニュー明細から「年間通して出ていない」メニュー＝販促候補（限定/フェア/キャンペーン/季節）を検出。\n" +
  "// scripts/fw-coupon-collect.mjs。opMonths=稼働月数, thr=出現月数しきい値(≤thrを候補), items=候補(売上降順・上位40)。\n" +
  "// am=出現月数, months=出現月, q=件数, u=実売上(税込)。お通し/席料/クーポン/ハッピーは除外（別管理）。\n" +
  "export type DetectItem = { nm: string; am: number; months: number[]; q: number; u: number };\n" +
  "export type DetectStore = { opMonths: number; thr: number; items: DetectItem[]; collectedAt: string };\n" +
  "export const FW_PROMO_DETECT: Record<string, DetectStore> = ";
function saveDetect(obj) {
  let prev = {};
  try { const t = readFileSync(OUT_DETECT, "utf8"); const mk = "FW_PROMO_DETECT: Record<string, DetectStore> = "; prev = JSON.parse(t.slice(t.indexOf(mk) + mk.length, t.lastIndexOf(";"))); } catch {}
  const merged = { ...prev, ...obj }; // 店単位で丸ごと置換（期間通算の分析のため）
  mkdirSync(dirname(OUT_DETECT), { recursive: true });
  writeFileSync(OUT_DETECT, HEAD_DETECT + JSON.stringify(merged, null, 1) + ";\n");
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("=== LOGIN OK ===", YEAR, MFROM, "-", MTO, "月 ／", CDS.length, "店");

  const out = {};
  const outLines = {};
  const outDetect = {};
  const failed = [];
  for (const cd of CDS) {
    const months = {};
    const monthsLines = {};
    const menuAll = {}; // 販促検出用: 名称→{months:Set, q, u}（全メニューの月別出現）
    let opMonths = 0;   // 稼働月数（メニュー売上がある月）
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
      // 販促検出用: 全メニューの月別出現を蓄積
      let monthTot = 0;
      for (const x of r) {
        if (x.q <= 0) continue; monthTot += x.q;
        const e = menuAll[x.nm] || (menuAll[x.nm] = { months: new Set(), q: 0, u: 0 });
        e.months.add(m); e.q += x.q; e.u += x.u;
      }
      if (monthTot > 0) opMonths++;
      await new Promise((z) => setTimeout(z, 120));
    }
    out[cd] = { months, collectedAt: new Date().toISOString() };
    outLines[cd] = { months: monthsLines, collectedAt: new Date().toISOString() };
    // 販促候補 = 年間通して出ていない（出現月数 ≤ 稼働月の1/3）・件数≥20・基本項目/クーポン/ハッピー除外
    const thr = Math.max(1, Math.floor(opMonths / 3));
    const detectItems = Object.entries(menuAll)
      .map(([nm, v]) => ({ nm, am: v.months.size, months: [...v.months].sort((a, b) => a - b), q: v.q, u: Math.round(v.u) }))
      .filter((x) => x.am <= thr && x.q >= 20 && !DETECT_EXCL.test(x.nm) && !COUPON.test(x.nm) && !HAPPY.test(x.nm) && !EXCL.test(x.nm))
      .sort((a, b) => b.u - a.u).slice(0, 40);
    outDetect[cd] = { opMonths, thr, items: detectItems, collectedAt: new Date().toISOString() };
    if (!ok) failed.push(cd);
    const tot = Object.values(months).reduce((a, x) => ({ cq: a.cq + x.cq, cu: a.cu + x.cu, hq: a.hq + x.hq, hu: a.hu + x.hu }), { cq: 0, cu: 0, hq: 0, hu: 0 });
    const dSum = (outDetect[cd]?.items || []).reduce((a, x) => a + x.u, 0);
    console.log(`${cd}: クーポン ${tot.cq}件 ¥${tot.cu.toLocaleString()} ／ ハッピー ${tot.hq}件 ¥${tot.hu.toLocaleString()} ／ 販促候補 ${outDetect[cd]?.items.length || 0}種 ¥${Math.round(dSum).toLocaleString()}`);
    save(out); saveLines(outLines); saveDetect(outDetect); // 店単位チェックポイント
  }
  await b.close();
  const n = save(out); saveLines(outLines); saveDetect(outDetect);
  console.log("書き出し:", OUT, "/", OUT_LINES, "/", OUT_DETECT, "全", n, "店" + (failed.length ? ` ／ 一部月失敗: ${failed.join(",")}` : ""));
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

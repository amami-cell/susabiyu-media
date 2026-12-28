// ABC を再集計する。丼・膳もランチに含める（FWの部門別ランチの数字を名称ベースで再現）。
// FW fn28 は deptname を空で返し、menu_cd の桁構成も店ごとに違うため、部門コード直読みは不可。
// 代わりに食事メニュー名（定食/ランチ/日替/御膳/膳/丼/重、晩)夜)除く、ランチ時間帯のドリンク除く）で判定。
// 検証店（すさび湯天満橋 11月）で 1,825点＝FW部門別の値と完全一致することを確認済み。
// 出力: 検証用に JSON（scripts/abc-collect.mjs は上書きしない）。YEAR/OUT を env で指定。
//   FWID=.. FWPW=.. YEAR=2026 OUT=/abs/out.json PW_MODULE=/abs/playwright node scripts/abc-collect-dept.mjs
import { readFileSync, writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));

const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW required"); process.exit(1); }
const YEAR = process.env.YEAR || "2026";
const OUT = process.env.OUT || resolve(__dirname, `../../abc-dept-${YEAR}.json`);
const LOG = process.env.LOG || `/tmp/abc-dept-${YEAR}.log`;
const MONTHS = YEAR === "2026" ? [1,2,3,4,5,6,7,8,9,10,11] : [1,2,3,4,5,6,7,8,9,10,11,12];
const CAL_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
const CAT_KEYS = ["arakaruto","lunch","enkai","tabehodai","nomihodai"];
const log = (m) => { const s = `[${new Date().toISOString().slice(11,19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s+"\n"); } catch {} };

const abcSrc = readFileSync(resolve(__dirname, "../lib/abcReal.ts"), "utf8");
const ABC_STORES = JSON.parse(abcSrc.match(/ABC_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => s.replace(/[\s　]/g, "");
const cdByNorm = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s.cd]));

function zero(m) { return { month: m, kyakusu: 0, uriage: 0, genkaritsu: 0, days: CAL_DAYS[m-1], kyakutanka: 0, avgPerDay: 0, uriageKosei: 0 }; }

// 1店月分の items からカテゴリ別集計。
// ランチ = 食事メニュー（定食/ランチ/日替/御膳/膳/丼/重）。晩)/夜) の夜版と、ランチ時間帯のドリンク類は除外。
// → FWの部門別ランチ（丼込み）の数字を名称ベースで再現。menu_cd形式が店ごとに違うため部門コード直読みは使わない。
function aggregate(items) {
  const isNomi = (n) => /飲み放題|飲放|放題/.test(n) && !/食べ放題/.test(n);
  const isTabe = (n) => /食べ放題/.test(n);
  const isEnkai = (n) => /宴会|コース|パーティ|宴/.test(n);
  const isYoru = (n) => n.startsWith("晩)") || n.startsWith("夜)");
  // ドリンク/デザート（「ランチ生ビール」等を除外）。茶漬け等の食事を誤除外しないよう「茶」単独は入れない。
  const isDrink = (n) => /ビール|ワイン|ハイボール|サワー|コーヒー|ジュース|ウーロン|烏龍|コーラ|ソルベ|プリン|ドリンク|日本酒|焼酎|ジンジャー|カクテル|梅酒|ソフトド|スムージー|ラムネ|サイダー|酎ハイ/.test(n);
  const isLunchFood = (n) => /定食|ランチ|日替|御膳|膳|丼|重/.test(n) && !isYoru(n) && !isDrink(n);
  const classify = (it) => {
    const nm = it.menu_name || "";
    if (isNomi(nm)) return "nomihodai";
    if (isTabe(nm)) return "tabehodai";
    if (isLunchFood(nm)) return "lunch";
    if (isEnkai(nm)) return "enkai";
    return "arakaruto";
  };
  const agg = {}; for (const k of CAT_KEYS) agg[k] = { q: 0, u: 0, g: 0 };
  for (const it of items) { const k = classify(it); agg[k].q += +it.hanbai_su||0; agg[k].u += +it.uriage_gaku||0; agg[k].g += +it.genka_gaku||0; }
  const totQ = items.reduce((a, it) => a + (+it.hanbai_su||0), 0);
  return { agg, totQ, fellBack: false, nLunchDepts: 0 };
}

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
    } catch (e) {}
  }
  return false;
}
async function openAbc(p) {
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({ force: true, timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2000);
}

// 1店月を単発fetch（タイムアウト+リトライ付き）
async function fetchMonth(p, cd, year, m) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const items = await p.evaluate(async ({ cd, year, m }) => {
        const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
        const from = `${year}/${String(m).padStart(2,"0")}/01`;
        const to = `${year}/${String(m).padStart(2,"0")}/${new Date(+year, m, 0).getDate()}`;
        const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 20000);
        try {
          const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", signal: ac.signal,
            body: JSON.stringify({ tenpoCd: "'"+cd+"'", fromDate: from, toDate: to, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then(r => r.json());
          return ((j.detailData || [])[0] || []).map(it => ({ menu_cd: it.menu_cd, menu_name: it.menu_name, hanbai_su: +it.hanbai_su||0, uriage_gaku: +it.uriage_gaku||0, genka_gaku: +it.genka_gaku||0 }));
        } finally { clearTimeout(t); }
      }, { cd, year, m });
      return items;
    } catch (e) { log(`   fetch retry m${m} (${String(e.message||e).slice(0,60)})`); await p.waitForTimeout(1500); }
  }
  return null; // 失敗
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  let ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  let p = await ctx.newPage();
  if (!(await login(p))) { log("LOGIN FAILED"); await b.close(); process.exit(1); }
  await openAbc(p);
  log(`開始 YEAR=${YEAR} 店数=${ABC_STORES.length} 月=${MONTHS.join(",")}`);

  const ABC_REAL = {}; const meta = { fellBack: [], failures: [] };
  let done = 0;
  for (const name of ABC_STORES) {
    const cd = cdByNorm[norm(name)];
    const year = {}; for (const k of CAT_KEYS) year[k] = [];
    if (!cd) { for (const k of CAT_KEYS) for (let m = 1; m <= 12; m++) year[k].push(zero(m)); ABC_REAL[name] = year; log(`${name}: cd不明`); continue; }
    for (const m of MONTHS) {
      let items = await fetchMonth(p, cd, YEAR, m);
      if (items === null) { // セッション切れ疑い→再ログイン1回
        log(`   ${name} m${m} 失敗→再ログイン`);
        try { await ctx.close(); } catch {}
        ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await ctx.newPage();
        if (await login(p)) { await openAbc(p); items = await fetchMonth(p, cd, YEAR, m); }
      }
      if (items === null) { meta.failures.push(`${name}/${YEAR}-${m}`); items = []; }
      const { agg, totQ, fellBack, nLunchDepts } = aggregate(items);
      if (fellBack) meta.fellBack.push(`${name}/${YEAR}-${m}`);
      const totalU = CAT_KEYS.reduce((s, k) => s + agg[k].u, 0);
      const days = CAL_DAYS[m-1];
      for (const k of CAT_KEYS) {
        const a = agg[k];
        year[k].push({ month: m, kyakusu: a.q, uriage: Math.round(a.u), genkaritsu: a.u > 0 ? Math.round((a.g/a.u)*1000)/10 : 0, days, kyakutanka: a.q > 0 ? Math.round(a.u/a.q) : 0, avgPerDay: Math.round(a.q/days), uriageKosei: totalU > 0 ? Math.round((a.u/totalU)*1000)/10 : 0 });
      }
      await p.waitForTimeout(60);
    }
    for (let m = MONTHS.length + 1; m <= 12; m++) for (const k of CAT_KEYS) year[k].push(zero(m));
    // 2026は12月を0埋め（MONTHS=1..11）。2025はMONTHS=1..12なので上のループは回らない。
    if (MONTHS.length < 12) for (const k of CAT_KEYS) if (year[k].length < 12) year[k].push(zero(12));
    ABC_REAL[name] = year;
    done++;
    const lunchYr = year.lunch.reduce((a, r) => a + r.kyakusu, 0);
    const totYr = CAT_KEYS.reduce((s,k)=>s+year[k].reduce((a,r)=>a+r.kyakusu,0),0);
    log(`(${done}/${ABC_STORES.length}) ${name}: ランチ点数(年)=${lunchYr.toLocaleString()} / 総点数=${totYr.toLocaleString()}`);
  }
  await b.close();
  writeFileSync(OUT, JSON.stringify({ year: YEAR, collectedAt: new Date().toISOString(), meta, ABC_REAL }, null, 0));
  log(`DONE wrote ${OUT}  fellBack=${meta.fellBack.length} failures=${meta.failures.length}`);
  if (meta.fellBack.length) log(`  fellBack: ${meta.fellBack.join(", ")}`);
  if (meta.failures.length) log(`  failures: ${meta.failures.join(", ")}`);
})().catch((e) => { log("FATAL " + String(e).slice(0, 200)); process.exit(1); });

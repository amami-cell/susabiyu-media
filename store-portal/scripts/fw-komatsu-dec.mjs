// 大衆食堂 小松原(0008012) の 2026/12/01〜12/20 立ち上がり第2フェーズ分析用データを収集。
// 小松原：日別×時刻別(fn27)＋期間メニュー(fn28)。近隣3店(八銭/口福/さざえ)：期間時刻別＋メニュー。
// 出力：lib/komatsuDec.json（新規・既存ファイルは変更しない）。
import { writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID/FWPW 必須"); process.exit(1); }

const KOMATSU = "0008012";
const NEIGHBORS = { "0001001": "大衆酒場八銭", "0001089": "口福ノ美味イ鶏", "0001725": "お料理 さざえ" };
const YEAR = 2026, MON = 12, DAYS = 20;
const LOG = resolve(__dirname, "../../_komatsu.log");
const log = (m) => { const s = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s + "\n"); } catch {} };
const dstr = (d) => `${YEAR}/${String(MON).padStart(2, "0")}/${String(d).padStart(2, "0")}`;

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

(async () => {
  log(`開始: 小松原 ${dstr(1)}〜${dstr(DAYS)} 日別時刻別 + 近隣3店`);
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { log("LOGIN FAILED"); await b.close(); process.exit(1); }
  log("ログイン成功");
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);

  const result = await p.evaluate(async ({ KOMATSU, NEIGHBORS, YEAR, MON, DAYS }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const post = (bd) => fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify(bd) }).then((r) => r.json()).catch(() => null);
    const ds = (d) => `${YEAR}/${String(MON).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
    const lastDay = ds(DAYS);
    const hourly = (cd, from, to) => post({ tenpoCd: cd, fromDate: from, toDate: to, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" });
    const abc = (cd, from, to) => post({ tenpoCd: "'" + cd + "'", fromDate: from, toDate: to, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" });
    const mapHours = (j) => ((j && j.data) || j && j.result || []).map((x) => ({ h: +x.jikan, kyaku: +x.kyaku_su || 0, kumi: +x.kumi_su || 0, net: +x.uriage || 0, gross: +x.pretax || 0, genka: +x.genka_gaku || 0, man: +x.man_su || 0, woman: +x.woman_su || 0 })).filter((r) => !Number.isNaN(r.h));

    // 小松原：日別
    const daily = [];
    for (let d = 1; d <= DAYS; d++) {
      const j = await hourly(KOMATSU, ds(d), ds(d));
      const hours = mapHours(j);
      const net = hours.reduce((s, r) => s + r.net, 0), gross = hours.reduce((s, r) => s + r.gross, 0);
      const kyaku = hours.reduce((s, r) => s + r.kyaku, 0), kumi = hours.reduce((s, r) => s + r.kumi, 0);
      const man = hours.reduce((s, r) => s + r.man, 0), woman = hours.reduce((s, r) => s + r.woman, 0);
      daily.push({ date: ds(d), dow: new Date(YEAR, MON - 1, d).getDay(), hours, net, gross, kyaku, kumi, man, woman });
      await new Promise((z) => setTimeout(z, 90));
    }
    // 小松原：期間メニュー
    const kmAbc = await abc(KOMATSU, ds(1), lastDay);
    const komatsuMenu = (kmAbc && kmAbc.detailData && kmAbc.detailData[0]) || [];

    // 近隣3店：期間（時刻集計＋メニュー）
    const neighbors = {};
    for (const cd of Object.keys(NEIGHBORS)) {
      const jh = await hourly(cd, ds(1), lastDay);
      const nh = mapHours(jh);
      const ja = await abc(cd, ds(1), lastDay);
      neighbors[cd] = { name: NEIGHBORS[cd], hours: nh, net: nh.reduce((s, r) => s + r.net, 0), kyaku: nh.reduce((s, r) => s + r.kyaku, 0), menu: (ja && ja.detailData && ja.detailData[0]) || [] };
      await new Promise((z) => setTimeout(z, 120));
    }
    return { daily, komatsuMenu, neighbors };
  }, { KOMATSU, NEIGHBORS, YEAR, MON, DAYS });

  await b.close();

  // ログ要約
  const tot = result.daily.reduce((s, d) => s + d.net, 0), totK = result.daily.reduce((s, d) => s + d.kyaku, 0);
  log(`小松原 20日計: 税抜¥${Math.round(tot / 1e4).toLocaleString()}万・客数${totK.toLocaleString()}・メニュー明細${result.komatsuMenu.length}品`);
  for (const d of result.daily) log(`  ${d.date}(${"日月火水木金土"[d.dow]}) 客${d.kyaku} 税抜¥${Math.round(d.net/1e4)}万 時刻数${d.hours.length} 最終h=${d.hours.length?Math.max(...d.hours.map(h=>h.h)):"-"}`);
  for (const cd of Object.keys(result.neighbors)) { const n = result.neighbors[cd]; log(`近隣 ${n.name}: 客数${n.kyaku.toLocaleString()}・税抜¥${Math.round(n.net/1e4).toLocaleString()}万・明細${n.menu.length}品`); }

  const out = { store: { cd: KOMATSU, name: "大衆食堂 小松原" }, period: `${dstr(1)}〜${dstr(DAYS)}`, collectedAt: new Date().toISOString(), daily: result.daily, komatsuMenu: result.komatsuMenu, neighbors: result.neighbors };
  writeFileSync(resolve(__dirname, "../lib/komatsuDec.json"), JSON.stringify(out));
  log("完了: lib/komatsuDec.json 出力");
})().catch((e) => { log("FATAL " + String(e).slice(0, 300)); process.exit(1); });

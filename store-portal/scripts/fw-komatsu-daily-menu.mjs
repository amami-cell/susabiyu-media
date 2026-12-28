// 小松原(0008012) の 12/1〜20 日別メニュー(fn28)を収集。ハッピーアワー(T)¥80)開始日・
// 大瓶中止日・飲み放題/ドリンク/フードの日次推移を特定するため。出力 lib/komatsuDailyMenu.json。
import { writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID/FWPW 必須"); process.exit(1); }
const CD = "0008012", YEAR = 2026, MON = 12, DAYS = 20;
const LOG = resolve(__dirname, "../../_komatsu_menu.log");
const log = (m) => { const s = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s + "\n"); } catch {} };
const ds = (d) => `${YEAR}/${String(MON).padStart(2, "0")}/${String(d).padStart(2, "0")}`;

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
  log(`開始: 小松原 日別メニュー ${ds(1)}〜${ds(DAYS)}`);
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { log("LOGIN FAILED"); await b.close(); process.exit(1); }
  log("ログイン成功");
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);

  const days = await p.evaluate(async ({ CD, YEAR, MON, DAYS }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const ds = (d) => `${YEAR}/${String(MON).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
    const out = [];
    for (let d = 1; d <= DAYS; d++) {
      let items = [];
      try {
        const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
          body: JSON.stringify({ tenpoCd: "'" + CD + "'", fromDate: ds(d), toDate: ds(d), weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
        const arr = (j.detailData || [])[0] || [];
        items = arr.map((x) => ({ nm: x.menu_name, q: +x.hanbai_su || 0, u: +x.uriage_gaku || 0, pu: +x.pretax_tanka || +x.tanka || 0 })).filter((x) => x.q > 0);
      } catch (e) {}
      out.push({ date: ds(d), items });
      await new Promise((z) => setTimeout(z, 90));
    }
    return out;
  }, { CD, YEAR, MON, DAYS });

  await b.close();

  // 日次サマリ（T)¥80・大瓶・飲み放題）
  const DRINK = /ビール|ハイボール|サワー|酎|焼酎|梅酒|日本酒|ワイン|ジャスミン|茶割|烏龍|ｳｰﾛﾝ|コーラ|ジンジャー|カルピス|ソフト|ハイ$|割$|杯|赤星|黒ラベル|スーパードライ|一番搾り|角瓶/;
  for (const d of days) {
    const t80 = d.items.filter((x) => /^T\)/.test(x.nm)).reduce((s, x) => s + x.q, 0);
    const obin = d.items.filter((x) => /大瓶|赤星/.test(x.nm)).reduce((s, x) => s + x.q, 0);
    const nomi = d.items.filter((x) => /飲.?放題/.test(x.nm)).reduce((s, x) => s + x.q, 0);
    const drinkU = d.items.filter((x) => DRINK.test(x.nm)).reduce((s, x) => s + x.u, 0);
    const totU = d.items.reduce((s, x) => s + x.u, 0);
    log(`${d.date.slice(5)}: 品目${String(d.items.length).padStart(3)} T)¥80=${String(t80).padStart(3)} 大瓶=${String(obin).padStart(3)} 飲放=${String(nomi).padStart(2)} ドリンク税抜¥${Math.round(drinkU/1e4)}万/総¥${Math.round(totU/1e4)}万`);
  }
  writeFileSync(resolve(__dirname, "../lib/komatsuDailyMenu.json"), JSON.stringify({ cd: CD, period: `${ds(1)}〜${ds(DAYS)}`, collectedAt: new Date().toISOString(), days }));
  log("完了: lib/komatsuDailyMenu.json");
})().catch((e) => { log("FATAL " + String(e).slice(0, 300)); process.exit(1); });

// 戦略商品比較(#58)用。全23店の「全メニュー出数」(fn28・ABC明細の全件)を収集。
// menuMatrixData は top120 だが、本データは全件＝導入/未導入を正しく判定するため。
// lib/menuFullData.json に書き出す（読み取り専用・既存データ非変更）。
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/menuFullData.json");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }
const FROM = "2026/01/01", TO = "2026/11/30";
const STORES = [
  ["0001006", "大衆寿司酒場すさび湯"], ["0001015", "すさび湯 歌舞伎町"], ["0001069", "ひよこ飯店"],
  ["0001097", "ARATA"], ["0001111", "ちゃーちゃん"], ["0001131", "CRAFTMAN UMAMI"],
  ["0001137", "料理と酒 たいだい"], ["0001151", "NagaGutsu"], ["0001154", "熊の鳥焼"],
  ["0001160", "ルクアLargo"], ["0001162", "味のたぬきや"], ["0001163", "フレンチ酒場GOLD"],
  ["0001168", "GOLD京都ポルタ店"], ["0001169", "すさび湯三宮店"], ["0001712", "すさび湯京都烏丸"],
  ["0001713", "門真Largo"], ["0001728", "すさび湯 天満橋店"], ["0001729", "フレンチ酒場GOLDお初"],
  ["0001739", "ぎふや 天満橋店"], ["0001742", "すさび湯 京都三条店"], ["0001743", "すさび湯 新宿東口店"],
  ["0001770", "フレンチ酒場GOLD 横浜ジョイナス店"], ["0002004", "んだんだ"],
];
async function login(p) {
  for (let a = 0; a < 5; a++) {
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
const save = (obj) => { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, JSON.stringify(obj, null, 0)); };

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("ログイン成功 / 全メニュー収集開始", new Date().toISOString());
  const result = { period: `${FROM}〜${TO}`, collectedAt: new Date().toISOString(), stores: {} };
  let done = 0;
  for (const [cd, name] of STORES) {
    let items = null;
    for (let a = 1; a <= 3; a++) {
      try {
        items = await p.evaluate(async ({ cd, FROM, TO }) => {
          const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
          const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
          const its = (j.detailData || [])[0] || [];
          return its.map((it) => ({ nm: (it.menu_name || "").trim(), q: +it.hanbai_su || 0, net: Math.round(+it.uriage_gaku || 0), genka: Math.round(+it.genka_gaku || 0) })).filter((x) => x.nm && x.q > 0);
        }, { cd, FROM, TO });
        break;
      } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1200 * a)); }
    }
    result.stores[cd] = { name, menus: items || [] };
    done++;
    console.log(`[${done}/${STORES.length}] ${cd} ${name}: 全${(items || []).length}品`);
    save(result);
    await new Promise((z) => setTimeout(z, 150));
  }
  await b.close(); save(result);
  console.log(`完了 ${new Date().toISOString()} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

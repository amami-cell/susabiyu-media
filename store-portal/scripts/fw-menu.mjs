// FW メニュー別 出数×粗利 収集（メニューマトリックス用）。イニシエート23店 × 2026期間。
// fn28 ABC分析(SearchAbcAnalysis)の明細から、メニュー毎の 出数/売上(税抜)/原価/部門 を取得。
// lib/menuMatrixData.json に書き出す（既存データ非変更）。出数>0・出数上位120件/店。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/menuMatrixData.json");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }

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
const FROM = "2026/01/01", TO = "2026/11/30";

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
  console.log("ログイン成功 / メニュー収集開始", new Date().toISOString());
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({ force: true, timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2000);

  let data = {}; try { data = JSON.parse(readFileSync(OUT, "utf8")); } catch {}

  const fetchMenu = (cd) => p.evaluate(async ({ cd, FROM, TO }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const post = (bd) => fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify(bd) }).then((r) => r.json());
    const abc = await post({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" });
    const items = (abc.detailData || [])[0] || [];
    return items.map((it) => ({
      nm: it.menu_name || "", q: +it.hanbai_su || 0,
      net: +it.uriage_gaku || 0, genka: +it.genka_gaku || 0, dept: it.deptname || "",
    })).filter((m) => m.q > 0 && m.nm);
  }, { cd, FROM, TO });

  let done = 0, fail = 0;
  for (const [cd, name] of STORES) {
    if (data[cd] && (data[cd].menus || []).length) { done++; continue; }
    let menus = null;
    for (let a = 1; a <= 3; a++) { try { menus = await fetchMenu(cd); break; } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1500 * a)); } }
    if (menus) {
      menus.sort((x, y) => y.q - x.q);
      data[cd] = { name, period: FROM + "〜" + TO, menus: menus.slice(0, 120) };
      done++;
      console.log(`[${done}/${STORES.length}] ${cd} ${name}: ${menus.length}品 → 上位${Math.min(120, menus.length)}品保存`);
    } else { fail++; console.log(`${cd}: 取得失敗`); }
    save(data);
    await new Promise((z) => setTimeout(z, 400));
  }
  await b.close(); save(data);
  console.log(`完了 ${new Date().toISOString()} / 収集${done} 失敗${fail} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

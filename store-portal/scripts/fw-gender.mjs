// FW 客層（男女客数）収集。イニシエート23店 × 2025/2026 × 月別・時刻別(fn27)。
// fn27 の man_su/woman_su を取得（記録の無い店は0のまま＝UIで「データなし」判定）。
// lib/genderData.json に書き出す（timebandと同構造・既存データ非変更）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/genderData.json");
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
const PLAN = { "2025": [1,2,3,4,5,6,7,8,9,10,11,12], "2026": [1,2,3,4,5,6,7,8,9,10,11] };
const pad = (n) => String(n).padStart(2, "0");
const lastDay = (y, m) => new Date(+y, m, 0).getDate();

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
  console.log("ログイン成功 / 客層収集開始", new Date().toISOString());
  let data = {}; try { data = JSON.parse(readFileSync(OUT, "utf8")); } catch {}

  const fetchMonth = (cd, from, to) => p.evaluate(async ({ cd, from, to }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: cd, fromDate: from, toDate: to, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" }) }).then((r) => r.json()).catch(() => null);
    return (j && j.data ? j.data : []).map((x) => ({ h: +x.jikan, man: +x.man_su || 0, woman: +x.woman_su || 0, kyaku: +x.kyaku_su || 0 }));
  }, { cd, from, to });

  let done = 0, fail = 0;
  const total = STORES.length * Object.values(PLAN).reduce((s, ms) => s + ms.length, 0);
  for (const [cd, name] of STORES) {
    data[cd] = data[cd] || { name, years: {} };
    data[cd].name = name;
    for (const [year, months] of Object.entries(PLAN)) {
      data[cd].years[year] = data[cd].years[year] || {};
      for (const m of months) {
        const key = String(m);
        if (data[cd].years[year][key]) { done++; continue; }
        const from = `${year}/${pad(m)}/01`, to = `${year}/${pad(m)}/${pad(lastDay(year, m))}`;
        let rows = null;
        for (let a = 1; a <= 3; a++) { try { rows = await fetchMonth(cd, from, to); break; } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1200 * a)); } }
        if (rows) { data[cd].years[year][key] = rows; done++; } else fail++;
        await new Promise((z) => setTimeout(z, 120));
      }
      save(data);
    }
    const y = data[cd].years["2026"]?.["11"] || [];
    let mm = 0, ww = 0; for (const r of y) { mm += r.man; ww += r.woman; }
    console.log(`[${done}/${total}] ${cd} ${name}: 11月 男${mm}/女${ww} ${mm + ww > 0 ? "" : "(客層データなし)"}`);
    save(data);
  }
  await b.close(); save(data);
  console.log(`完了 ${new Date().toISOString()} / 収集${done} 失敗${fail} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

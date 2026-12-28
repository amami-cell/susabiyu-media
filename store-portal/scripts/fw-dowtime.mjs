// FW 曜日×時間帯クロス収集。イニシエート23店 × 2025/2026 × 7曜日 × 時刻別(fn27)。
// fn27 SalesHourly に weekCdCsv(1=日..7=土)を付与して曜日別の時刻別実績を取得。
// lib/dowtimeData.json に書き出す（既存データ非変更）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/dowtimeData.json");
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
// 年→期間（2026は11月まで実績）
const PERIODS = { "2026": ["2026/01/01", "2026/11/30"], "2025": ["2025/01/01", "2025/12/31"] };
const WEEKS = ["1", "2", "3", "4", "5", "6", "7"]; // 1=日..7=土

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
  console.log("ログイン成功 / 曜日×時刻 収集開始", new Date().toISOString());
  let data = {}; try { data = JSON.parse(readFileSync(OUT, "utf8")); } catch {}

  const fetchWk = (cd, from, to, wk) => p.evaluate(async ({ cd, from, to, wk }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: cd, fromDate: from, toDate: to, weekCdCsv: wk, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" }) }).then((r) => r.json()).catch(() => null);
    return (j && j.data ? j.data : []).map((x) => ({ h: +x.jikan, kyaku: +x.kyaku_su || 0, kumi: +x.kumi_su || 0, net: +x.uriage || 0, gross: +x.pretax || 0 }));
  }, { cd, from, to, wk });

  let done = 0, fail = 0;
  const total = STORES.length * Object.keys(PERIODS).length * WEEKS.length;
  for (const [cd, name] of STORES) {
    data[cd] = data[cd] || { name, years: {} };
    data[cd].name = name;
    for (const [year, [from, to]] of Object.entries(PERIODS)) {
      data[cd].years[year] = data[cd].years[year] || {};
      for (const wk of WEEKS) {
        if (data[cd].years[year][wk]) { done++; continue; }
        let rows = null;
        for (let a = 1; a <= 3; a++) { try { rows = await fetchWk(cd, from, to, wk); break; } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1200 * a)); } }
        if (rows) { data[cd].years[year][wk] = rows; done++; } else fail++;
        await new Promise((z) => setTimeout(z, 120));
      }
      save(data);
    }
    const y = data[cd].years["2026"] || {};
    let tot = 0; for (const wk of WEEKS) for (const r of (y[wk] || [])) tot += r.net;
    console.log(`[${done}/${total}] ${cd} ${name}: 2026税抜¥${Math.round(tot).toLocaleString()}`);
    save(data);
  }
  await b.close(); save(data);
  console.log(`完了 ${new Date().toISOString()} / 収集${done} 失敗${fail} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

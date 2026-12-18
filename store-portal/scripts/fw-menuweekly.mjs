// 週別メニュー販売数推移(#69)用。戦略商品8品の週次出数を全23店で収集（fn28を週レンジで）。
// 週別専用エンドポイントは使わず既知のfn28(ABC明細)を週ごとに呼ぶ。
// lib/menuWeeklyData.json に書き出す（読み取り専用・既存データ非変更）。
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/menuWeeklyData.json");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }

// 戦略商品（#58で抽出した看板料理）
const STRAT = ["フライドポテト", "枝豆", "馬刺し", "エイヒレ", "ポテトサラダ", "梅水晶", "たこわさ", "うざく"];
// 直近10週（月〜日）。終端は 2026/11/29(日)。
const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
const WEEKS = [];
{
  let end = new Date(2026, 10, 29); // 2026/11/29 Sun
  for (let i = 0; i < 10; i++) {
    const start = new Date(end); start.setDate(end.getDate() - 6);
    WEEKS.unshift({ label: `${pad(start.getMonth() + 1)}/${pad(start.getDate())}`, from: fmt(start), to: fmt(end) });
    end = new Date(start); end.setDate(start.getDate() - 1);
  }
}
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
  console.log("ログイン成功 / 週別メニュー収集開始", new Date().toISOString(), "週数", WEEKS.length);
  // series[item][weekIdx] = 全社出数合計
  const series = {}; for (const s of STRAT) series[s] = WEEKS.map(() => 0);
  const result = { strat: STRAT, weeks: WEEKS.map((w) => w.label), collectedAt: new Date().toISOString(), series, byStore: {} };
  let done = 0;
  for (const [cd, name] of STORES) {
    result.byStore[cd] = { name, series: {} }; for (const s of STRAT) result.byStore[cd].series[s] = WEEKS.map(() => 0);
    for (let wi = 0; wi < WEEKS.length; wi++) {
      const w = WEEKS[wi];
      let items = null;
      for (let a = 1; a <= 3; a++) {
        try {
          items = await p.evaluate(async ({ cd, from, to }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
            const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: from, toDate: to, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
            return ((j.detailData || [])[0] || []).map((it) => ({ nm: (it.menu_name || "").trim(), q: +it.hanbai_su || 0 }));
          }, { cd, from: w.from, to: w.to });
          break;
        } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1000 * a)); }
      }
      for (const it of items || []) {
        const base = it.nm.replace(/\s+\d+$/, "");
        for (const s of STRAT) if (base === s || base.startsWith(s)) { series[s][wi] += it.q; result.byStore[cd].series[s][wi] += it.q; }
      }
      await new Promise((z) => setTimeout(z, 90));
    }
    done++;
    console.log(`[${done}/${STORES.length}] ${cd} ${name}`);
    save(result);
  }
  await b.close(); save(result);
  console.log(`完了 ${new Date().toISOString()} → ${OUT}`);
  console.log("全社 週次(フライドポテト):", series["フライドポテト"].join(","));
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

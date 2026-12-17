// 着地予測の時間帯内訳用。当月(進行中)＋前年同月の「時刻別」売上(fn27・月レンジ集計)。
// lib/forecastBandData.json に書き出す（読み取り専用・既存データ非変更）。
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/forecastBandData.json");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }

// 当月レンジ（進行中は投入済み最終日まででOK＝末日指定でも可）、前年は全月。
const CUR = { y: 2026, m: 12, from: "2026/12/01", to: "2026/12/31" };
const PREV = { y: 2025, m: 12, from: "2025/12/01", to: "2025/12/31" };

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

async function hours(p, cd, from, to) {
  return p.evaluate(async ({ cd, from, to }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    for (let a = 0; a < 3; a++) {
      try {
        const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: cd, fromDate: from, toDate: to, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
        return ((j && j.data) || []).map((x) => ({ h: +x.jikan, net: Math.round(+x.uriage || 0), gross: Math.round(+x.pretax || 0), kyaku: +x.kyaku_su || 0 }));
      } catch (e) { await new Promise((z) => setTimeout(z, 900 * (a + 1))); }
    }
    return [];
  }, { cd, from, to });
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("ログイン成功 / 時間帯内訳収集開始", new Date().toISOString());
  const result = { month: `${CUR.y}-12`, prevMonth: `${PREV.y}-12`, collectedAt: new Date().toISOString(), stores: {} };
  let done = 0;
  for (const [cd, name] of STORES) {
    const curHours = await hours(p, cd, CUR.from, CUR.to);
    const prevHours = await hours(p, cd, PREV.from, PREV.to);
    result.stores[cd] = { name, curHours, prevHours };
    done++;
    const cn = curHours.reduce((s, x) => s + x.net, 0);
    console.log(`[${done}/${STORES.length}] ${cd} ${name}: 当月時刻数${curHours.length} 税抜${cn.toLocaleString()}`);
    save(result);
  }
  await b.close(); save(result);
  console.log(`完了 ${new Date().toISOString()} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

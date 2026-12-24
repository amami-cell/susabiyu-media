// FW 着地予測用データ収集。当月（進行中）＋前年同月の「日別」売上（fn27を1日ずつ）。
// 前年同期間進捗率法で月末着地を算出するため、当月の経過日と前年の全日を取得。
// lib/forecastData.json に書き出す（読み取り専用・既存データ非変更）。
import { writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/forecastData.json");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }

// 対象月（当月＝進行中）。今日 2026-12-24 → 当月 2026/12、前年 2025/12。
const CUR_Y = 2026, CUR_M = 12, CUR_LASTDAY = 23; // 当月は 1..23 を取得（末尾0=未投入日・12/23が直近確定日）
const PREV_Y = 2025;
const lastDay = (y, m) => new Date(y, m, 0).getDate();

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
const pad = (n) => String(n).padStart(2, "0");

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

// ブラウザ内で指定日配列ぶんの fn27 を順次fetchし、日別合計を返す（店ごと1往復）
async function fetchDays(p, cd, y, m, days) {
  return p.evaluate(async ({ cd, y, m, days }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const pad = (n) => String(n).padStart(2, "0");
    const out = [];
    for (const d of days) {
      const ds = `${y}/${pad(m)}/${pad(d)}`;
      let net = 0, gross = 0, kyaku = 0, ok = false;
      for (let a = 0; a < 3; a++) {
        try {
          const j = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: cd, fromDate: ds, toDate: ds, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" }) }).then((r) => r.json());
          const rows = (j && j.data) || [];
          for (const x of rows) { net += +x.uriage || 0; gross += +x.pretax || 0; kyaku += +x.kyaku_su || 0; }
          ok = true; break;
        } catch (e) { await new Promise((z) => setTimeout(z, 800 * (a + 1))); }
      }
      out.push({ d, net: Math.round(net), gross: Math.round(gross), kyaku, ok });
      await new Promise((z) => setTimeout(z, 80));
    }
    return out;
  }, { cd, y, m, days });
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("ログイン成功 / 着地予測データ収集開始", new Date().toISOString());

  const prevLast = lastDay(PREV_Y, CUR_M);
  const curDays = Array.from({ length: CUR_LASTDAY }, (_, i) => i + 1);
  const prevDays = Array.from({ length: prevLast }, (_, i) => i + 1);

  const result = { month: `${CUR_Y}-${pad(CUR_M)}`, prevMonth: `${PREV_Y}-${pad(CUR_M)}`, collectedAt: new Date().toISOString(), stores: {} };
  let done = 0;
  for (const [cd, name] of STORES) {
    const cur = await fetchDays(p, cd, CUR_Y, CUR_M, curDays);
    const prev = await fetchDays(p, cd, PREV_Y, CUR_M, prevDays);
    result.stores[cd] = {
      name,
      cur: cur.map(({ d, net, gross, kyaku }) => ({ d, net, gross, kyaku })),
      prev: prev.map(({ d, net, gross, kyaku }) => ({ d, net, gross, kyaku })),
    };
    done++;
    const curTot = cur.reduce((s, x) => s + x.net, 0);
    const nDays = cur.filter((x) => x.net > 0).length;
    const prevTot = prev.reduce((s, x) => s + x.net, 0);
    console.log(`[${done}/${STORES.length}] ${cd} ${name}: 当月${nDays}日累計${curTot.toLocaleString()} / 前年${CUR_M}月計${prevTot.toLocaleString()}`);
    save(result);
  }
  await b.close(); save(result);
  console.log(`完了 ${new Date().toISOString()} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

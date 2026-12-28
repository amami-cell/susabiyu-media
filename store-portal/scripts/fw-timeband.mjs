// FW 時刻別（時間帯別）売上オンデマンド収集。イニシエート23店 × 2024/2025/2026 の
// 月別・時刻別実績（fn27 SalesHourly）を集計し lib/timebandData.json に書き出す。
// fn27は時刻ごとに 客数/組数/売上(税抜uriage・税込pretax)/原価 を返す（売上も含む）。
//
// 使い方（認証は環境変数）:
//   FWID=xxx FWPW=xxx PW_MODULE=/opt/node-tools/node_modules/playwright \
//     node store-portal/scripts/fw-timeband.mjs
//
// 既存の fwSnapshots には一切書き込まない（別ファイル timebandData.json）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/timebandData.json");

const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW 必須"); process.exit(1); }

// イニシエート23店（cd→name）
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
// 収集対象：年→月リスト（2026は11月まで実績）
const PLAN = { "2024": [1,2,3,4,5,6,7,8,9,10,11,12], "2025": [1,2,3,4,5,6,7,8,9,10,11,12], "2026": [1,2,3,4,5,6,7,8,9,10,11] };
const pad = (n) => String(n).padStart(2, "0");
const lastDay = (y, m) => new Date(+y, m, 0).getDate();

async function login(p) {
  for (let a = 0; a < 5; a++) {
    await p.goto("https://www2.pros-asp.net/corp/hassin/index", { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(3500);
    try {
      await p.locator('input.validation-field[type="text"]').first().focus();
      await p.keyboard.type(FWID, { delay: 110 });
      await p.locator('input.validation-field[type="password"]').first().focus();
      await p.keyboard.type(FWPW, { delay: 110 });
      await p.keyboard.press("Tab"); await p.waitForTimeout(500);
      await p.locator('button:has-text("ログイン")').first().click({ force: true, timeout: 6000 });
      await p.waitForTimeout(6000);
      if (/app\/top/.test(p.url())) return true;
    } catch (e) {}
  }
  return false;
}

function save(obj) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(obj, null, 0));
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("ログイン成功 / 収集開始", new Date().toISOString());

  // 既存があればマージ継続（途中再開用）
  let data = {};
  try { data = JSON.parse(readFileSync(OUT, "utf8")); } catch {}

  const fetchMonth = (cd, from, to) => p.evaluate(async ({ cd, from, to }) => {
    const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const post = (bd) => fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify(bd) }).then((r) => r.json());
    const j = await post({ tenpoCd: cd, fromDate: from, toDate: to, functionId: 27, phpCallClassName: "SalesHourly", category: "sales", requestMethod: "POST" });
    return (j.data || []).map((x) => ({
      h: +x.jikan, kyaku: +x.kyaku_su || 0, kumi: +x.kumi_su || 0,
      net: +x.uriage || 0, gross: +x.pretax || 0, genka: +x.genka_gaku || 0,
    }));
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
        if (data[cd].years[year][key]) { done++; continue; } // 既収集はスキップ
        const from = `${year}/${pad(m)}/01`, to = `${year}/${pad(m)}/${pad(lastDay(year, m))}`;
        let rows = null;
        for (let a = 1; a <= 3; a++) {
          try { rows = await fetchMonth(cd, from, to); break; }
          catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1200 * a)); }
        }
        if (rows) { data[cd].years[year][key] = rows; done++; }
        else { fail++; }
        await new Promise((z) => setTimeout(z, 120));
      }
      save(data); // 年単位チェックポイント
    }
    const y26 = data[cd].years["2026"]?.["11"] || [];
    const nov = y26.reduce((a, r) => ({ k: a.k + r.kyaku, u: a.u + r.net }), { k: 0, u: 0 });
    console.log(`[${done}/${total}] ${cd} ${name}: 11月 客数${nov.k} 税抜¥${nov.u.toLocaleString()}`);
    save(data);
  }
  await b.close();
  save(data);
  console.log(`完了 ${new Date().toISOString()} / 収集${done} 失敗${fail} → ${OUT}`);
})().catch((e) => { console.error("FATAL", String(e).slice(0, 300)); process.exit(1); });

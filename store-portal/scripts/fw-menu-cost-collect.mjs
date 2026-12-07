// FW メニュー明細＋原価 収集（全店・期間通算）。
// fn28 ABC分析を店舗ごとに「期間まるごと1回」叩き、メニュー名・点数・売上・原価・原価率・部門を取得。
// → lib/menuCost.ts に「放題プラン／料理原価(放）)／ドリンク原価(飲）)／0円原価商品」を書き出す（アプリが読む）。
//
// 使い方:
//   FWID=xxxx FWPW=xxxx node store-portal/scripts/fw-menu-cost-collect.mjs \
//     --cds 0001111,0001131 --from 2026/01/01 --to 2026/11/30
//   （--cds 省略時は lib/fwStores.ts の全店）
//   --raw 0001111,0001131  … 指定店の生明細を scratchpad にも出力（検証用）
//
// 認証情報は必ず環境変数で渡す（コードに書かない）。
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/menuCost.ts");
const RAW_DIR = "/tmp/claude-0/-home-user-susabiyu-media/26580927-1bd9-555e-a2d1-11423e4fb340/scratchpad";

function arg(name, def) { const i = process.argv.indexOf("--" + name); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def; }
const FROM = arg("from", "2026/01/01"), TO = arg("to", "2026/11/30");
const RAWCDS = arg("raw", "").split(",").map((s) => s.trim()).filter(Boolean);
const ZMAX = +arg("zeromax", "12"); // zeroCost明細の保持上限（イニシエート少数店は全件、全店は上位のみ）
const FWID = process.env.FWID, FWPW = process.env.FWPW;
const REBUILD = process.argv.includes("--rebuild");
if (!REBUILD && (!FWID || !FWPW)) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }

// 店舗一覧（--cds 省略時は全店）
let CDS = arg("cds", "").split(",").map((s) => s.trim()).filter(Boolean);
if (!CDS.length) {
  const t = readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8");
  const s = t.indexOf("[{"); // データ配列の開始（型注釈 FwStore[] を避ける）
  const arr = JSON.parse(t.slice(s, t.lastIndexOf("}]") + 2));
  CDS = arr.map((x) => x.cd);
}

// ===== 分類の正規表現（食べ飲み放題の計算ルール） =====
// 放題プラン（定額・売上計上）
const RE_TABENOMI = /食べ飲み放題|食べ.?飲み.?放題|コスパ最強|プレミアム.?食べ|禁断.*(食べ|放題)/;   // 食べ放題＋飲み放題セット
const RE_PAN = /パン食べ放題|パン.?放題|食べ放題.*パン/;                                              // UMAMI ランチ パン食べ放題（料理のみ）
const RE_TABEONLY = /食べ放題/;                                                                      // 食べ放題（上記で未分類のもの）
const RE_NOMIONLY = /(単品)?飲み放題|飲み放題[￥¥]?\d|のみ放題|ﾉﾐﾎｰﾀﾞｲ/;                              // 飲み放題（ドリンクのみ）
const RE_EXT = /延長/;                                                                                // 放題延長（売上のみ・出品数ノーカウント）
// 実提供品のタグ（原価が乗る行）
const RE_FOODTAG = /^放[）)]/;   // 「放）」＝食べ放題で提供された料理
const RE_DRINKTAG = /^飲[）)]/;  // 「飲）」＝飲み放題で提供されたドリンク
// ¥0ラッパー（原価0・売価0のパック枠。無視）
const RE_WRAPPER = /単品ドリンク\s*(60|90|120)分|ﾀｲﾑｻｰﾋﾞｽ|タイムサービス|ドリンク\d+分/;
// 0円原価アラートから外す非商品行（料金・値引・税など。原価未設定ではないので除外）
const RE_FEE = /(お通し?|おとおし|ｵﾄｵｼ|付出|付き?だし|付き?出し|突き?出し|つきだし|チャージ|ﾁｬｰｼﾞ|charge|席料|お席|サービス料|ｻｰﾋﾞｽ料|消費税|内税|外税|税込|税抜|値引|割引|ｸｰﾎﾟﾝ|クーポン|ポイント|ﾎﾟｲﾝﾄ|現金|釣銭|過不足|会員|保証金|送料|容器|取置|預り|その他\s*内|雑収|調整)/i;

async function login(p) {
  for (let a = 0; a < 4; a++) {
    await p.goto("https://www2.pros-asp.net/corp/hassin/index", { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(3500);
    try {
      await p.locator('input.validation-field[type="text"]').first().focus(); await p.keyboard.type(FWID, { delay: 110 });
      await p.locator('input.validation-field[type="password"]').first().focus(); await p.keyboard.type(FWPW, { delay: 110 });
      await p.keyboard.press("Tab"); await p.waitForTimeout(500);
      await p.locator('button:has-text("ログイン")').first().click({ force: true, timeout: 6000 }); await p.waitForTimeout(6000);
      if (/app\/top/.test(p.url())) return true;
    } catch (e) {}
  }
  return false;
}

// 1店舗ぶんの生明細を取得（nm,q,u,g,cr,tanka,dept）
async function fetchStore(p, cd) {
  for (let a = 1; a <= 3; a++) {
    try {
      return await p.evaluate(async ({ cd, FROM, TO }) => {
        const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
        const abc = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpoCd: "'" + cd + "'", fromDate: FROM, toDate: TO, weekCdCsv: "", isHoliday: false, displayFlag: 0, zeroOut: 1, analysisType: 1, groupType: 0, sortType: 0, functionId: 28, phpCallClassName: "SearchAbcAnalysis", category: "sales", requestMethod: "POST" }) }).then((x) => x.json());
        return ((abc.detailData || [])[0] || []).map((it) => ({
          nm: it.menu_name || "",
          q: +it.hanbai_su || 0,
          u: +it.uriage_gaku || 0,
          g: +it.genka_gaku || 0,
          cr: +it.cost_ratio || 0,
          tanka: +it.tanka || 0,
          dept: it.deptname || "",
        }));
      }, { cd, FROM, TO });
    } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1500 * a)); }
  }
  return null;
}

// 生明細 → 派生結果（計算ルールの本体）
function derive(items) {
  const plans = [];            // 放題系SKU（売上計上）
  let foodCost = 0, foodQty = 0;      // 放）合計
  let drinkCost = 0, drinkQty = 0;    // 飲）合計
  let consumedCost = 0, consumedQty = 0; // 売価0・原価>0の全行（放題で提供＝原価内包別計上。放）飲）含む）
  const zeroCost = [];         // 0円原価 & 売上>0（原価未設定の疑い）

  for (const it of items) {
    const nm = it.nm;
    if (!nm) continue;
    // 売価0・原価>0 ＝ 放題で提供された実品（原価のみ計上）
    if (it.u === 0 && it.g > 0 && it.q > 0) { consumedCost += it.g; consumedQty += it.q; }
    // 標準タグの原価プール（放）食事 / 飲）ドリンク）
    if (RE_FOODTAG.test(nm)) { foodCost += it.g; foodQty += it.q; continue; }
    if (RE_DRINKTAG.test(nm)) { drinkCost += it.g; drinkQty += it.q; continue; }
    // ¥0ラッパーは無視
    if (RE_WRAPPER.test(nm)) continue;
    // 放題プラン定額SKU（売上あり）。cr>0 なら原価内包型（原価率がこの行に乗る）
    let kind = null;
    if (it.u > 0 || it.q > 0) {
      if (RE_EXT.test(nm) && (RE_NOMIONLY.test(nm) || RE_TABEONLY.test(nm))) kind = "ext";
      else if (RE_PAN.test(nm)) kind = "pan";
      else if (RE_TABENOMI.test(nm)) kind = "tabenomi";
      else if (RE_TABEONLY.test(nm)) kind = "tabe";
      else if (RE_NOMIONLY.test(nm)) kind = "nomi";
      if (kind) plans.push({ nm, uses: it.q, salesIn: Math.round(it.u), cost: Math.round(it.g), cr: it.cr, kind });
    }
    // 0円原価アラート: 原価0・売上>0・非料金行。
    // 放題/コース等のプランSKUは原価が「放）/飲）」側に乗る¥0計上が正常なので除外（原価未設定ではない）。
    if (it.g === 0 && it.u > 0 && !RE_FEE.test(nm) && !kind && !/放題|延長|ｺｰｽ|コース/.test(nm)) {
      zeroCost.push({ nm, q: it.q, u: Math.round(it.u), dept: it.dept });
    }
  }
  zeroCost.sort((a, b) => b.u - a.u);
  const zeroCostCount = zeroCost.length;
  const zeroCostSum = Math.round(zeroCost.reduce((s, x) => s + x.u, 0));
  plans.sort((a, b) => b.uses - a.uses);
  return { plans: plans.slice(0, 24), foodCost: Math.round(foodCost), foodQty, drinkCost: Math.round(drinkCost), drinkQty, consumedCost: Math.round(consumedCost), consumedQty, zeroCostCount, zeroCostSum, zeroCost: zeroCost.slice(0, ZMAX) };
}

const HEAD =
  "// 自動生成: FW メニュー明細＋原価（scripts/fw-menu-cost-collect.mjs）。手動編集しない。\n" +
  "// 期間通算の fn28 ABC明細から、放題プラン／料理原価(放）)／ドリンク原価(飲）)／0円原価商品 を抽出。\n" +
  "// kind: tabenomi=食べ飲み放題, nomi=単品飲み放題, tabe=食べ放題(食事), pan=パン食べ放題, ext=放題延長。\n" +
  "// foodCost/drinkCost=原価合計(税抜), zeroCost=原価0かつ売上>0の商品(原価未設定の疑い・料金行は除外)。\n" +
  "export type HodaiPlan = { nm: string; uses: number; salesIn: number; cost: number; cr: number; kind: string };\n" +
  "export type ZeroCostItem = { nm: string; q: number; u: number; dept: string };\n" +
  "export type MenuCostStore = { period: string; plans: HodaiPlan[]; foodCost: number; foodQty: number; drinkCost: number; drinkQty: number; consumedCost: number; consumedQty: number; zeroCostCount: number; zeroCostSum: number; zeroCost: ZeroCostItem[]; collectedAt: string };\n" +
  "export const FW_MENU_COST: Record<string, MenuCostStore> = ";

function save(obj) {
  let prev = {};
  try { const t = readFileSync(OUT, "utf8"); const mk = "FW_MENU_COST: Record<string, MenuCostStore> = "; prev = JSON.parse(t.slice(t.indexOf(mk) + mk.length, t.lastIndexOf(";"))); } catch {}
  const merged = { ...prev, ...obj };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, HEAD + JSON.stringify(merged, null, 1) + ";\n");
  return Object.keys(merged).length;
}

// オフライン再生成: scratchpadの生ダンプ(raw-<cd>.json)から menuCost.ts を作り直す（FW非アクセス）。
if (process.argv.includes("--rebuild")) {
  const period = `${FROM}〜${TO}`;
  const batch = {};
  let n = 0;
  for (const cd of CDS) {
    let items;
    try { items = JSON.parse(readFileSync(`${RAW_DIR}/raw-${cd}.json`, "utf8")); } catch { continue; }
    const d = derive(items);
    batch[cd] = { period, ...d, collectedAt: new Date().toISOString().slice(0, 10) };
    n++;
  }
  const saved = save(batch);
  console.log(`=== REBUILD(オフライン) ${n}店 → menuCost.ts(${saved}店) ===`);
  process.exit(0);
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  console.log("=== LOGIN OK ===", FROM, "-", TO, "／", CDS.length, "店");

  const period = `${FROM}〜${TO}`;
  let done = 0;
  const batch = {};
  for (const cd of CDS) {
    const items = await fetchStore(p, cd);
    if (!items) { console.log(`  ${cd} ✗`); continue; }
    // 生明細は常にscratchpadへ退避（店独自タグのルール化・再集計をノー再収集で行うため。未コミット）
    try { writeFileSync(`${RAW_DIR}/raw-${cd}.json`, JSON.stringify(items)); } catch {}
    const d = derive(items);
    batch[cd] = { period, ...d, collectedAt: new Date().toISOString().slice(0, 10) };
    delete batch[cd].maxU;
    const tn = d.plans.filter((x) => x.kind === "tabenomi").reduce((s, x) => s + x.uses, 0);
    const nm = d.plans.filter((x) => x.kind === "nomi").reduce((s, x) => s + x.uses, 0);
    console.log(`  ${cd} ✓ items=${items.length} 放題SKU=${d.plans.length}(食飲${tn}/飲${nm}) 放)¥${d.foodCost} 飲)¥${d.drinkCost} 0円原価=${d.zeroCost.length}`);
    done++;
    if (done % 10 === 0) { const n = save(batch); console.log(`  … 保存(${n}店)`); }
  }
  const n = save(batch);
  console.log(`=== DONE ${done}/${CDS.length}店 保存=${n} ===`);
  await b.close();
})();

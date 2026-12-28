// FW 会計明細(レシート)レベル収集（イニシエート店・Phase4）。
// 会計明細閲覧(BillListSearch, fn1071)を店舗×月で叩き、
//  ・全会計（総レシート数・総客数・総会計額＝寄与率の分母）
//  ・値引/割引クーポン適用レシート（adjustment_type 7,8）
//  ・ネット予約・キャッシュレス決済レシート（adjustment_type 3＝売掛：HPGグルメ/PayPay/Vポイント等）
// を集計。1レシート＝1組・会計全額を関与売上として lib/promoReceipt.ts に書き出す。
//
// 使い方:
//   FWID=xxxx FWPW=xxxx node store-portal/scripts/fw-receipt-collect.mjs \
//     --cds 0001006,... --year 2026 --from 1 --to 11
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/promoReceipt.ts");

function arg(name, def) { const i = process.argv.indexOf("--" + name); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def; }
const CDS = arg("cds", "").split(",").map((s) => s.trim()).filter(Boolean);
const YEAR = arg("year", "2026");
const MFROM = +arg("from", "1"), MTO = +arg("to", "11");
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID / FWPW を環境変数で指定してください"); process.exit(1); }
if (!CDS.length) { console.error("--cds 0001006,... を指定してください"); process.exit(1); }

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

const HEAD =
  "// 自動生成: FW 会計明細(レシート)レベル収集（scripts/fw-receipt-collect.mjs）。手動編集しない。\n" +
  "// 生成元: 会計明細閲覧 BillListSearch・税込会計全額。cd=tenpoCd。イニシエート店のみ。1レシート=1組。\n" +
  "// all=全会計, disc=値引/割引クーポン(値引種別7,8), kake=ネット予約/キャッシュレス決済(売掛3=HPGグルメ/PayPay等)。\n" +
  "// *N=レシート数, *K=客数, *S=会計全額(税込)。\n" +
  "export type RcptMonth = { allN: number; allK: number; allS: number; discN: number; discK: number; discS: number; kakeN: number; kakeK: number; kakeS: number };\n" +
  "export type RcptStore = { months: Record<string, RcptMonth>; collectedAt: string };\n" +
  "export const FW_PROMO_RCPT: Record<string, RcptStore> = ";

function save(obj) {
  let prev = {};
  try { const t = readFileSync(OUT, "utf8"); const mk = "FW_PROMO_RCPT: Record<string, RcptStore> = "; prev = JSON.parse(t.slice(t.indexOf(mk) + mk.length, t.lastIndexOf(";"))); } catch {}
  const merged = { ...prev };
  for (const cd in obj) merged[cd] = { months: { ...(prev[cd]?.months || {}), ...obj[cd].months }, collectedAt: obj[cd].collectedAt };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, HEAD + JSON.stringify(merged, null, 1) + ";\n");
  return Object.keys(merged).length;
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (!(await login(p))) { console.error("LOGIN FAILED"); await b.close(); process.exit(1); }
  // 会計明細閲覧 へ（セッションコンテキスト確立）
  await p.locator("text=販売管理").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(700);
  await p.locator("text=店舗業務").first().click({ force: true }).catch(() => {}); await p.waitForTimeout(700);
  await p.locator("text=会計明細閲覧").first().click({ force: true, timeout: 6000 }).catch(() => {}); await p.waitForTimeout(2000);
  console.log("=== LOGIN OK ===", YEAR, MFROM, "-", MTO, "月 ／", CDS.length, "店");

  const out = {};
  const failed = [];
  for (const cd of CDS) {
    const months = {};
    let ok = true;
    for (let m = MFROM; m <= MTO; m++) {
      const mm = String(m).padStart(2, "0");
      const last = new Date(+YEAR, m, 0).getDate();
      const FROM = `${YEAR}/${mm}/01`, TO = `${YEAR}/${mm}/${String(last).padStart(2, "0")}`;
      const key = `${YEAR}-${mm}`;
      let r = null;
      for (let a = 1; a <= 3; a++) {
        try {
          r = await p.evaluate(async ({ cd, FROM, TO }) => {
            const URL = "https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
            const search = (adjTypes, filt) => fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ tenpo_cd: "'" + cd + "'", adjustment_type: adjTypes, filter_receipts_by_adjustment_type: filt, should_get_grikake_comment: false, bill_kbn: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], from_date: FROM, to_date: TO, from_time: "00:00", to_time: "23:59", is_show_basic_item: true, is_show_bill_free_data: false, is_show_bill_adjustment: true, is_show_bill_adjustment_detail: true, menu_name: "", menu_CD: "", user_id: "amami", functionId: 1071, phpCallClassName: "BillListSearch", category: "sales", requestMethod: "POST" }) }).then((x) => x.json());
            const agg = (j) => { const d = j.data || []; let n = 0, k = 0, s = 0; for (const r of d) { n++; k += +r.kyaku_su || 0; s += +String(r.total_kingaku).replace(/[^0-9.-]/g, "") || 0; } return { n, k, s: Math.round(s) }; };
            const all = agg(await search(["1", "2", "3", "4", "5", "6", "7", "8", "9"], false));
            const disc = agg(await search(["7", "8"], true));
            const kake = agg(await search(["3"], true));
            return { all, disc, kake };
          }, { cd, FROM, TO });
          break;
        } catch (e) { if (a < 3) await new Promise((z) => setTimeout(z, 1500 * a)); }
      }
      if (!r) { ok = false; console.log(`  ${cd} ${key} ✗`); continue; }
      months[key] = { allN: r.all.n, allK: r.all.k, allS: r.all.s, discN: r.disc.n, discK: r.disc.k, discS: r.disc.s, kakeN: r.kake.n, kakeK: r.kake.k, kakeS: r.kake.s };
      await new Promise((z) => setTimeout(z, 150));
    }
    out[cd] = { months, collectedAt: new Date().toISOString() };
    if (!ok) failed.push(cd);
    const t = Object.values(months).reduce((a, x) => ({ dN: a.dN + x.discN, dS: a.dS + x.discS, kN: a.kN + x.kakeN, kS: a.kS + x.kakeS }), { dN: 0, dS: 0, kN: 0, kS: 0 });
    console.log(`${cd}: 値引 ${t.dN}件 ¥${t.dS.toLocaleString()} ／ 売掛(ネット予約等) ${t.kN}件 ¥${t.kS.toLocaleString()}`);
    save(out);
  }
  await b.close();
  const n = save(out);
  console.log("書き出し:", OUT, "全", n, "店" + (failed.length ? ` ／ 一部失敗: ${failed.join(",")}` : ""));
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

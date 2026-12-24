// Infomart（BtoBプラットフォーム 受発注）仕入データ収集の土台。
// ※Infomartは画面ログイン型（Cookieセッション／Wicket・ASPのHTML）。固定トークンAPIは無い。
// 認証情報は環境変数 INFOMART_ID / INFOMART_PW から読む（FWの FWID/FWPW と同じ方式）。
// 環境変数は新しいセッションから反映されるため、登録後に新セッションで実行すること。
//
// ログインフローは実画面で確認済み（2026-12：www.infomart.co.jp のログイン画面）：
//   ログインページ : https://www.infomart.co.jp/scripts/logon.asp?CS=1
//   ID入力  : input[name="UID"]
//   PW入力  : input[name="PWD"]
//   ログイン: input[name="Logon"]（画像ボタン）→ POST /scripts/logon_check.asp（隠しフィールドはフォームが自動送信）
//   受発注本体ホスト : www2.infomart.co.jp（Cookieセッションを共有）
//
// 取得対象（HAR解析で判明した契約。HTMLフォーム→HTML表／CSV一括DL。JSON APIは無い）：
//   (ア) 取引伝票一覧      GET/POST /employment/trade_search.page
//          期間 f_date/t_date、取引先 customer_code_from/to、金額 amount_from/to、店舗 mcd、明細 details
//          表の列: 対象日付/年月日/状態/支払方法/取引金額/取引区分/取引先コード/取引先/納品場所/店舗・部門
//   (イ) 商品別金額表      GET/POST /employment/analysis/trade_money_prod.page  ★実原価×品目の本命
//          期間 f_date/t_date、取引先 customer_code_from/to、商品 item_name/item_spec、分類 food_cat_code、金額 Money_from/to、店舗 mcd、単価 unit_price
//          表の列: 出力基準/伝票日付/取引先コード/取引先/商品名/取引金額/商品分類/支払方法/店舗・部門
//   (ウ) 受領リスト(納品)  GET/POST /trade/receipt_all.page（f_date/t_date, tid 複数可, customername, delivery_id）
//   (エ) 取引CSV一括DL     GET /trade/download.pagex（downloadPattern1_f_date/t_date, downloadPattern1_mcd, dlSet_ptn1=レイアウト, exe_mode）★自動取得の最適口
//          ※運用・分析帳票は非同期バッチ（/employment/task/task_batch.page→bat_detail.page→task_preview.page）＝依頼→生成待ち→受信のポーリングが必要
//   店舗切替（必要時）    /buyer/group/index.pagex（グループ→店舗ログイン）
//
// 使い方（新セッションで資格情報が入ってから）:
//   INFOMART_ID=.. INFOMART_PW=.. PW_MODULE=/abs/playwright node store-portal/scripts/fw-infomart.mjs --probe
//   （--probe はログイン疎通と受発注トップ到達の確認のみ。収集本体は実データを見て実装する）
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");

const ID = process.env.INFOMART_ID, PW = process.env.INFOMART_PW;
if (!ID || !PW) { console.error("INFOMART_ID / INFOMART_PW を環境変数で指定してください（新セッションで反映）"); process.exit(1); }

async function login(p) {
  await p.goto("https://www.infomart.co.jp/scripts/logon.asp?CS=1", { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForTimeout(1500);
  await p.locator('input[name="UID"]').first().fill(ID);
  await p.locator('input[name="PWD"]').first().fill(PW);
  await p.locator('input[name="Logon"]').first().click({ force: true });
  await p.waitForTimeout(6000);
  // ログイン成否：ログインフォームが消えていれば成功とみなす
  const stillLogin = await p.locator('input[name="PWD"]').count();
  return stillLogin === 0;
}

(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const ok = await login(p);
  if (!ok) { console.error("LOGIN FAILED（ID/PWまたは追加認証を確認）"); await b.close(); process.exit(1); }
  console.log("LOGIN OK");
  // 受発注本体へ到達できるか確認
  try {
    await p.goto("https://www2.infomart.co.jp/employment/index.page", { waitUntil: "domcontentloaded", timeout: 40000 });
    await p.waitForTimeout(2500);
    console.log("受発注トップ到達:", p.url(), "| title:", await p.title());
  } catch (e) { console.log("受発注トップ到達エラー:", String(e).slice(0, 120)); }

  // TODO（新セッションで実データを見て実装）:
  //  1. 必要なら /buyer/group/index.pagex で対象店舗（すさび湯等）に切替
  //  2. (イ) trade_money_prod.page に期間・店舗を入れてフォームPOST → HTML表をパースし 品目×取引金額 を集計
  //     もしくは (エ) /trade/download.pagex でCSV依頼 → 非同期バッチ受信 → CSVパース
  //  3. 店舗×商品分類の実仕入額を集計し lib/infomartData.json へ（個人情報・取引先個別名は保存しない方針を踏襲）
  //  4. アプリ側で FW理論原価（menuCost/abcReal）と突き合わせ「実原価 vs 理論原価（棚卸ロス・歩留まり）」を可視化
  await b.close();
})().catch((e) => { console.error("FATAL", String(e).slice(0, 200)); process.exit(1); });

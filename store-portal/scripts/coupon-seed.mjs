// 媒体クーポン(CouponPromo)のシードを lib/couponData.ts に生成する。
// 店名・cd・客単価(税込) は ABC_STORES / fwSnapshots から取得。
// クーポン/宴会の打ち出し文は初期は空（本部が手編集、または調査結果を後から流し込む）。
// クーポン利用件数(counts) は全月0で初期化（本部が月ごとに手入力）。
import { readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
const __dirname = dirname(fileURLToPath(import.meta.url));

const abc = JSON.parse(readFileSync(resolve(__dirname, "../lib/abcReal.ts"), "utf8").match(/ABC_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const fw = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
let snap = {}; try { snap = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwSnapshots.json"), "utf8")); } catch {}
const norm = (s) => s.replace(/[\s　]/g, "");
const cdByNorm = Object.fromEntries(fw.map((s) => [norm(s.name), s.cd]));

const MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
// クーポン利用件数（実データ）: scripts/coupon-counts-import.mjs がCSVから書き出す cd→{YYYY-MM:件数}。
// 無ければ全月0。各媒体管理画面の件数を入れると「件数×客単価＝クーポン関与売上」が実データ化。
let COUNTS = {};
try { COUNTS = JSON.parse(readFileSync(resolve(__dirname, "coupon_counts.json"), "utf8")); } catch {}
const countsFor = (cd) => Object.fromEntries(MONTHS.map((m) => [m, (COUNTS[cd] && COUNTS[cd][m]) || 0]));

// 実地調査結果: 実ページで確認できた found:true のみ流し込む（捏造防止・未確認は空欄で本部が手編集）。
//  - coupon_research.json … 食べログ/ぐるなび/HPG/Google＋宴会(ぐるなび)の初回調査
//  - hpg_research.json   … ホットペッパーグルメ特化の追い直し（strJ店舗ページ・クーポン＋コース）
let research = {}, hpg = {}, manual = {};
try {
  const arr = JSON.parse(readFileSync(resolve(__dirname, "coupon_research.json"), "utf8"));
  research = Object.fromEntries(arr.map((r) => [r.cd, r]));
} catch { /* 無ければ空 */ }
try {
  const arr = JSON.parse(readFileSync(resolve(__dirname, "hpg_research.json"), "utf8"));
  hpg = Object.fromEntries(arr.map((r) => [r.cd, r]));
} catch { /* 無ければ空 */ }
// 手動補完（人手で確認した実データ。自動調査より優先。coupon_manual.json）
try {
  const arr = JSON.parse(readFileSync(resolve(__dirname, "coupon_manual.json"), "utf8"));
  manual = Object.fromEntries(arr.map((r) => [r.cd, r]));
} catch { /* 無ければ空 */ }

const RESEARCH_DATE = "2026-12-03";
function fromResearch(cd) {
  const r = research[cd] || {};
  const m = r.media || {};
  const h = (hpg[cd] && hpg[cd].hotpepper) || {};
  const pick = (k) => (m[k] && m[k].found ? m[k].coupon : "");
  // ホットペッパー: HPG特化調査を優先、無ければ初回調査のHPG
  const hotpepper = (h.found && h.coupon) ? h.coupon : pick("hotpepper");
  // 宴会: ぐるなび(初回・料金記載が厚い)を優先、無ければHPGコース
  const enkaiPlan = (r.enkai && r.enkai.found && r.enkai.plan) ? r.enkai.plan : ((h.found && h.course) ? h.course : "");
  const urls = [];
  for (const k of ["tabelog", "gnavi", "google"]) if (m[k] && m[k].found && m[k].source_url) urls.push(m[k].source_url);
  if (h.found && h.source_url) urls.push(h.source_url);
  else if (m.hotpepper && m.hotpepper.found && m.hotpepper.source_url) urls.push(m.hotpepper.source_url);
  if (r.enkai && r.enkai.found && r.enkai.source_url) urls.push(r.enkai.source_url);
  let tabelog = pick("tabelog"), gnavi = pick("gnavi"), google = pick("google");
  let hp = hotpepper, en = enkaiPlan;
  let srcList = [...urls];
  // 手動補完（最優先・非空のみ上書き）
  const mn = manual[cd];
  if (mn) {
    if (mn.tabelog) tabelog = mn.tabelog;
    if (mn.gnavi) gnavi = mn.gnavi;
    if (mn.hotpepper) hp = mn.hotpepper;
    if (mn.google) google = mn.google;
    if (mn.enkaiPlan) en = mn.enkaiPlan;
    if (mn.sources) srcList = [mn.sources]; // 手動補完がある店は出典も手動を正とする
  }
  const any = tabelog || gnavi || hp || google || en;
  return {
    tabelog, gnavi, hotpepper: hp, google,
    enkaiPlan: en, sources: [...new Set(srcList)].join(" / "), updatedAt: any ? RESEARCH_DATE : "",
  };
}

const seed = abc.map((store) => {
  const cd = cdByNorm[norm(store)] || "";
  const kt = snap[cd]?.kyakutanka || 0;
  const r = fromResearch(cd);
  return {
    id: cd || store, cd, store, kyakutanka: kt,
    tabelog: r.tabelog, gnavi: r.gnavi, hotpepper: r.hotpepper, google: r.google,
    enkaiPlan: r.enkaiPlan, sources: r.sources,
    counts: countsFor(cd), updatedAt: r.updatedAt,
  };
});

const header =
  "// 自動生成: 媒体クーポン(CouponPromo)シード。scripts/coupon-seed.mjs で生成。\n" +
  "// 店名・cd・客単価(税込=FW期間平均)入り。打ち出し文は本部が手編集、counts(月別クーポン利用件数)も手入力。\n" +
  "// 宴会関与売上はこの表に持たず、ABC分析(abcReal)の宴会・コース＋飲み放題売上を画面側で月別に参照する。\n" +
  'import type { CouponPromo } from "./types";\n\n' +
  "export const COUPON_MONTHS: string[] = " + JSON.stringify(MONTHS) + ";\n\n" +
  "export const COUPON_PROMO_SEED: CouponPromo[] = " + JSON.stringify(seed, null, 1) + ";\n";
writeFileSync(resolve(__dirname, "../lib/couponData.ts"), header);
console.log("couponData.ts 生成:", seed.length, "店");

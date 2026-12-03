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
const zeroCounts = () => Object.fromEntries(MONTHS.map((m) => [m, 0]));

// 実地調査結果（scripts/coupon_research.json）: 実ページで確認できた found:true のみ流し込む。
// 捏造防止のため、found:false の媒体は空欄のまま（本部が手編集）。
let research = {};
try {
  const arr = JSON.parse(readFileSync(resolve(__dirname, "coupon_research.json"), "utf8"));
  research = Object.fromEntries(arr.map((r) => [r.cd, r]));
} catch { /* 調査ファイルが無ければ全店空欄 */ }

const RESEARCH_DATE = "2026-12-03";
function fromResearch(cd) {
  const r = research[cd];
  const blank = { tabelog: "", gnavi: "", hotpepper: "", google: "", enkaiPlan: "", sources: "", updatedAt: "" };
  if (!r) return blank;
  const m = r.media || {};
  const pick = (k) => (m[k] && m[k].found ? m[k].coupon : "");
  const urls = [];
  for (const k of ["tabelog", "gnavi", "hotpepper", "google"]) if (m[k] && m[k].found && m[k].source_url) urls.push(m[k].source_url);
  const enkaiPlan = r.enkai && r.enkai.found ? r.enkai.plan : "";
  if (r.enkai && r.enkai.found && r.enkai.source_url) urls.push(r.enkai.source_url);
  const any = pick("tabelog") || pick("gnavi") || pick("hotpepper") || pick("google") || enkaiPlan;
  return {
    tabelog: pick("tabelog"), gnavi: pick("gnavi"), hotpepper: pick("hotpepper"), google: pick("google"),
    enkaiPlan, sources: [...new Set(urls)].join(" / "), updatedAt: any ? RESEARCH_DATE : "",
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
    counts: zeroCounts(), updatedAt: r.updatedAt,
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

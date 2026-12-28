// Resty 予約一覧JSON → PII除去の集計データ（lib/restyData.json）コンバータ。
// 入力: 04_システム・自動化/取得データ/レスティ予約一覧/resty_reservations_YYYYMMDD.json
//   （Google Drive から取得したファイル。顧客の氏名・電話・メモ等の個人情報を含む）
// 出力: store-portal/lib/restyData.json（店舗×日付の集計のみ。氏名/電話/メモは一切書き出さない）
//
// 使い方:
//   node store-portal/scripts/resty-aggregate.mjs <input1.json> [input2.json ...]
//   （当日分・明日分など複数渡すと日付ごとにまとめる）
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "../lib/restyData.json");

const inputs = process.argv.slice(2);
if (!inputs.length) { console.error("入力JSONを1つ以上指定してください"); process.exit(1); }

// 時刻→帯（FWの bands と同じ区分）
const band = (h) => (h >= 10 && h <= 13 ? "lunch" : h >= 14 && h <= 16 ? "idle" : h >= 17 && h <= 21 ? "dinner" : "late");
// create_by → 予約経路（個人情報ではないカテゴリ値）
const CH = { system: "net", operator: "staff", customer: "self" };

const byDate = {}; // date -> { date, capturedAt, stores: {name->agg} }

for (const inp of inputs) {
  let raw;
  try { raw = JSON.parse(readFileSync(inp, "utf8")); }
  catch (e) { console.error(`読み込み失敗: ${inp}: ${String(e).slice(0, 80)}`); continue; }
  for (const [name, s] of Object.entries(raw)) {
    const date = s.date || "unknown";
    const d = (byDate[date] ||= { date, capturedAt: s.ts || null, stores: {} });
    if (s.ts && (!d.capturedAt || s.ts > d.capturedAt)) d.capturedAt = s.ts;
    const a = (d.stores[name] ||= {
      name, shopId: String(s.shop_id ?? ""),
      resCount: 0, covers: 0, children: 0, parties: 0, partySum: 0,
      stayN: 0, staySum: 0,
      bands: { lunch: 0, idle: 0, dinner: 0, late: 0 },      // 組数（来店時刻帯）
      bandCovers: { lunch: 0, idle: 0, dinner: 0, late: 0 }, // 人数
      byHour: {},                                            // "HH" -> { res, covers }
      channel: { net: 0, staff: 0, self: 0, other: 0 },      // 予約経路（組数）
    });
    for (const r of s.res || []) {
      // 取消等はスキップ（reservation_status が空=有効。将来ステータスが入る場合に備え除外）
      const st = String(r.reservation_status || "");
      if (st && /cancel|取消|キャンセル/i.test(st)) continue;
      const hc = +r.headcount || 0;
      const ch = +(r.number_of_children || 0);
      a.resCount++; a.covers += hc; a.children += ch;
      if (hc > 0) { a.parties++; a.partySum += hc; }
      if (r.stay_time != null && +r.stay_time > 0) { a.stayN++; a.staySum += +r.stay_time; }
      const t = String(r.time || "");
      const m = t.match(/^(\d{1,2}):/);
      if (m) {
        const h = +m[1];
        const hh = String(h).padStart(2, "0");
        (a.byHour[hh] ||= { res: 0, covers: 0 });
        a.byHour[hh].res++; a.byHour[hh].covers += hc;
        const bd = band(h);
        a.bands[bd]++; a.bandCovers[bd] += hc;
      }
      const cat = CH[String(r.create_by || "")] || "other";
      a.channel[cat]++;
    }
  }
}

// 丸め・派生指標
const dates = Object.values(byDate).sort((x, y) => x.date.localeCompare(y.date));
const out = {
  collectedAt: new Date().toISOString(),
  source: "Resty 予約一覧（レスティ）／個人情報除去の集計",
  dates: dates.map((d) => {
    const stores = Object.values(d.stores).map((a) => ({
      name: a.name, shopId: a.shopId,
      resCount: a.resCount, covers: a.covers, children: a.children,
      avgParty: a.parties > 0 ? Math.round((a.partySum / a.parties) * 10) / 10 : 0,
      avgStay: a.stayN > 0 ? Math.round(a.staySum / a.stayN) : 0,
      bands: a.bands, bandCovers: a.bandCovers,
      byHour: a.byHour, channel: a.channel,
    })).sort((p, q) => q.covers - p.covers);
    const sum = (f) => stores.reduce((s, x) => s + f(x), 0);
    return {
      date: d.date, capturedAt: d.capturedAt,
      stores,
      totals: {
        stores: stores.length,
        resCount: sum((x) => x.resCount),
        covers: sum((x) => x.covers),
        children: sum((x) => x.children),
        net: sum((x) => x.channel.net), staff: sum((x) => x.channel.staff),
        self: sum((x) => x.channel.self), other: sum((x) => x.channel.other),
        bandCovers: {
          lunch: sum((x) => x.bandCovers.lunch), idle: sum((x) => x.bandCovers.idle),
          dinner: sum((x) => x.bandCovers.dinner), late: sum((x) => x.bandCovers.late),
        },
      },
    };
  }),
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 0));
for (const d of out.dates) console.log(`${d.date}: ${d.totals.stores}店 予約${d.totals.resCount}組 ${d.totals.covers}名（net${d.totals.net}/staff${d.totals.staff}/self${d.totals.self}）`);
console.log("書き出し:", OUT);

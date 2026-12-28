// 戦略商品（重点商品）の店舗比較（FW#58）。menuFullData（全23店・全メニュー出数）から
// 多店舗共通の看板料理を抽出し、店ごとの浸透度を比較して横展開余地を示す。
// ドリンク・お通し等は戦略商品から除外。全メニューなので導入/未導入を正確に判定。
import RAW from "./menuFullData.json";

type Menu = { nm: string; q: number; net: number; genka: number };
type MStore = { name: string; menus: Menu[] };
const DATA = RAW as unknown as { period: string; stores: Record<string, MStore> };
export const SI_PERIOD = DATA.period ?? "";

const DRINK = /ビール|ハイボール|サワー|酎ハイ|ウーロン|烏龍|お冷|緑茶|ほうじ茶|ジンジャー|コーラ|レモンサワー|ハイ$|茶ハイ|あがり|ドリンク|日本酒|焼酎|ワイン|梅酒|カクテル|ソフトドリンク|飲み放題|放題|グラス|ボトル|ロック|水割り|お湯割り|ソーダ|酎$|泡盛|マッコリ|ノンアル|ジュース|シャンディ|ジャスミン|オペレーター|カシス|カルピス|オレンジ|アップル|グレープ|パイン|マンゴー|ピーチ|ライチ|メロン|ラムネ|スカッシュ|フロート|ミルク|コーヒー|カフェ|ラテ|エスプレッソ|紅茶|ティー|チャイ|青汁|甘酒|モヒート|カンパリ|ジントニック|スクリュー|ファジー|ソルティ|サングリア|ハイサワー|冷酒|熱燗|日本茶|煎茶|玄米茶|トニック|ウォッカ|テキーラ|ウイスキー|バーボン|オールフリー|キティ|ドライゼロ|ノンアルコール|フリー$|ハイ　|生中|生小|中ジョッキ|大ジョッキ|レッドアイ|トマト|ビア|ラッシー|スプモーニ|キール|ベリーニ|ブルドッグ|スクリュ/;
const OTOSHI = /お通し|付出|ガリ|天つゆ|お茶$|チャージ|席料|お新香|おしぼり|取り皿|お椀/;
const isStrategic = (nm: string) => !!nm && !DRINK.test(nm) && !OTOSHI.test(nm);
const norm = (nm: string) => nm.trim().replace(/\s+\d+$/, "");
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const storeTotalQ: Record<string, number> = {};
for (const [cd, s] of Object.entries(DATA.stores)) storeTotalQ[cd] = s.menus.reduce((t, m) => t + m.q, 0);

export type SiStore = { cd: string; name: string; q: number; share: number; state: "strong" | "weak" | "absent" };
export type StrategicItem = {
  name: string; stores: number; totalStores: number; totalQ: number; gari: number;
  medShare: number; carriers: SiStore[]; targets: SiStore[];
};

export function buildStrategicItems(topN = 12): StrategicItem[] {
  const cds = Object.keys(DATA.stores);
  const byItem: Record<string, { gari: number; perStore: Record<string, number> }> = {};
  for (const cd of cds) for (const m of DATA.stores[cd].menus) {
    if (!isStrategic(m.nm)) continue;
    const k = norm(m.nm); if (!k) continue;
    (byItem[k] ||= { gari: 0, perStore: {} });
    byItem[k].gari += (m.net - m.genka);
    byItem[k].perStore[cd] = (byItem[k].perStore[cd] || 0) + m.q;
  }
  const items = Object.entries(byItem)
    .filter(([, v]) => Object.keys(v.perStore).length >= 8 && v.gari > 0) // 8店以上導入＝共通看板
    .sort((a, b) => b[1].gari - a[1].gari).slice(0, topN);

  return items.map(([name, v]) => {
    const shares: Record<string, number> = {};
    for (const cd of Object.keys(v.perStore)) shares[cd] = storeTotalQ[cd] > 0 ? v.perStore[cd] / storeTotalQ[cd] : 0;
    const med = median(Object.values(shares));
    const carrierSet = new Set(Object.keys(v.perStore));
    const carriers: SiStore[] = [...carrierSet]
      .map((cd) => ({ cd, name: DATA.stores[cd].name, q: v.perStore[cd], share: shares[cd], state: (shares[cd] >= med ? "strong" : "weak") as "strong" | "weak" }))
      .sort((a, b) => b.share - a.share);
    const weak = carriers.filter((c) => c.share < med * 0.6);
    const absent: SiStore[] = cds.filter((cd) => !carrierSet.has(cd)).map((cd) => ({ cd, name: DATA.stores[cd].name, q: 0, share: 0, state: "absent" as const }));
    const totalQ = Object.values(v.perStore).reduce((a, b) => a + b, 0);
    return { name, stores: carrierSet.size, totalStores: cds.length, totalQ, gari: v.gari, medShare: med, carriers, targets: [...weak, ...absent] };
  });
}

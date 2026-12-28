// 打ち手レコメンド（Next Best Action）：既存分析の各シグナルを店別に統合し、
// 優先度付きの推奨アクションを生成する。
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { computeYoyRows } from "@/lib/yoyBreak";
import { buildSuggestions } from "@/lib/heatmap";
import { computeCatMix, type CmStore } from "@/lib/catmix";

export type RecoType = "decline" | "tanka" | "kyaku" | "cost" | "weekday" | "category";
export type Reco = {
  cd: string; name: string; ini: boolean;
  type: RecoType; title: string; reason: string; action: string;
  priority: number; // 0-100
  tag: string; // 短ラベル
};

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const nm = (s: string) => s.replace(/[\s　]/g, " ");

export function buildRecommendations(): Reco[] {
  const yoyByCd = Object.fromEntries(computeYoyRows({ activeOnly: true }).map((r) => [r.cd, r]));
  const suggByCd = Object.fromEntries(buildSuggestions().map((s) => [s.cd, s]));
  const catByCd: Record<string, CmStore> = Object.fromEntries(computeCatMix().filter((c) => c.cd).map((c) => [c.cd as string, c]));
  const out: Reco[] = [];

  for (const cd of Object.keys(FW_SNAPSHOTS)) {
    const s = FW_SNAPSHOTS[cd];
    const st = FW_STORE_BY_CD[cd];
    if (!st || s.salesTaxIncl < 3e7) continue; // 稼働店のみ
    const name = st.name, ini = st.ini;
    const yoy = yoyByCd[cd], sg = suggByCd[cd], ct = catByCd[cd];
    const sizeW = Math.min(1.3, Math.max(0.7, s.salesTaxIncl / 1.5e8)); // 規模で軽く重み付け

    // ① 売上前年割れ（集客）
    if (s.yoySales != null && s.yoySales < 100) {
      const gap = 100 - s.yoySales;
      out.push({ cd, name, ini, type: "decline", tag: "前年割れ", title: "売上が前年割れ", reason: `売上前年比 ${s.yoySales.toFixed(1)}%（客数 ${s.yoyKyaku != null ? s.yoyKyaku.toFixed(0) + "%" : "—"}）`, action: "集客販促・予約導線を強化（媒体クーポン／曜日限定）", priority: Math.min(100, Math.round((45 + gap * 1.6) * sizeW)) });
    }
    // ② 客単価要因マイナス（単価）
    if (yoy && yoy.tFactor < -3e6) {
      out.push({ cd, name, ini, type: "tanka", tag: "単価低下", title: "客単価の低下が売上を圧迫", reason: `客単価要因 ${yen(yoy.tFactor)}（前年差への寄与）`, action: "高単価メニュー・セット・コース誘導で客単価を回復", priority: Math.min(100, Math.round((50 + Math.abs(yoy.tFactor) / 2e6) * sizeW)) });
    }
    // ③ 客数要因マイナス（集客）
    if (yoy && yoy.kFactor < -3e6) {
      out.push({ cd, name, ini, type: "kyaku", tag: "客数減", title: "客数減が売上を圧迫", reason: `客数要因 ${yen(yoy.kFactor)}（前年差への寄与）`, action: "新規集客（媒体露出・紹介）＋再来施策（次回クーポン）", priority: Math.min(100, Math.round((50 + Math.abs(yoy.kFactor) / 2e6) * sizeW)) });
    }
    // ④ 弱い曜日（曜日クーポン）
    if (sg && sg.ratio <= 0.82) {
      const w = sg.worstJp ?? "";
      out.push({ cd, name, ini, type: "weekday", tag: `${w}曜弱`, title: `${w}曜が弱い`, reason: `${w}曜の1日平均売上が店平均比 ${Math.round(sg.ratio * 100)}%`, action: `${w}曜限定クーポン／予約特典で底上げ`, priority: Math.min(100, Math.round((40 + (0.9 - sg.ratio) * 180) * sizeW)) });
    }
    // ⑤ 原価率が高い（原価改善）
    if (s.costRate >= 33) {
      out.push({ cd, name, ini, type: "cost", tag: "原価高", title: "原価率が高い", reason: `原価率 ${s.costRate.toFixed(1)}%`, action: "原価率の高いカテゴリの見直し・ポーション/仕入最適化", priority: Math.min(100, Math.round((40 + (s.costRate - 33) * 5) * sizeW)) });
    }
    // ⑥ 高粗利カテゴリの余地（宴会・飲み放題が薄い）
    if (ct) {
      const hi = ct.share.enkai + ct.share.nomihodai;
      if (hi < 4 && ct.nonAlaShare < 10) {
        out.push({ cd, name, ini, type: "category", tag: "高粗利余地", title: "高粗利カテゴリの構成が薄い", reason: `宴会 ${ct.share.enkai.toFixed(0)}%・飲み放題 ${ct.share.nomihodai.toFixed(0)}%（高粗利）`, action: "宴会コース・飲み放題プランを強化し粗利率を改善", priority: Math.min(100, Math.round((38 + (4 - hi) * 6) * sizeW)) });
      }
    }
  }
  return out.sort((a, b) => b.priority - a.priority);
}

export const RECO_TYPE_LABEL: Record<RecoType, string> = { decline: "前年割れ", tanka: "客単価", kyaku: "客数", cost: "原価率", weekday: "曜日", category: "カテゴリ" };
export { nm as recoNm };

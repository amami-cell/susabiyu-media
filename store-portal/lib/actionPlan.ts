// 本部 実行プラン。全社ポテンシャル統合（potentialHub）の店舗×レバーを個別アクションに展開し、
// 金額×確度で優先順位づけ。各アクションはタスク化できる（店長への割り当て）。
import { buildPotentialHub } from "./potentialHub";

export type ActionItem = {
  id: string; cd: string; store: string;
  lever: "cost" | "disc" | "priceUp" | "weekday" | "enkai";
  leverLabel: string; amount: number; kind: "粗利" | "売上"; conf: "高" | "中";
  page: string; score: number; title: string;
};

const LEVERS: { key: ActionItem["lever"]; label: string; kind: "粗利" | "売上"; conf: "高" | "中"; page: string; w: number; action: string }[] = [
  { key: "cost", label: "原価率改善", kind: "粗利", conf: "高", page: "catcostmatrix", w: 1.0, action: "原価率をベスト25%水準へ（仕入・歩留・レシピ点検）" },
  { key: "disc", label: "値引き率改善", kind: "粗利", conf: "高", page: "discountloss", w: 1.0, action: "値引き率をベスト25%水準へ（原資・スタッフ割引点検）" },
  { key: "priceUp", label: "値ごろ帯 値上げ", kind: "粗利", conf: "中", page: "pricerollup", w: 0.8, action: "値ごろ帯を+¥50（弾力性低・受容性高）" },
  { key: "enkai", label: "宴会 強化", kind: "売上", conf: "中", page: "enkaipotential", w: 0.7, action: "宴会構成比を業態中央値へ（送客・プラン強化）" },
  { key: "weekday", label: "弱曜日 底上げ", kind: "売上", conf: "中", page: "weekdayuplift", w: 0.7, action: "弱い曜日を店平均へ（平日クーポン・予約導線）" },
];

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

export type ActionPlanResult = { items: ActionItem[]; total: number };

let _cache: ActionPlanResult | null = null;

export function buildActionPlan(minAmount = 2e6): ActionPlanResult {
  if (_cache) return _cache;
  const hub = buildPotentialHub();
  const items: ActionItem[] = [];
  for (const r of hub.rows) {
    for (const L of LEVERS) {
      const amount = (r as unknown as Record<string, number>)[L.key] ?? 0;
      if (amount < minAmount) continue;
      items.push({
        id: `plan-${L.key}-${r.cd}`, cd: r.cd, store: r.name, lever: L.key, leverLabel: L.label,
        amount, kind: L.kind, conf: L.conf, page: L.page, score: amount * L.w,
        title: `【${r.name}】${L.label} 余地${man(amount)}：${L.action}`,
      });
    }
  }
  items.sort((a, b) => b.score - a.score);
  _cache = { items, total: items.reduce((s, x) => s + x.amount, 0) };
  return _cache;
}

// 成功施策の横展開：好調店（お手本）を、同じカテゴリ型の弱点店へ展開提案する。
import { computeCatMix, type CmType } from "@/lib/catmix";
import { computeScorecard, composite, strengthWeak, SC_METRIC_BY, type ScMetricKey } from "@/lib/scorecard";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";

const SC_KEYS: ScMetricKey[] = ["sales", "yoyS", "yoyK", "cost", "tanka"];

// 型ごとの「勝ち筋」と展開アクション
const TYPE_PLAYBOOK: Partial<Record<CmType, { angle: string; action: string }>> = {
  "宴会型": { angle: "宴会コース・大人数プラン・飲み放題の訴求", action: "宴会コース／飲み放題プランを媒体で訴求（予約導線強化）" },
  "飲み放題型": { angle: "飲み放題プランの拡充・時間帯/曜日クーポン", action: "飲み放題プランの拡充＋閑散帯・曜日クーポン" },
  "ランチ強化型": { angle: "ランチメニュー・平日ランチ集客", action: "ランチメニュー強化＋平日ランチ集客施策" },
  "食べ放題型": { angle: "食べ放題コース・時間制プランの訴求", action: "食べ放題コース／時間制プランを訴求" },
};
export const CROSS_TYPES = Object.keys(TYPE_PLAYBOOK) as CmType[];

export type Target = { cd: string; name: string; comp: number; yoyS: number | null; reason: string };
export type DeployGroup = {
  type: CmType; angle: string; action: string;
  model: { cd: string; name: string; comp: number; strength: string } | null;
  targets: Target[];
};

export function buildCrossDeploy(): DeployGroup[] {
  const cat = computeCatMix().filter((c) => c.cd);
  const scByCd = Object.fromEntries(computeScorecard().map((r) => [r.cd, { comp: composite(r, SC_KEYS), sw: strengthWeak(r, SC_KEYS), row: r }]));
  const out: DeployGroup[] = [];

  for (const type of CROSS_TYPES) {
    const pb = TYPE_PLAYBOOK[type]!;
    const members = cat.filter((c) => c.type === type && c.cd).map((c) => {
      const cd = c.cd as string; const sc = scByCd[cd]; const snap = FW_SNAPSHOTS[cd];
      return { cd, name: c.name, comp: sc?.comp ?? 50, sw: sc?.sw ?? null, yoyS: snap?.yoySales ?? null };
    });
    if (members.length < 2) continue;
    const sorted = [...members].sort((a, b) => b.comp - a.comp);
    const top = sorted[0];
    const model = { cd: top.cd, name: top.name, comp: top.comp, strength: top.sw ? `${SC_METRIC_BY[top.sw.best].short}が強い（偏差値${top.comp.toFixed(0)}）` : `偏差値${top.comp.toFixed(0)}` };
    const targets: Target[] = sorted.slice(1)
      .filter((m) => m.comp < top.comp - 2 || (m.yoyS != null && m.yoyS < 100))
      .map((m) => ({
        cd: m.cd, name: m.name, comp: m.comp, yoyS: m.yoyS,
        reason: m.yoyS != null && m.yoyS < 100 ? `前年比 ${m.yoyS.toFixed(0)}%・偏差値 ${m.comp.toFixed(0)}` : `偏差値 ${m.comp.toFixed(0)}（お手本比 ${(m.comp - top.comp).toFixed(0)}）`,
      }));
    if (targets.length) out.push({ type, angle: pb.angle, action: pb.action, model, targets });
  }
  return out;
}

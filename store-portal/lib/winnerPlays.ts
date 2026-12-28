// 着地トップ店の勝ち筋 → 横展開。
// 着地見込みの前年比が高い店（＝今伸びている勝ち筋店）を抽出し、
// 伸びの源泉（時間帯・曜日・媒体クーポン）を特定して、同カテゴリ型で
// その次元が弱い店へ展開提案する。
import { FC_STORES, fcMain, weekdayBreakdown } from "./forecast";
import { bandForecast, hasBandData } from "./forecastBand";
import { promoForecast } from "./forecastPromo";
import { computeCatMix, type CmType } from "./catmix";

export const WINNER_YOY = 105; // 着地前年比 これ以上を勝ち筋店とする

export type PlayTag = { kind: "overall" | "band" | "dow" | "media"; label: string };
export type WinTarget = { cd: string; name: string; detail: string };
export type Primary = { kind: "band" | "dow" | "media"; key: string; label: string; action: string };
export type WinnerPlay = {
  cd: string; name: string; type: CmType | "";
  fcNet: number; yoyPct: number;
  tags: PlayTag[];
  primary: Primary;
  targets: WinTarget[];
};

export function buildWinnerPlays(): WinnerPlay[] {
  const typeByCd: Record<string, CmType> = {};
  for (const c of computeCatMix()) if (c.cd) typeByCd[c.cd] = c.type;
  const isWinner = (cd: string) => {
    const f = FC_STORES.find((x) => x.cd === cd);
    return !!f && f.hasPrev && f.yoyPct != null && f.yoyPct >= WINNER_YOY;
  };

  const winners = FC_STORES
    .filter((f) => f.hasPrev && f.yoyPct != null && f.yoyPct >= WINNER_YOY)
    .sort((a, b) => (b.yoyPct as number) - (a.yoyPct as number));

  const plays: WinnerPlay[] = [];
  for (const w of winners) {
    const wType = typeByCd[w.cd];
    if (!wType) continue; // 型が特定できない店はスキップ
    const tags: PlayTag[] = [{ kind: "overall", label: `着地前年比 ${(w.yoyPct as number).toFixed(0)}%` }];

    // 時間帯の勝ち筋（構成比15%以上・前年比105%以上で最大）
    let bandWin: { key: string; label: string; range: string; yoy: number } | null = null;
    if (hasBandData(w.cd)) {
      const best = bandForecast(w.cd)
        .filter((b) => b.yoyPct != null && b.share >= 0.15 && (b.yoyPct as number) >= 105)
        .sort((a, b) => (b.yoyPct as number) - (a.yoyPct as number))[0];
      if (best) { bandWin = { key: best.key, label: best.label, range: best.range, yoy: best.yoyPct as number }; tags.push({ kind: "band", label: `${best.label}帯 +${((best.yoyPct as number) - 100).toFixed(0)}%` }); }
    }
    // 曜日の勝ち筋（2日以上・前年比110%以上で最大）
    const bestDow = weekdayBreakdown(w.cd)
      .filter((d) => d.days >= 2 && d.yoyPct != null && (d.yoyPct as number) >= 110)
      .sort((a, b) => (b.yoyPct as number) - (a.yoyPct as number))[0];
    let dowWin: { key: string; label: string; yoy: number } | null = null;
    if (bestDow) { dowWin = { key: String(bestDow.w), label: bestDow.label, yoy: bestDow.yoyPct as number }; tags.push({ kind: "dow", label: `${bestDow.label}曜 +${((bestDow.yoyPct as number) - 100).toFixed(0)}%` }); }
    // 媒体クーポンの勝ち筋（前年比130%以上かつ着地>0）
    const pr = promoForecast(w.cd);
    const mediaWin = !!(pr && pr.yoyMedia != null && pr.yoyMedia >= 130 && pr.landMedia > 0);
    if (mediaWin) tags.push({ kind: "media", label: `媒体クーポン ×${((pr!.yoyMedia as number) / 100).toFixed(1)}` });

    // 主軸候補（時間帯＞曜日＞媒体）。展開先が出る最初の次元を採用。
    const candidates: Primary[] = [];
    if (bandWin) candidates.push({ kind: "band", key: bandWin.key, label: `${bandWin.label}帯（${bandWin.range}）`, action: `${bandWin.label}帯の強化：${bandWin.label}向けメニュー・${bandWin.label}帯クーポンを媒体で訴求` });
    if (dowWin) candidates.push({ kind: "dow", key: dowWin.key, label: `${dowWin.label}曜`, action: `${dowWin.label}曜の集客施策：曜日限定クーポン・予約導線を強化` });
    if (mediaWin) candidates.push({ kind: "media", key: "media", label: "媒体クーポン", action: "媒体クーポンの活用拡大（食べログ/HP/ぐるなび等の掲載・クーポン発行）" });
    if (!candidates.length) continue;

    // 展開先＝同型・非勝ち筋・着地前年割れ（＜100%）の店。勝ち筋の次元でのその店の
    // 状況（前年比＝伸びしろ）を添える。前年割れが大きい順。
    // 次元の前年比（nullあり）。弱い（＜100）ほど伸びしろが大きい。
    const dimYoy = (cd: string, primary: Primary): number | null => {
      if (primary.kind === "band" && hasBandData(cd)) { const b = bandForecast(cd).find((x) => x.key === primary.key); return b && b.yoyPct != null ? (b.yoyPct as number) : null; }
      if (primary.kind === "dow") { const d = weekdayBreakdown(cd).find((x) => String(x.w) === primary.key); return d && d.yoyPct != null ? (d.yoyPct as number) : null; }
      if (primary.kind === "media") { const p = promoForecast(cd); if (!p) return null; return p.landMedia <= 0 ? 0 : (p.yoyMedia ?? null); }
      return null;
    };
    const targetsFor = (primary: Primary): WinTarget[] => {
      const out: { cd: string; name: string; detail: string; yoy: number; dgap: number }[] = [];
      for (const f of FC_STORES) {
        if (f.cd === w.cd || typeByCd[f.cd] !== wType || isWinner(f.cd)) continue;
        if (!(f.hasPrev && f.yoyPct != null && (f.yoyPct as number) < 100)) continue; // 着地が伸び悩み（前年割れ）の店のみ
        const dy = dimYoy(f.cd, primary);
        const weakDim = dy != null && dy < 100; // 勝ち筋の次元でも弱い＝伸びしろ
        let detail = `着地前年比 ${(f.yoyPct as number).toFixed(0)}%`;
        if (primary.kind === "media" && dy === 0) detail += "・媒体クーポン未活用";
        else if (weakDim) detail += `・${primary.label}も${(dy as number).toFixed(0)}%（伸びしろ）`;
        out.push({ cd: f.cd, name: f.name, detail, yoy: f.yoyPct as number, dgap: weakDim ? (dy as number) : 999 });
      }
      // 勝ち筋の次元でも弱い店を優先、次に着地前年比が低い順
      return out.sort((a, b) => a.dgap - b.dgap || a.yoy - b.yoy).slice(0, 6).map(({ cd, name, detail }) => ({ cd, name, detail }));
    };

    // 主軸は候補の優先順（時間帯＞曜日＞媒体）で先頭を採用。展開先は伸び悩み同型店。
    const primary = candidates[0];
    const targets = targetsFor(primary);
    if (!targets.length) continue;
    plays.push({ cd: w.cd, name: w.name, type: wType, fcNet: fcMain(w) ?? 0, yoyPct: w.yoyPct as number, tags, primary, targets });
  }
  return plays;
}

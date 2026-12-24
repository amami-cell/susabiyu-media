// 全店 最優先アクション一覧（実行ボード）：各診断を横断し、店ごとの「まずやる1つ」を金額・担当付きで優先順位化。
//   候補レバー：原価削減/人件費最適化/売上回復（統合利益リカバリー）＋販管費見直し（SGA診断）。
//   各店で最大金額のレバーを主アクションに採用。担当・根拠ページ・補足フラグ（実FL危険・原価急騰）を付与。
import { buildProfitRecovery } from "./profitRecovery";
import { buildSgaDiag } from "./sgaDiag";
import { buildRealFl } from "./realFl";
import { buildCostAlert } from "./costAlert";

export type AbLever = "原価" | "人件費" | "売上" | "販管費";
export type AbRow = {
  cd: string; name: string; ini: boolean;
  lever: AbLever; amount: number; owner: string; page: string; action: string;
  flags: string[];              // 補足（実FL65%超／原価急騰 等）
};
export type AbResult = {
  rows: AbRow[];                // 金額の大きい順
  totAmount: number;
  byLever: Record<AbLever, { count: number; amount: number }>;
};

const MAP: Record<AbLever, { owner: string; page: string; action: string }> = {
  "原価": { owner: "本部(仕入)＋店長", page: "purchasecost", action: "実原価率をベスト水準へ（仕入・歩留まり・メニュー）" },
  "人件費": { owner: "店長", page: "labor", action: "人件費率をベスト水準へ（時間帯シフト最適化）" },
  "売上": { owner: "店長", page: "recovery", action: "前年割れ分の売上回復（集客・客単価）" },
  "販管費": { owner: "本部", page: "sgadiag", action: "販管費の見直し（固定費・販促・本部費）" },
};

let _cache: AbResult | null = null;

export function buildActionBoard(): AbResult {
  if (_cache) return _cache;
  const pr = buildProfitRecovery();
  const sg = buildSgaDiag();
  const rf = buildRealFl();
  const ca = buildCostAlert();

  const sgaByCd: Record<string, number> = {};
  for (const s of sg.rows) if (s.deltaYen > 0) sgaByCd[s.cd] = s.deltaYen;
  const flHighByCd: Record<string, number> = {};
  for (const s of rf.rows) if (s.realFl >= 65) flHighByCd[s.cd] = s.realFl;
  const alertByCd: Record<string, number> = {};
  for (const s of ca.stores) if (s.months.some((m) => m.sev === "crit")) alertByCd[s.cd] = s.worstDev;

  const seen = new Set<string>();
  const rows: AbRow[] = [];

  // イニシエート店（リカバリー3レバー＋販管費）
  for (const p of pr.rows) {
    seen.add(p.cd);
    const cands: { lever: AbLever; amount: number }[] = [
      { lever: "原価", amount: p.costSave },
      { lever: "人件費", amount: p.laborSave },
      { lever: "売上", amount: p.salesSave },
      { lever: "販管費", amount: sgaByCd[p.cd] || 0 },
    ];
    cands.sort((a, b) => b.amount - a.amount);
    const top = cands[0];
    if (top.amount <= 0) continue;
    const flags: string[] = [];
    if (flHighByCd[p.cd]) flags.push(`実FL${flHighByCd[p.cd]}%`);
    if (alertByCd[p.cd]) flags.push(`原価急騰+${alertByCd[p.cd]}pt`);
    rows.push({ cd: p.cd, name: p.name, ini: p.ini, lever: top.lever, amount: top.amount, ...MAP[top.lever], flags });
  }

  // 非イニシ店（販管費のみ把握可能）
  for (const s of sg.rows) {
    if (seen.has(s.cd) || s.deltaYen <= 0) continue;
    rows.push({ cd: s.cd, name: s.name, ini: s.ini, lever: "販管費", amount: s.deltaYen, ...MAP["販管費"], flags: [] });
  }

  rows.sort((a, b) => b.amount - a.amount);
  const byLever = { "原価": { count: 0, amount: 0 }, "人件費": { count: 0, amount: 0 }, "売上": { count: 0, amount: 0 }, "販管費": { count: 0, amount: 0 } } as Record<AbLever, { count: number; amount: number }>;
  for (const r of rows) { byLever[r.lever].count++; byLever[r.lever].amount += r.amount; }
  _cache = { rows, totAmount: rows.reduce((a, r) => a + r.amount, 0), byLever };
  return _cache;
}

// 目標達成シミュレーター。着地予測（曜日補正）に対し、目標（前年×任意%）との不足額を
// 「あと何人の客数」「客単価を何%UP」で届くかに逆算。残り日数ベースの1日あたり必要客数も算出。
import { FC_STORES, FC_MONTH_DAYS, fcMain, type Forecast } from "./forecast";

export type TargetSimRow = {
  cd: string; name: string;
  landing: number;            // 着地見込み（曜日補正・税抜）
  prevFull: number;           // 前年実績
  target: number;             // 目標（前年×targetPct）
  gap: number;                // 目標−着地（＋＝不足／−＝超過見込み）
  behind: boolean;
  netPerKyaku: number | null; // 当月の客あたり税抜売上
  remainingDays: number;
  neededKyaku: number | null;    // 必要追加客数（残期間合計）
  neededKyakuPerDay: number | null; // 1日あたり必要追加客数
  neededTankaUpPct: number | null;  // 必要客単価UP%
  yoyPct: number | null;      // 着地/前年
};

export type TargetSimResult = {
  rows: TargetSimRow[];
  totals: { target: number; landing: number; gap: number; behindCount: number; neededKyaku: number };
  targetPct: number;
};

export function buildTargetSim(targetPct = 100): TargetSimResult {
  const rows: TargetSimRow[] = [];
  for (const f of FC_STORES as Forecast[]) {
    if (!f.hasPrev) continue;
    const landing = fcMain(f);
    if (landing == null) continue;
    const target = f.prevFullNet * (targetPct / 100);
    const gap = target - landing;
    const behind = gap > 0;
    const netPerKyaku = f.curKyaku > 0 ? f.curNet / f.curKyaku : null;
    const remainingDays = Math.max(0, FC_MONTH_DAYS - f.lastDay);
    const neededKyaku = behind && netPerKyaku ? gap / netPerKyaku : behind ? null : 0;
    const neededKyakuPerDay = neededKyaku != null && remainingDays > 0 ? neededKyaku / remainingDays : null;
    const neededTankaUpPct = behind && landing > 0 ? (gap / landing) * 100 : behind ? null : 0;
    rows.push({
      cd: f.cd, name: f.name, landing, prevFull: f.prevFullNet, target, gap, behind,
      netPerKyaku, remainingDays, neededKyaku, neededKyakuPerDay, neededTankaUpPct, yoyPct: f.yoyPct,
    });
  }
  // 不足額の大きい順
  rows.sort((a, b) => b.gap - a.gap);
  const totals = rows.reduce((t, r) => {
    t.target += r.target; t.landing += r.landing; t.gap += r.gap;
    if (r.behind) { t.behindCount++; if (r.neededKyaku) t.neededKyaku += r.neededKyaku; }
    return t;
  }, { target: 0, landing: 0, gap: 0, behindCount: 0, neededKyaku: 0 });
  return { rows, totals, targetPct };
}

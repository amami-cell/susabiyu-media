// メニュー改定シミュレーター。ABC明細(menuMatrix)の実測から、
// ①負け犬削除 ②定番の値上げ ③問題児の出数引き上げ を適用した時の
// 売上・粗利・品目数インパクトを店別に試算する。
import { matrix, type MenuItem } from "@/lib/menuMatrix";

export type ReformParams = {
  removeDogs: boolean;   // 負け犬（売れない×低粗利）を削除
  cashUpPct: number;     // 定番（売れる×低粗利）の値上げ率(%)
  elasticity: number;    // 価格弾力性（0..1.5）。値上げX%で数量は elasticity×X% 減
  puzzlePush: number;    // 問題児（売れない×高粗利）を中央値出数まで引き上げる達成率(0..1)
};
export const DEFAULT_PARAMS: ReformParams = { removeDogs: false, cashUpPct: 0, elasticity: 0.5, puzzlePush: 0 };

export type ReformResult = {
  curSales: number; curGp: number; curItems: number; curGpRate: number;
  newSales: number; newGp: number; newItems: number; newGpRate: number;
  dSales: number; dGp: number; dItems: number;
  dogN: number; dogSales: number; dogGp: number;
  cashN: number; puzzleN: number; medQ: number;
  // 施策別の粗利寄与
  gpFromRemove: number; gpFromCashUp: number; gpFromPuzzle: number;
};

export function simulate(cd: string, p: ReformParams): ReformResult {
  const m = matrix(cd, { excludeOtoshi: true });
  const items = m.items;
  const curSales = items.reduce((s, i) => s + i.net, 0);
  const curGp = items.reduce((s, i) => s + i.gp, 0);
  const curItems = items.length;

  const dogs = items.filter((i) => i.quad === "dog");
  const cash = items.filter((i) => i.quad === "cash");
  const puzzle = items.filter((i) => i.quad === "puzzle");

  let newSales = 0, newGp = 0, newItems = 0;
  let gpFromRemove = 0, gpFromCashUp = 0, gpFromPuzzle = 0;

  for (const i of items) {
    if (p.removeDogs && i.quad === "dog") { gpFromRemove -= i.gp; continue; } // 削除＝その粗利を失う（品目簡素化が主目的）
    newItems++;
    let net = i.net, gp = i.gp;
    const unit = i.q > 0 ? i.net / i.q : 0, unitCost = i.q > 0 ? i.genka / i.q : 0;

    if (i.quad === "cash" && p.cashUpPct > 0) {
      const up = p.cashUpPct / 100;
      const volFactor = Math.max(0, 1 - p.elasticity * up);
      const newUnit = unit * (1 + up), newQ = i.q * volFactor;
      const net2 = newUnit * newQ, gp2 = (newUnit - unitCost) * newQ;
      gpFromCashUp += gp2 - gp; net = net2; gp = gp2;
    }
    if (i.quad === "puzzle" && p.puzzlePush > 0 && m.medQ > i.q) {
      const targetQ = i.q + (m.medQ - i.q) * p.puzzlePush;
      const net2 = unit * targetQ, gp2 = (unit - unitCost) * targetQ;
      gpFromPuzzle += gp2 - gp; net = net2; gp = gp2;
    }
    newSales += net; newGp += gp;
  }

  return {
    curSales, curGp, curItems, curGpRate: curSales > 0 ? (curGp / curSales) * 100 : 0,
    newSales, newGp, newItems, newGpRate: newSales > 0 ? (newGp / newSales) * 100 : 0,
    dSales: newSales - curSales, dGp: newGp - curGp, dItems: newItems - curItems,
    dogN: dogs.length, dogSales: dogs.reduce((s, i) => s + i.net, 0), dogGp: dogs.reduce((s, i) => s + i.gp, 0),
    cashN: cash.length, puzzleN: puzzle.length, medQ: m.medQ,
    gpFromRemove, gpFromCashUp, gpFromPuzzle,
  };
}

// 全社（全店合算）
export function simulateAll(cds: string[], p: ReformParams): ReformResult {
  const z: ReformResult = { curSales: 0, curGp: 0, curItems: 0, curGpRate: 0, newSales: 0, newGp: 0, newItems: 0, newGpRate: 0, dSales: 0, dGp: 0, dItems: 0, dogN: 0, dogSales: 0, dogGp: 0, cashN: 0, puzzleN: 0, medQ: 0, gpFromRemove: 0, gpFromCashUp: 0, gpFromPuzzle: 0 };
  for (const cd of cds) {
    const r = simulate(cd, p);
    for (const k of ["curSales", "curGp", "curItems", "newSales", "newGp", "newItems", "dSales", "dGp", "dItems", "dogN", "dogSales", "dogGp", "cashN", "puzzleN", "gpFromRemove", "gpFromCashUp", "gpFromPuzzle"] as const) z[k] += r[k];
  }
  z.curGpRate = z.curSales > 0 ? (z.curGp / z.curSales) * 100 : 0;
  z.newGpRate = z.newSales > 0 ? (z.newGp / z.newSales) * 100 : 0;
  return z;
}

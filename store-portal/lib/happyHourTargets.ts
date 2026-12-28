// ハッピーアワー（¥80タイムサービス）の横展開候補抽出。
// こまつ原でHHが効いたのは「ディナー偏重・アイドル/入りだし帯が薄い」構造だったため、
// 同型の店（アイドル帯売上構成比が低く、ディナー偏重）を時間帯データ(timeband)から抽出する。
import { profitByBand, PB_STORES, PB_YEARS } from "@/lib/profitBand";

export type HhTarget = {
  cd: string; name: string;
  idleShare: number;    // アイドル帯(14-17時)売上構成比(%)
  dinnerShare: number;  // ディナー帯(17-23時)売上構成比(%)
  lunchShare: number;
  score: number;        // ディナー偏重度×アイドルの弱さ ＝ dinnerShare - idleShare
  candidate: boolean;
};

export type HhResult = { rows: HhTarget[]; targets: HhTarget[]; medIdle: number; medDinner: number; year: string };

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor((s.length - 1) / 2)];
};

export function buildHappyHourTargets(): HhResult {
  const year = PB_YEARS[PB_YEARS.length - 1]; // 最新年
  const rows: HhTarget[] = PB_STORES.map((s) => {
    const r = profitByBand(s.cd, year);
    const share = (k: string) => r.bands.find((b) => b.key === k)?.salesShare ?? 0;
    const idleShare = share("idle"), dinnerShare = share("dinner"), lunchShare = share("lunch");
    return { cd: s.cd, name: s.name, idleShare, dinnerShare, lunchShare, score: dinnerShare - idleShare, candidate: false };
  }).filter((r) => r.dinnerShare > 0);

  const medIdle = median(rows.map((r) => r.idleShare));
  const medDinner = median(rows.map((r) => r.dinnerShare));
  // 候補＝アイドル帯が中央値未満（弱い）かつ ディナー偏重（中央値以上）＝こまつ原型
  for (const r of rows) r.candidate = r.idleShare < medIdle && r.dinnerShare >= medDinner;
  const targets = rows.filter((r) => r.candidate).sort((a, b) => b.score - a.score);
  rows.sort((a, b) => b.score - a.score);
  return { rows, targets, medIdle, medDinner, year };
}

import { NextResponse } from "next/server";
import { buildProfitBridge } from "@/lib/profitBridge";
import { buildPurchaseCost } from "@/lib/purchaseCost";
import { buildRealFl } from "@/lib/realFl";
import { buildProfitRecovery } from "@/lib/profitRecovery";
import { buildActionBoard } from "@/lib/actionBoard";
import { buildSgaDiag } from "@/lib/sgaDiag";

// 役員サマリー エクスポート用：主要な確定集計をJSONで返す（Googleシート出力などに利用）。
export const dynamic = "force-static";

export function GET() {
  const pb = buildProfitBridge();
  const pc = buildPurchaseCost();
  const rf = buildRealFl();
  const pr = buildProfitRecovery();
  const ab = buildActionBoard();
  const sg = buildSgaDiag();

  return NextResponse.json({
    generatedPeriod: pc.periodLabel,
    company: {
      sales25: pb.sales25, sales26: pb.sales26, gm25: pb.gm25, gm26: pb.gm26,
      profit25: pb.profit25, profit26: pb.profit26,
      salesEffect: pb.salesEffect, marginEffect: pb.marginEffect, laborEffect: pb.laborEffect, sgaEffect: pb.sgaEffect,
      bridgeStores: pb.storeCount,
    },
    purchaseCost: { stores: pc.totals.stores, actualRate: pc.totals.actualRate, theoRate: pc.totals.theoRate, gapRate: pc.totals.gapRate, gapYen: pc.totals.gapYen },
    realFl: { avgRealFl: rf.avgRealFl, avgTheoFl: rf.avgTheoFl, over65: rf.rows.filter((s) => s.realFl >= 65).length },
    recovery: { totAll: pr.totAll, totCost: pr.totCost, totLabor: pr.totLabor, totSales: pr.totSales },
    sga: { totRate25: sg.totRate25, totRate26: sg.totRate26, totIncrease: sg.totIncrease },
    profitDownStores: pb.movers.filter((m) => m.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 10).map((m) => ({ name: m.name, ini: m.ini, profit25: m.profit25, profit26: m.profit26, delta: m.delta })),
    highFlStores: rf.rows.filter((s) => s.realFl >= 60).slice(0, 10).map((s) => ({ name: s.name, actualCostRate: s.actualCostRate, laborRate: s.laborRate, realFl: s.realFl })),
    actions: ab.rows.slice(0, 20).map((a) => ({ name: a.name, ini: a.ini, lever: a.lever, amount: a.amount, owner: a.owner, action: a.action, flags: a.flags.join(" / ") })),
  });
}

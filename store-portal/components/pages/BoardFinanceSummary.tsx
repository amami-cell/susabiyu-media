"use client";
import { useMemo } from "react";
import { buildPurchaseCost } from "@/lib/purchaseCost";
import { buildRealFl } from "@/lib/realFl";
import { buildProfitBridge } from "@/lib/profitBridge";
import { buildProfitRecovery } from "@/lib/profitRecovery";

const man = (n: number) => (n < 0 ? "▲" : "") + Math.abs(Math.round(n / 1e4)).toLocaleString() + "万";
const oku = (n: number) => (n < 0 ? "▲" : "") + (Math.abs(n) / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";

// 経営会議パック用：実仕入ベース 原価・FL ＋ 全社利益ブリッジ の要点サマリー（印刷対応）
export default function BoardFinanceSummary() {
  const pc = useMemo(() => buildPurchaseCost(), []);
  const rf = useMemo(() => buildRealFl(), []);
  const pb = useMemo(() => buildProfitBridge(), []);
  const pr = useMemo(() => buildProfitRecovery(), []);

  const tile = (k: string, v: string, c?: string) => (
    <div className="sp-card" style={{ border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "10px 12px" }}>
      <div style={{ fontSize: 11, color: "var(--muted)" }}>{k}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: c || "var(--fg)", lineHeight: 1.15, marginTop: 2 }}>{v}</div>
    </div>
  );

  return (
    <div className="pg" style={{ gap: 10 }}>
      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}>実仕入ベース 原価・FL（Infomart／イニシエート{pc.totals.stores}店）</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
          {tile("全社 実原価率", `${pc.totals.actualRate}%`, pc.totals.gapRate > 0 ? "var(--warn)" : "var(--ok)")}
          {tile("理論原価率", `${pc.totals.theoRate}%`, "var(--blue)")}
          {tile("全社 実FL率", `${rf.avgRealFl}%`, rf.avgRealFl >= 60 ? "var(--warn)" : "var(--ok)")}
          {tile("実−理論 差額(年)", `${pc.totals.gapYen >= 0 ? "+" : "▲"}${man(Math.abs(pc.totals.gapYen))}`, pc.totals.gapYen > 0 ? "var(--warn)" : "var(--ok)")}
          {tile("利益リカバリー余地※上限・同時達成は非現実的", `＋${oku(pr.totAll)}`, "var(--ok)")}
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ イニシエート{pc.totals.stores}店ベース（下の利益ブリッジ{pb.storeCount}店とは母集団が異なり同一視不可）。
          実原価率・実FL・差額は飲み放題／お通し等（原価率0計上）の酒類仕入が分子に入るため構造的に高めで、全売上ベースだと実≒理論。<b>差額は純粋な仕入ロスではなく原価管理の目安</b>。
          「利益リカバリー余地」は原価・人件費・売上3レバー上限の理論和で、他のリカバリー試算と合算不可。
        </div>
      </div>

      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}>全社 利益ブリッジ（前年→今年・{pb.storeCount}店）</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8 }}>
          {tile("前年 営業利益", oku(pb.profit25), "var(--blue)")}
          {tile("売上効果", `${pb.salesEffect >= 0 ? "+" : ""}${man(pb.salesEffect)}`, pb.salesEffect >= 0 ? "var(--ok)" : "var(--crit)")}
          {tile("粗利率(原価)効果", `${pb.marginEffect >= 0 ? "+" : ""}${man(pb.marginEffect)}`, pb.marginEffect >= 0 ? "var(--ok)" : "var(--crit)")}
          {tile("人件費増減", `${pb.laborEffect >= 0 ? "+" : ""}${man(pb.laborEffect)}`, pb.laborEffect >= 0 ? "var(--ok)" : "var(--crit)")}
          {tile("販管費増減", `${pb.sgaEffect >= 0 ? "+" : ""}${man(pb.sgaEffect)}`, pb.sgaEffect >= 0 ? "var(--ok)" : "var(--crit)")}
          {tile("今年 営業利益", oku(pb.profit26), "var(--purple)")}
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>粗利率 {pb.gm25}%→{pb.gm26}%。利益減の主因は粗利率(原価)悪化と販管費増。詳細は「全社 利益ブリッジ」「販管費(SGA)診断」「粗利率リカバリー試算」。</div>
      </div>
    </div>
  );
}

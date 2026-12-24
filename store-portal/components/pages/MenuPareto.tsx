"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildMenuPareto } from "@/lib/menuPareto";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

export default function MenuPareto() {
  const r = useMemo(() => buildMenuPareto(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "skubench"; };

  const exportCsv = () => {
    const head = ["店舗", "品目数", "売上80%の品目数", "80%品目構成比%", "上位10品目シェア%", "死に筋品目数", "死に筋比率%"];
    const body = r.rows.map((x) => [x.name, x.itemCount, x.n80, x.n80Share.toFixed(1), x.top10Share.toFixed(1), x.deadCount, x.deadShare.toFixed(1)]);
    downloadCsv(`メニューパレート集中度_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>メニューのパレート集中度</h2>
        <span className="sp">各店の商品を売上順に累積し、<b>売上の80%を稼ぐ品目数（集中度）</b>と<b>死に筋（売上寄与0.1%未満）の多さ</b>を指数化。メニュー絞り込み・死に筋整理の判断材料に。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.avgN80Share.toFixed(0)}%</div><div className="roi-sum-k">平均 80%品目構成比</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.totals.avgDeadShare.toFixed(0)}%</div><div className="roi-sum-k">平均 死に筋比率</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 80%品目構成比＝売上の8割を稼ぐ品目数÷全品目数（小さいほど少数の商品に集中＝パレートの法則が強い）。死に筋＝売上寄与0.1%未満の品目。死に筋比率が高い店＝メニューが肥大化し、絞り込みでオペ簡素化・原価ロス削減の余地（看板商品は残す前提）。お通し・料金行は除外。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📊</span>店別 集中度・死に筋（死に筋比率 高い順）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="メニューパレート集中度（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>店舗</th>
                <th>品目数</th>
                <th>売上80%の<small>品目数</small></th>
                <th>80%品目<small>構成比</small></th>
                <th>上位10品目<small>シェア</small></th>
                <th>死に筋<small>品目数</small></th>
                <th>死に筋<small>比率</small></th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="num muted">{x.itemCount.toLocaleString()}</td>
                  <td className="num"><b>{x.n80}</b></td>
                  <td className="num muted">{x.n80Share.toFixed(1)}%</td>
                  <td className="num">{x.top10Share.toFixed(0)}%</td>
                  <td className="num">{x.deadCount}</td>
                  <td className="num roi-final" style={{ color: x.deadShare >= 50 ? "var(--crit)" : x.deadShare >= 35 ? "var(--warn)" : "var(--fg)" }}>{x.deadShare.toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 死に筋比率50%以上は赤・35%以上は橙。死に筋が多くても売上上位商品が明確なら、下位の整理で品質・回転を上げられます。店名クリックでメニュー品目数ベンチマークへ。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBestPractice } from "@/lib/bestPractice";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

export default function BestPractice() {
  const r = useMemo(() => buildBestPractice(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, salesPretax: (x) => x.salesPretax, costRate: (x) => x.costRate ?? -Infinity, costGain: (x) => x.costGain,
    discRate: (x) => x.discRate ?? -Infinity, discGain: (x) => x.discGain, yoyKyaku: (x) => x.yoyKyaku ?? -Infinity, totalGain: (x) => x.totalGain,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "税抜売上", "原価率%", "原価目標%", "原価改善額", "値引き率%", "値引き目標%", "値引き改善額", "客数前年比%", "対ベストpt", "合計ポテンシャル"];
    const body = r.rows.map((x) => [x.name, Math.round(x.salesPretax), x.costRate ?? "", r.targets.cost.toFixed(1), Math.round(x.costGain), x.discRate != null ? x.discRate.toFixed(2) : "", r.targets.disc.toFixed(2), Math.round(x.discGain), x.yoyKyaku ?? "", x.yoyGapPt != null ? x.yoyGapPt.toFixed(1) : "", Math.round(x.totalGain)]);
    downloadCsv(`ベストプラクティスギャップ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>ベストプラクティス・ギャップ</h2>
        <span className="sp">全イニシ店を各KPIで<b>上位25%店（ベストクラス）</b>の水準に揃えた場合の改善ポテンシャルを金額化。原価率・値引き率は粗利増に直結、客数前年比は参考ギャップ。全社の「伸びしろ」を一括可視化。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Gauge" size={15} />全社 伸びしろサマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.totalGain)}</div><div className="roi-sum-k">改善ポテンシャル 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">+{man(r.totals.costGain)}</div><div className="roi-sum-k">うち 原価率改善分</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">+{man(r.totals.discGain)}</div><div className="roi-sum-k">うち 値引き改善分</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ fontSize: 15 }}>原価{r.targets.cost.toFixed(1)}%<br />値引{r.targets.disc.toFixed(2)}%</div><div className="roi-sum-k">ベスト25%水準</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ ベスト25%＝原価率・値引き率は下から25パーセンタイル（低いほど良い）、客数前年比は上から25%（高いほど良い=前年比{r.targets.yoy.toFixed(1)}%）。改善額＝（自店−目標）×売上。全店がベスト25%水準に到達した理論上の上限で、実際は業態・立地差で全ては届きません。到達済みの店は余地0。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📈</span>店舗別 改善ポテンシャル（大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 改善ポテンシャル（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="税抜売上" k="salesPretax" sort={sort} toggle={toggle} />
                <ThSort label={`原価率 →${r.targets.cost.toFixed(1)}%`} k="costRate" sort={sort} toggle={toggle} />
                <ThSort label="原価改善" k="costGain" sort={sort} toggle={toggle} />
                <ThSort label={`値引き率 →${r.targets.disc.toFixed(2)}%`} k="discRate" sort={sort} toggle={toggle} />
                <ThSort label="値引き改善" k="discGain" sort={sort} toggle={toggle} />
                <ThSort label="客数前年比 対ベスト" k="yoyKyaku" sort={sort} toggle={toggle} />
                <ThSort label="合計 ポテンシャル" k="totalGain" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="num muted">{man(x.salesPretax)}</td>
                  <td className="num">{x.costRate != null ? x.costRate.toFixed(1) + "%" : "—"}</td>
                  <td className="num" style={{ color: x.costGain > 0 ? "var(--ok)" : "var(--muted)" }}>{x.costGain > 0 ? "+" + man(x.costGain) : "—"}</td>
                  <td className="num">{x.discRate != null ? x.discRate.toFixed(2) + "%" : "—"}</td>
                  <td className="num" style={{ color: x.discGain > 0 ? "var(--ok)" : "var(--muted)" }}>{x.discGain > 0 ? "+" + man(x.discGain) : "—"}</td>
                  <td className="num">{x.yoyKyaku != null ? <span className={x.yoyGapPt != null && x.yoyGapPt >= 0 ? "fc-up" : "fc-down"}>{x.yoyKyaku.toFixed(1)}%<span className="muted" style={{ fontSize: 10 }}> ({x.yoyGapPt != null ? (x.yoyGapPt >= 0 ? "+" : "") + x.yoyGapPt.toFixed(0) : "—"})</span></span> : "—"}</td>
                  <td className="num roi-final" style={{ color: x.totalGain > 0 ? "var(--ok)" : "var(--muted)" }}>{x.totalGain > 0 ? "+" + man(x.totalGain) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 金額は税抜。原価改善＝原価率を目標まで下げた粗利増、値引き改善＝値引き率を目標まで下げた粗利増。客数前年比の括弧内はベスト25%水準との差（pt、参考）。店名クリックで店舗カルテへ。原価率は<b>原価率ベンチマーク</b>、値引きは<b>値引き・ロス分析</b>で詳細を。</div>
      </div>
    </div>
  );
}

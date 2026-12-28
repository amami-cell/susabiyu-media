"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildConcentration } from "@/lib/concentration";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

const hhiLabel = (h: number) => (h >= 2500 ? "高集中" : h >= 1500 ? "中集中" : "低集中");

export default function Concentration() {
  const r = useMemo(() => buildConcentration(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };
  const paretoRows = r.rows.slice(0, 30);
  const { q, setQ, sort, toggle, view } = useTableSort(paretoRows, {
    name: (x) => x.name, sales: (x) => x.sales, share: (x) => x.share, cumShare: (x) => x.cumShare, yoySales: (x) => x.yoySales ?? -Infinity,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["順位", "店舗", "税抜売上", "シェア%", "累積シェア%", "売上前年比%", "依存リスク"];
    const body = r.rows.map((x) => [x.rank, x.name, Math.round(x.sales), x.share.toFixed(2), x.cumShare.toFixed(1), x.yoySales ?? "", x.riskFlag ? "○" : ""]);
    downloadCsv(`売上集中度_依存リスク_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>売上集中度・依存リスク</h2>
        <span className="sp">全収集店の売上を<b>パレート集計</b>し、上位店への集中度（上位5/10店シェア・HHI）を算出。<b>大規模かつ前年割れ</b>の店をポートフォリオの依存リスクとして抽出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Target" size={15} />集中度サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.total)}</div><div className="roi-sum-k">全社売上（{r.stores}店）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.top5Share.toFixed(0)}%</div><div className="roi-sum-k">上位5店 シェア</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.top10Share.toFixed(0)}%</div><div className="roi-sum-k">上位10店 シェア</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.hhi >= 1500 ? "var(--warn)" : "var(--ok)" }}>{Math.round(r.hhi).toLocaleString()}</div><div className="roi-sum-k">HHI（{hhiLabel(r.hhi)}）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.risk.length ? "var(--crit)" : "var(--ok)" }}>{r.risk.length}</div><div className="roi-sum-k">依存リスク店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ HHI（ハーフィンダール指数）＝各店シェア%の二乗和。1500未満=低集中／1500-2500=中集中／2500以上=高集中。依存リスク＝シェア1.2%以上の大規模店かつ売上前年比98%未満（売上基盤が大きく、かつ縮小している＝全社インパクト大）。
        </div>
      </div>

      {r.risk.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">⚠️</span>依存リスク店（大規模×前年割れ）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="依存リスク店（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>店舗</th><th>税抜売上</th><th>全社シェア</th><th>売上前年比</th></tr></thead>
              <tbody>
                {r.risk.map((x) => (
                  <tr key={x.cd}>
                    <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                    <td className="num">{man(x.sales)}</td>
                    <td className="num">{x.share.toFixed(2)}%</td>
                    <td className="num"><span className="fc-down">{x.yoySales != null ? x.yoySales.toFixed(1) + "%" : "—"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ これらの店の失速は全社売上への影響が大きく、優先的な回復施策の対象。着地予測・モメンタムボードで要因を確認し、販促予算の重点配分を検討。</div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📊</span>売上パレート（上位30店）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={paretoRows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="売上パレート（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th>#</th>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="税抜売上" k="sales" sort={sort} toggle={toggle} />
                <ThSort label="シェア" k="share" sort={sort} toggle={toggle} />
                <ThSort label="累積シェア" k="cumShare" sort={sort} toggle={toggle} />
                <ThSort label="売上前年比" k="yoySales" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd} className={x.riskFlag ? "" : ""}>
                  <td className="num muted">{x.rank}</td>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button>{!x.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}{x.riskFlag && <span className="roi-pill roi-pill-stop" style={{ marginLeft: 6, fontSize: 9.5 }}>リスク</span>}</td>
                  <td className="num">{man(x.sales)}</td>
                  <td className="num">{x.share.toFixed(2)}%</td>
                  <td className="num muted">{x.cumShare.toFixed(1)}%</td>
                  <td className="num">{x.yoySales == null ? <span className="muted">—</span> : <span className={x.yoySales >= 100 ? "fc-up" : "fc-down"}>{x.yoySales.toFixed(1)}%</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ シェア＝税抜売上÷全社売上。累積シェアで上位何店が売上の大半を占めるか（パレート）を把握。「リスク」バッジ＝大規模×前年割れ。上位30店を表示（CSVは全店）。</div>
      </div>
    </div>
  );
}

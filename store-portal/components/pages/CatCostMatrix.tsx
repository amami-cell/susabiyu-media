"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildCatCostMatrix } from "@/lib/catCostMatrix";
import { CM_CATS, CM_CAT_JP, type CmCat } from "@/lib/catmix";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

export default function CatCostMatrix() {
  const r = useMemo(() => buildCatCostMatrix(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "costbench"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, totalGain: (x) => x.totalGain,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", ...CM_CATS.flatMap((c) => [CM_CAT_JP[c] + "原価率", CM_CAT_JP[c] + "是正余地"]), "是正余地合計"];
    const body = r.rows.map((x) => [x.name, ...CM_CATS.flatMap((c) => [x.cells[c].rate != null ? (x.cells[c].rate as number).toFixed(1) : "", Math.round(x.cells[c].gain)]), Math.round(x.totalGain)]);
    downloadCsv(`カテゴリ別原価率マトリクス_${todayTag()}`, [head, ...body]);
  };

  const cellStyle = (overMed: number | null, sales: number): React.CSSProperties => {
    if (overMed == null || sales <= 0) return { color: "var(--faint)" };
    if (overMed >= 3) return { background: "var(--crit-bg)", color: "var(--crit)", fontWeight: 800 };
    if (overMed >= 1.5) return { background: "var(--warn-bg)", color: "var(--warn)", fontWeight: 700 };
    if (overMed <= -2) return { color: "var(--ok)", fontWeight: 700 };
    return { color: "var(--fg)" };
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>カテゴリ別×店舗 原価率マトリクス</h2>
        <span className="sp">ABC実績のカテゴリ別（アラカルト/ランチ/宴会/食べ放題/飲み放題）原価率を店×カテゴリで可視化。<b>カテゴリ中央値から外れた高原価セル</b>と、中央値まで下げた<b>是正余地</b>を金額化。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Scale" size={15} />是正余地サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.gain)}</div><div className="roi-sum-k">是正余地 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.totals.outliers}</div><div className="roi-sum-k">高原価セル（中央値+2pt〜）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 各カテゴリの基準＝そのカテゴリの全店中央値：{CM_CATS.map((c) => `${CM_CAT_JP[c]} ${r.catStats[c].median.toFixed(1)}%`).join("・")}。是正余地＝（セル原価率−中央値）×そのカテゴリ売上（中央値まで下げた場合の粗利増）。カテゴリ別是正余地：{CM_CATS.filter((c) => r.catStats[c].totalGain > 0).map((c) => `${CM_CAT_JP[c]} +${man(r.catStats[c].totalGain)}`).join("・") || "—"}。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🔥</span>店×カテゴリ 原価率ヒートマップ（是正余地 大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="カテゴリ別原価率マトリクス（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                {CM_CATS.map((c) => <th key={c} style={{ minWidth: 72 }}>{CM_CAT_JP[c]}<small>中央{r.catStats[c].median.toFixed(0)}%</small></th>)}
                <ThSort label="是正余地 合計" k="totalGain" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd ?? x.name}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  {CM_CATS.map((c) => {
                    const cell = x.cells[c];
                    return (
                      <td key={c} className="num" style={{ ...cellStyle(cell.overMed, cell.sales), fontSize: 11.5, padding: "6px 6px" }} title={cell.rate != null ? `${CM_CAT_JP[c]} 原価率${cell.rate.toFixed(1)}%・売上${man(cell.sales)}${cell.gain > 0 ? `・是正余地${man(cell.gain)}` : ""}` : "売上なし"}>
                        {cell.rate != null && cell.sales > 0 ? cell.rate.toFixed(1) : "—"}
                        {cell.gain > 0 && <span style={{ display: "block", fontSize: 9.5, color: "var(--ok)", fontWeight: 600 }}>+{man(cell.gain)}</span>}
                      </td>
                    );
                  })}
                  <td className="num roi-final" style={{ color: x.totalGain > 0 ? "var(--ok)" : "var(--muted)" }}>{x.totalGain > 0 ? "+" + man(x.totalGain) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 数値＝そのカテゴリの加重原価率(%)。<span style={{ color: "var(--crit)" }}>赤</span>=中央値+3pt以上／<span style={{ color: "var(--warn)" }}>橙</span>=+1.5pt以上／<span style={{ color: "var(--ok)" }}>緑</span>=−2pt以下（良）。緑の下段金額＝そのセルの是正余地。業態で自然な原価率は異なるため、同カテゴリ内の相対比較で判断を。店名クリックで原価率ベンチマークへ。</div>
      </div>
    </div>
  );
}

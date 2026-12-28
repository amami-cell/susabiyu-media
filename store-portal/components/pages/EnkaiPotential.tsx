"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildEnkaiPotential } from "@/lib/enkaiPotential";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

export default function EnkaiPotential() {
  const r = useMemo(() => buildEnkaiPotential(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };

  const exportCsv = () => {
    const head = ["店舗", "業態タイプ", "総売上(税抜)", "現宴会売上", "宴会構成比%", "業態中央値%", "底上げ余地", "客数前年比%"];
    const body = r.rows.map((x) => [x.name, x.type, Math.round(x.total), Math.round(x.enkaiSales), x.enkaiShare.toFixed(1), x.peerShare.toFixed(1), Math.round(x.potential), x.yoyKyaku ?? ""]);
    downloadCsv(`宴会ポテンシャル_${todayTag()}`, [head, ...body]);
  };

  const targets = r.rows.filter((x) => x.potential > 0);
  const maxPot = Math.max(1, ...targets.map((x) => x.potential));
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, type: (x) => x.type, total: (x) => x.total, enkaiSales: (x) => x.enkaiSales,
    enkaiShare: (x) => x.enkaiShare, peerShare: (x) => x.peerShare, potential: (x) => x.potential,
    yoyKyaku: (x) => x.yoyKyaku ?? -Infinity,
  }, { text: (x) => x.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>宴会ポテンシャル（送客機会）</h2>
        <span className="sp">宴会構成比が<b>業態中央値</b>より低い店＝宴会の底上げ余地を金額化。<b>忘新年会シーズン</b>の送客・宴会プラン強化の優先先をランキング。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Users" size={15} />宴会 底上げ余地サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.enkaiSales)}</div><div className="roi-sum-k">現 宴会売上 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.potential)}</div><div className="roi-sum-k">底上げ余地 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.totals.targetStores}</div><div className="roi-sum-k">送客優先 店数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.overallMedianShare.toFixed(1)}%</div><div className="roi-sum-k">全社 宴会構成比 中央値</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 底上げ余地＝宴会構成比を<b>同業態の中央値</b>（下限は全社中央値）まで引き上げた場合の宴会売上の増分（総売上×構成比差）。忘新年会シーズンは宴会需要が集中するため、構成比の低い高売上店ほど送客インパクトが大。実際の余地は席数・立地・客層に依存します。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🍻</span>送客優先ランキング（底上げ余地 大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="宴会ポテンシャル（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="業態" k="type" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }} />
                <ThSort label="総売上" k="total" sort={sort} toggle={toggle} />
                <ThSort label="現宴会売上" k="enkaiSales" sort={sort} toggle={toggle} />
                <ThSort label="宴会構成比" k="enkaiShare" sort={sort} toggle={toggle} />
                <ThSort label="業態中央値" k="peerShare" sort={sort} toggle={toggle} />
                <ThSort label="底上げ余地" k="potential" sort={sort} toggle={toggle} />
                <ThSort label="客数前年比" k="yoyKyaku" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}>{x.type}</td>
                  <td className="num muted">{man(x.total)}</td>
                  <td className="num">{x.hasEnkai ? man(x.enkaiSales) : <span className="muted">未展開</span>}</td>
                  <td className="num">{x.enkaiShare.toFixed(1)}%</td>
                  <td className="num muted">{x.peerShare.toFixed(1)}%</td>
                  <td className="num roi-final" style={{ color: x.potential > 0 ? "var(--ok)" : "var(--muted)" }}>
                    {x.potential > 0 ? "+" + man(x.potential) : "—"}
                    {x.potential > 0 && <span style={{ display: "inline-block", height: 4, borderRadius: 2, background: "var(--ok)", width: `${Math.max(6, (x.potential / maxPot) * 60)}px`, marginLeft: 6, verticalAlign: "middle" }} />}
                  </td>
                  <td className="num">{x.yoyKyaku != null ? <span className={x.yoyKyaku >= 100 ? "fc-up" : "fc-down"}>{x.yoyKyaku.toFixed(1)}%</span> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 金額は税抜。「未展開」＝宴会カテゴリの売上がほぼ無い店（導入自体の余地）。客数前年比が低い店で余地が大きい場合は、宴会送客＝客数回復の有力な打ち手。店名クリックで店舗カルテへ。</div>
      </div>
    </div>
  );
}

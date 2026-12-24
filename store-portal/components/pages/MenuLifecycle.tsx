"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildMenuLifecycle } from "@/lib/menuLifecycle";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function MenuLifecycle() {
  const r = useMemo(() => buildMenuLifecycle(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "menumatrix"; };

  const exportCsv = () => {
    const rows: (string | number)[][] = [["区分", "店舗", "品目", "出数", "売上(税抜)"]];
    for (const x of r.discontinued) rows.push(["廃番(前年売上)", x.store, x.nm, x.q, Math.round(x.net)]);
    for (const x of r.added) rows.push(["新登場(今年売上)", x.store, x.nm, x.q, Math.round(x.net)]);
    downloadCsv(`商品改廃分析_${todayTag()}`, rows);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>商品改廃分析</h2>
        <span className="sp">前年（{r.prevPeriod}）と今年の品目を突き合わせ、<b>前年売れていたが今年消えた商品（廃番＝機会損失）</b>と<b>今年 新登場で定着した商品</b>を抽出。復活・横展開の候補に。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="RotateCcw" size={15} />改廃サマリー（{r.totals.stores}店）</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.totals.discCount}</div><div className="roi-sum-k">廃番 品目数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{man(r.totals.discNet)}</div><div className="roi-sum-k">廃番の前年売上</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{r.totals.addCount}</div><div className="roi-sum-k">新登場 品目数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{man(r.totals.addNet)}</div><div className="roi-sum-k">新登場の今年売上</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 廃番＝前年に税抜{man(3e5)}以上を売り上げたが今年は出数ほぼ0の品目（名寄せは末尾連番除去）。新登場＝今年 税抜{man(3e5)}以上で前年に無い品目。メニュー改定・季節商品の入れ替えが主因ですが、惰性で消えた売れ筋は復活余地。お通し・席料等は除外。
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🗑️</span>廃番＝消えた売れ筋（前年売上 大きい順）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="廃番品目（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>品目</th><th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>店舗</th><th>前年出数</th><th>前年売上</th></tr></thead>
              <tbody>
                {r.discontinued.slice(0, 40).map((x, i) => (
                  <tr key={x.cd + x.nm + i}>
                    <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                    <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}><button className="roi-store" onClick={() => goStore(x.store)}>{x.store}</button></td>
                    <td className="num muted">{num(x.q)}</td>
                    <td className="num roi-final" style={{ color: "var(--crit)" }}>{man(x.net)}</td>
                  </tr>
                ))}
                {r.discontinued.length === 0 && <tr><td colSpan={4} className="muted" style={{ padding: 14, textAlign: "center" }}>該当なし。</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 復活を検討する価値があるのは、季節性でなく惰性で落ちた定番。店名クリックでメニュー分析へ。</div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">✨</span>新登場で定着（今年売上 大きい順）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="新登場品目（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>品目</th><th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>店舗</th><th>今年出数</th><th>今年売上</th></tr></thead>
              <tbody>
                {r.added.slice(0, 40).map((x, i) => (
                  <tr key={x.cd + x.nm + i}>
                    <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                    <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}><button className="roi-store" onClick={() => goStore(x.store)}>{x.store}</button></td>
                    <td className="num muted">{num(x.q)}</td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>{man(x.net)}</td>
                  </tr>
                ))}
                {r.added.length === 0 && <tr><td colSpan={4} className="muted" style={{ padding: 14, textAlign: "center" }}>該当なし。</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 新登場で売上上位に入った商品＝他店への横展開候補（全社メニュー横断ランキングと合わせて検討）。</div>
        </div>
      </div>
    </div>
  );
}

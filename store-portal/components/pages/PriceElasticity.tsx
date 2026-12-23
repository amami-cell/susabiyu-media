"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildElasticity } from "@/lib/priceElasticity";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const pctS = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(1) + "%";

export default function PriceElasticity() {
  const r = useMemo(() => buildElasticity(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "pricepoint"; };

  const exportCsv = () => {
    const head = ["店舗", "品目", "前年出数", "今年出数", "前年単価", "今年単価", "値上げ率%", "出数変化%", "弾力性", "区分"];
    const body = r.items.map((x) => [nm(x.store), x.nm, x.qPrev, x.qCur, Math.round(x.pricePrev), Math.round(x.priceCur), x.pctP.toFixed(1), x.pctQ.toFixed(1), x.elasticity != null ? x.elasticity.toFixed(2) : "", x.band === "up" ? "値上げ" : x.band === "down" ? "値下げ" : "据置"]);
    downloadCsv(`価格弾力性_実測_${todayTag()}`, [head, ...body]);
  };

  const el = r.totals.wElasticity;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>価格弾力性の実測</h2>
        <span className="sp">前年（{r.prevPeriod}）と今年の品目別単価を突き合わせ、<b>実際に値上げした商品の出数変化</b>を計測。値上げ率に対する出数変化率＝実測の価格弾力性。値上げシミュの「需要一定」仮定を実データで検証。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Activity" size={15} />実測サマリー（値上げ品目）</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.raisedCount.toLocaleString()}</div><div className="roi-sum-k">値上げ品目数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{pctS(r.totals.avgPctP)}</div><div className="roi-sum-k">平均 値上げ率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.totals.avgPctQ >= 0 ? "var(--ok)" : "var(--crit)" }}>{pctS(r.totals.avgPctQ)}</div><div className="roi-sum-k">平均 出数変化</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{el != null ? el.toFixed(2) : "—"}</div><div className="roi-sum-k">売上加重 弾力性</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 弾力性＝出数変化率÷値上げ率（売上加重）。{el != null && el > -1 ? <><b>−1より0に近い＝非弾力的</b>（値上げしても出数が大きく減らない）。値上げが粗利増につながりやすいことを示します。</> : el != null ? <><b>−1より小さい＝弾力的</b>（値上げで出数が大きく減る）。小幅・段階的な値上げが安全。</> : "対象品目が不足しています。"}
          {r.totals.avgPctQ >= 0 && <> なお平均出数は前年より増加しており、値上げ以外の集客・メニュー要因も寄与しています（弾力性は値上げ分の感応のみ）。</>}
          両年で出数50以上・名寄せできた品目が対象（{r.totals.matched.toLocaleString()}品目、うち値上げ{r.totals.raisedCount}・値下げ{r.totals.loweredCount}）。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🔬</span>品目別 値上げ×出数（売上の大きい順・上位）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="品目別 価格弾力性（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>品目</th>
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>店舗</th>
                <th>前年→今年<small>単価</small></th>
                <th>値上げ率</th>
                <th>前年→今年<small>出数</small></th>
                <th>出数変化</th>
                <th>弾力性</th>
              </tr>
            </thead>
            <tbody>
              {r.items.slice(0, 80).map((x, i) => (
                <tr key={x.cd + x.nm + i}>
                  <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}><button className="roi-store" onClick={() => goStore(x.store)}>{nm(x.store)}</button></td>
                  <td className="num">{yen(x.pricePrev)}<span className="muted"> → </span>{yen(x.priceCur)}</td>
                  <td className="num" style={{ color: x.pctP >= 3 ? "var(--warn)" : x.pctP <= -3 ? "var(--blue)" : "var(--muted)" }}>{pctS(x.pctP)}</td>
                  <td className="num muted">{x.qPrev.toLocaleString()} → {x.qCur.toLocaleString()}</td>
                  <td className="num" style={{ color: x.pctQ >= 0 ? "var(--ok)" : "var(--crit)" }}>{pctS(x.pctQ)}</td>
                  <td className="num" style={{ color: "var(--blue)" }}>{x.elasticity != null ? x.elasticity.toFixed(2) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 単価＝売上(税抜)÷出数。弾力性＝出数変化率÷値上げ率（0に近いほど値上げに強い）。出数変化には集客・メニュー改定・季節など値上げ以外の要因も含むため、個別品目は参考。全体傾向は売上加重弾力性で判断を。上位80品目を表示（CSVは全件）。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildRealFl } from "@/lib/realFl";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

export default function RealFl() {
  const r = useMemo(() => buildRealFl(), []);

  const exportCsv = () => {
    const head = ["店舗", "イニ", "税抜売上", "実原価率%", "人件費率%", "実FL%", "理論FL%", "差pt(実-理論)"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.sales, s.actualCostRate, s.laborRate, s.realFl, s.theoFl, s.gapFl]);
    downloadCsv(`実FL統合ランキング_${todayTag()}`, [head, ...body]);
  };

  const maxFl = Math.max(70, ...r.rows.map((s) => s.realFl));
  const flColor = (v: number) => (v >= 65 ? "var(--crit)" : v >= 60 ? "var(--warn)" : "var(--ok)");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>実FL統合ランキング</h2>
        <span className="sp">
          <b>実原価率</b>（Infomart実仕入）＋<b>人件費率</b>（FW）＝<b>本当のFL率</b>。多くのページはFL＝理論原価＋人件費ですが、
          本ページは実仕入ベースの実FLを算出し、理論FLとの差も表示します。FLが高いほど利益を圧迫（{r.periodLabel}・両データのある{r.rows.length}店）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: flColor(r.avgRealFl) }}>{r.avgRealFl}%</div><div className="roi-sum-k">全社 実FL率(加重)</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.avgTheoFl}%</div><div className="roi-sum-k">全社 理論FL率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>+{(r.avgRealFl - r.avgTheoFl).toFixed(1)}pt</div><div className="roi-sum-k">実−理論の差</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.rows.filter((s) => s.realFl >= 65).length}</div><div className="roi-sum-k">実FL65%超の店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ FL率＝（原価＋人件費）÷売上。一般に60%が採算の目安、65%超は要警戒。実FLが理論FLを上回る分＝仕入ロス・歩留まり・過剰仕入が利益を削っている度合い。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🔥</span>店舗別 実FL率（高い＝危険順）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 実FL率（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>店舗</th>
                <th>税抜売上</th><th>実原価率</th><th>人件費率</th><th style={{ minWidth: 160 }}>実FL（原価+人件費）</th><th>実FL%</th><th>理論FL%</th><th>差pt</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}>{s.name}{s.ini ? <span className="roi-badge" style={{ marginLeft: 5 }}>ini</span> : null}</td>
                  <td className="num muted">{man(s.sales)}</td>
                  <td className="num" style={{ color: "var(--warn)" }}>{s.actualCostRate}%</td>
                  <td className="num" style={{ color: "var(--purple)" }}>{s.laborRate}%</td>
                  <td>
                    <span style={{ display: "flex", height: 14, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 110 }} title={`原価${s.actualCostRate}% + 人件費${s.laborRate}%`}>
                      <span style={{ width: `${(s.actualCostRate / maxFl) * 100}%`, background: "var(--warn)" }} />
                      <span style={{ width: `${(s.laborRate / maxFl) * 100}%`, background: "var(--purple)" }} />
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: flColor(s.realFl) }}>{s.realFl}%</td>
                  <td className="num muted">{s.theoFl}%</td>
                  <td className="num" style={{ color: s.gapFl > 2 ? "var(--crit)" : s.gapFl > 0 ? "var(--warn)" : "var(--ok)" }}>{(s.gapFl >= 0 ? "+" : "▲") + Math.abs(s.gapFl).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          バー＝<span style={{ color: "var(--warn)" }}>実原価率</span>＋<span style={{ color: "var(--purple)" }}>人件費率</span>。実FL<b style={{ color: "var(--crit)" }}>65%超</b>かつ差(pt)が大きい店は、仕入ロスと人件費の両面で利益が削られています。原価改善インパクト試算・時間帯別人件費と併せて点検を。
        </div>
      </div>
    </div>
  );
}

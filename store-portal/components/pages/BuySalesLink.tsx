"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBuySalesLink } from "@/lib/buySalesLink";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

export default function BuySalesLink() {
  const r = useMemo(() => buildBuySalesLink(), []);

  const exportCsv = () => {
    const head = ["店舗", "イニ", "対象月数", "相関", "連動スコア", "先行月数", "最大先行乖離pt", "先行月"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.nMonths, s.corr, s.linkScore, s.overMonths.length, s.worstGap, s.overMonths.map((o) => `${o.m}月(+${o.gapIdx})`).join(" ")]);
    downloadCsv(`仕入売上連動診断_${todayTag()}`, [head, ...body]);
  };

  const scoreColor = (v: number) => (v < 50 ? "var(--crit)" : v < 65 ? "var(--warn)" : "var(--ok)");

  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name, nMonths: (s) => s.nMonths, corr: (s) => s.corr, overCount: (s) => s.overMonths.length,
  }, { text: (s) => s.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>仕入×売上 連動診断（月次）</h2>
        <span className="sp">
          店舗ごとに月次の<b>実仕入</b>と<b>売上</b>の連動（相関）を評価。売上が伸びないのに仕入だけ増えた月＝
          <b>仕入先行・在庫化・過剰発注</b>として検出します。連動スコアが低い店ほど、発注が売上に追随できていない疑い（{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.rows.length}</div><div className="roi-sum-k">診断店舗</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.avgCorr >= 0.5 ? "var(--ok)" : "var(--warn)" }}>{r.avgCorr}</div><div className="roi-sum-k">平均相関</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.flaggedStores}</div><div className="roi-sum-k">要注意店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ 相関＝月次の仕入と売上のピアソン相関（1に近いほど売上に連動）。先行月＝仕入指数が売上指数を15pt超で上回った月（各自平均=100）。
          発注タイミングで単月は振れるため、<b>複数月で先行している店</b>ほど恒常的な過剰発注・在庫化の疑いが濃くなります。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🔗</span>連動スコア（低い順＝要注意）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="仕入売上連動スコア（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="月数" k="nMonths" sort={sort} toggle={toggle} /><ThSort label="相関" k="corr" sort={sort} toggle={toggle} /><th style={{ minWidth: 110 }}>連動スコア</th><ThSort label="先行月" k="overCount" sort={sort} toggle={toggle} /><th style={{ textAlign: "left", minWidth: 180 }}>仕入先行の月（仕入−売上 指数pt）</th>
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td className="num muted">{s.nMonths}</td>
                  <td className="num" style={{ color: s.corr >= 0.5 ? "var(--ok)" : s.corr >= 0 ? "var(--warn)" : "var(--crit)" }}>{s.corr}</td>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ flex: 1, display: "flex", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                        <span style={{ width: `${s.linkScore}%`, background: scoreColor(s.linkScore) }} />
                      </span>
                      <span style={{ width: 28, textAlign: "right", fontSize: 12, fontWeight: 700, color: scoreColor(s.linkScore) }}>{s.linkScore}</span>
                    </span>
                  </td>
                  <td className="num" style={{ color: s.overMonths.length >= 2 ? "var(--crit)" : "var(--muted)" }}>{s.overMonths.length}</td>
                  <td style={{ textAlign: "left" }}>
                    {s.overMonths.length ? s.overMonths.map((o) => (
                      <span key={o.m} className="roi-pill" style={{ marginRight: 4, color: "var(--crit)" }}>{o.m}月 +{o.gapIdx}</span>
                    )) : <span style={{ color: "var(--muted)", fontSize: 12 }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          連動スコアが低く<b style={{ color: "var(--crit)" }}>先行月が複数ある店</b>は、発注量が需要に合っていない可能性大。該当月の発注・納品・棚卸を遡って点検すると、過剰在庫・ロスの発生源を特定しやすいです。
        </div>
      </div>
    </div>
  );
}

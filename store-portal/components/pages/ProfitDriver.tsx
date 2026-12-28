"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildProfitDriver, type DriverKey } from "@/lib/profitDriver";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

const DCOLOR: Record<DriverKey, string> = { cost: "var(--warn)", labor: "var(--blue)", tanka: "var(--purple)", kyaku: "var(--ok)" };

export default function ProfitDriver() {
  const r = useMemo(() => buildProfitDriver(), []);
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, opRate: (s) => s.opRate, impact: (s) => s.top.impact,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "営業利益率%", "最優先ドライバー", "改善ポテンシャル(円)", "アクション"];
    const body = r.stores.map((s) => [s.name, s.opRate, s.top.lab, s.top.impact, s.top.action]);
    downloadCsv(`利益ドライバー診断_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>利益ドライバー統合診断</h2>
        <span className="sp">
          店舗別P&L・客単価・前年比を統合し、各店の営業利益を<b>最も改善できる打ち手</b>（原価／人件費／客単価／客数のどれか）を<b>円換算</b>で自動診断。
          「何から手をつけるか」を店舗ごとに提示します（{r.period}・税抜）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 利益改善ポテンシャル（各店の最優先ドライバー実行時・年換算）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ok)", lineHeight: 1.1 }}>{oku(r.grandUpside)}</div>
        </div>
        <div className="roi-sum">
          {r.driverTotals.map((d) => (
            <div key={d.key} className="roi-sum-c">
              <div className="roi-sum-v" style={{ color: DCOLOR[d.key] }}>{man(d.total)}</div>
              <div className="roi-sum-k">{d.lab}<br /><span className="muted">最優先{d.count}店</span></div>
            </div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 各店で原価率・人件費率・客単価を<b>全社中央値</b>まで、前年割れ店は客数を<b>前年並み</b>に戻した場合の利益改善額を試算し、最大のものを「最優先ドライバー」に。中央値：原価{r.med.cost}%／人件費{r.med.labor}%／客単価¥{r.med.tanka.toLocaleString()}。あくまで優先順位づけの目安です。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>店舗別 最優先ドライバー（改善ポテンシャル順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別利益ドライバー（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="営業利益率" k="opRate" sort={sort} toggle={toggle} />
                <th>最優先</th>
                <ThSort label="改善ポテンシャル" k="impact" sort={sort} toggle={toggle} />
                <th style={{ textAlign: "left", minWidth: 280 }}>打ち手</th>
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num" style={{ color: s.opRate >= 0 ? "var(--fg)" : "var(--crit)" }}>{s.opRate}%</td>
                  <td className="num"><span className="roi-pill" style={{ color: DCOLOR[s.top.key], borderColor: DCOLOR[s.top.key] }}>{s.top.lab}</span></td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>{man(s.top.impact)}</td>
                  <td style={{ textAlign: "left", fontSize: 12, color: "var(--muted)" }}>{s.top.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ 「打ち手」は最優先ドライバーの具体策。原価＝<span style={{ color: "var(--warn)" }}>原価率ベンチマーク</span>、人件費＝<span style={{ color: "var(--blue)" }}>人件費・FL</span>、客単価＝<span style={{ color: "var(--purple)" }}>客単価の分布</span>、客数＝集客・販促の各ページで深掘りできます。改善額は中央値到達を前提にした上限目安で、実行可能性は店の事情を加味してください。
        </div>
      </div>
    </div>
  );
}

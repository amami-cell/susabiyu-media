"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { buildGrossRecovery } from "@/lib/grossRecovery";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";

export default function GrossRecovery() {
  const r = useMemo(() => buildGrossRecovery(), []);
  const [target, setTarget] = useState<number>(r.companyGm25); // 既定＝前年全社粗利率

  const upliftOf = (sales26: number, gm26: number) => Math.max(0, ((target - gm26) / 100) * sales26);
  const perStore = useMemo(() =>
    r.rows.map((s) => ({ ...s, uplift: upliftOf(s.sales26, s.gm26) }))
      .filter((s) => s.uplift > 0)
      .sort((a, b) => b.uplift - a.uplift)
  , [r.rows, target]);
  const totalUplift = perStore.reduce((a, s) => a + s.uplift, 0);
  const { q, setQ, sort, toggle, view } = useTableSort(perStore, {
    name: (s) => s.name, sales26: (s) => s.sales26, gm25: (s) => s.gm25, gm26: (s) => s.gm26, gmGap: (s) => s.gmGap, uplift: (s) => s.uplift,
  }, { text: (s) => s.name, initialKey: "uplift", initialDir: -1 });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "今年売上", "前年粗利率%", "今年粗利率%", `目標${target}%までの利益回復`];
    const body = perStore.map((s) => [s.name, s.ini ? "○" : "", s.sales26, s.gm25, s.gm26, Math.round(s.uplift)]);
    downloadCsv(`粗利率リカバリー試算_${todayTag()}`, [head, ...body]);
  };

  const sliderMin = Math.floor(Math.min(r.companyGm25, r.companyGm26));
  const sliderMax = Math.ceil(Math.max(r.companyGm25, r.companyGm26)) + 3;
  const maxUp = Math.max(1, ...perStore.map((s) => s.uplift));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>粗利率リカバリー 試算</h2>
        <span className="sp">
          利益ブリッジの「粗利率(原価)悪化」を<b>「どこまで戻せばいくら戻るか」</b>に転換。
          目標粗利率を動かすと、各店の利益回復額＝(目標−今年粗利率)×今年売上 を即時試算。既定＝前年水準（{r.companyGm25}%）への復元（{r.storeCount}店）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: "var(--muted)", whiteSpace: "nowrap" }}>目標 粗利率</span>
          <input type="range" min={sliderMin} max={sliderMax} step={0.5} value={target} onChange={(e) => setTarget(Number(e.target.value))} style={{ flex: 1, minWidth: 200, accentColor: "var(--ok)" }} aria-label="目標粗利率" />
          <span style={{ fontSize: 22, fontWeight: 800, color: "var(--ok)", minWidth: 70, textAlign: "right" }}>{target.toFixed(1)}%</span>
          <span style={{ display: "flex", gap: 6 }}>
            <button className="exp-btn" onClick={() => setTarget(r.companyGm26)}>今年({r.companyGm26}%)</button>
            <button className="exp-btn" onClick={() => setTarget(r.companyGm25)}>前年({r.companyGm25}%)</button>
          </span>
        </div>
        <div style={{ textAlign: "center", padding: "4px 0 6px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>目標{target.toFixed(1)}%到達時の 全社 利益回復額（該当{perStore.length}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ok)", lineHeight: 1.1 }}>＋{oku(totalUplift)}円</div>
        </div>
        <div className="roi-note" style={{ marginTop: 6 }}>
          全社 粗利率は前年<b>{r.companyGm25}%</b>→今年<b style={{ color: "var(--crit)" }}>{r.companyGm26}%</b>（{(r.companyGm26 - r.companyGm25).toFixed(1)}pt）。
          ※ 人件費・販管費を一定とした<b>上限の試算</b>。前年水準が全店に妥当な目標とは限らず（業態・原価構造差）、他のリカバリー／改善試算ページとは<b>同じ利益源の別角度のため合算できません</b>。原価率改善（仕入・歩留まり・メニュー）とプライスで到達可能性を検討。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📈</span>店舗別 利益回復額（目標{target.toFixed(1)}%・大きい順）</h3>
        {perStore.length === 0 ? (
          <div className="roi-note">今年粗利率が目標{target.toFixed(1)}%を上回っている店のみで、回復対象はありません。目標を上げてください。</div>
        ) : (
          <>
          <TableFilter q={q} setQ={setQ} count={view.length} total={perStore.length} />
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="粗利率リカバリー（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead>
                <tr>
                  <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                  <ThSort label="今年売上" k="sales26" sort={sort} toggle={toggle} />
                  <ThSort label="前年粗利率" k="gm25" sort={sort} toggle={toggle} />
                  <ThSort label="今年粗利率" k="gm26" sort={sort} toggle={toggle} />
                  <ThSort label="差pt" k="gmGap" sort={sort} toggle={toggle} />
                  <th style={{ minWidth: 150 }}>回復額</th>
                  <ThSort label="金額" k="uplift" sort={sort} toggle={toggle} />
                </tr>
              </thead>
              <tbody>
                {view.map((s) => (
                  <tr key={s.cd}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                    <td className="num muted">{man(s.sales26)}</td>
                    <td className="num muted">{s.gm25}%</td>
                    <td className="num" style={{ color: s.gmGap < 0 ? "var(--crit)" : "var(--ok)" }}>{s.gm26}%</td>
                    <td className="num" style={{ color: s.gmGap < -2 ? "var(--crit)" : s.gmGap < 0 ? "var(--warn)" : "var(--ok)" }}>{(s.gmGap >= 0 ? "+" : "") + s.gmGap}</td>
                    <td>
                      <span style={{ display: "block", height: 13, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                        <span style={{ display: "block", height: "100%", width: `${(s.uplift / maxUp) * 100}%`, background: "var(--ok)" }} />
                      </span>
                    </td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>＋{man(s.uplift)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
        <div className="roi-note">回復額＝(目標粗利率−今年粗利率)×今年売上。今年粗利率が目標未満の店のみ計上。粗利率が大きく落ちた×売上規模の大きい店ほどインパクト大。</div>
      </div>
    </div>
  );
}

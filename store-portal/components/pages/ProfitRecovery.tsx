"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { buildProfitRecovery } from "@/lib/profitRecovery";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const LEV_COLOR: Record<string, string> = { "原価": "var(--warn)", "人件費": "var(--purple)", "売上": "var(--blue)" };

export default function ProfitRecovery() {
  const r = useMemo(() => buildProfitRecovery(), []);

  const exportCsv = () => {
    const head = ["店舗", "イニ", "原価削減余地", "人件費最適化余地", "売上回復余地", "合計", "主打ち手"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.costSave, s.laborSave, s.salesSave, s.total, s.topLever]);
    downloadCsv(`統合利益リカバリー_${todayTag()}`, [head, ...body]);
  };

  const maxTotal = Math.max(1, ...r.rows.map((s) => s.total));
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name, costSave: (s) => s.costSave, laborSave: (s) => s.laborSave, salesSave: (s) => s.salesSave, total: (s) => s.total,
  }, { text: (s) => s.name, initialKey: "total", initialDir: -1 });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>統合利益リカバリー（実原価ベース）</h2>
        <span className="sp">
          各店の利益余地を<b>①原価削減</b>（実原価率→ベスト水準）<b>②人件費最適化</b>（人件費率→ベスト{r.bestLaborRate}%）
          <b>③売上回復</b>（前年割れ分の粗利）の3レバーで金額化し、<b>打ち手を優先順位化</b>。実仕入のあるイニシエート店で算定（{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 利益リカバリー余地（3レバー合計・{r.rows.length}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ok)", lineHeight: 1.1 }}>＋{oku(r.totAll)}円</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: LEV_COLOR["原価"] }}>＋{man(r.totCost)}</div><div className="roi-sum-k">① 原価削減</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: LEV_COLOR["人件費"] }}>＋{man(r.totLabor)}</div><div className="roi-sum-k">② 人件費最適化</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: LEV_COLOR["売上"] }}>＋{man(r.totSales)}</div><div className="roi-sum-k">③ 売上回復(粗利)</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>＋{oku(r.totAll)}</div><div className="roi-sum-k">合計</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          ※ ①実原価率→全社ベスト水準（理論を下回らない）②人件費率→ベスト25%ile（{r.bestLaborRate}%）③前年同月割れ分×粗利率（共通月）。
          原価・人件費の削減は利益に直結、売上回復は粗利分を計上。<b>いずれも上限の目安（同時達成は非現実的）</b>で、業態差・立地差があります。①の原価は実仕入ベース（飲放の酒類仕入を含み高め）。<b>「粗利率リカバリー試算」「原価改善インパクト」「利益改善ポテンシャル」と同じ利益源を別角度で見ているため合算できません</b>。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🛟</span>店舗別 リカバリー余地と主打ち手（合計の大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 利益リカバリー（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <th>主打ち手</th><th style={{ minWidth: 160 }}>構成（原価/人件費/売上）</th>
                <ThSort label="① 原価" k="costSave" sort={sort} toggle={toggle} />
                <ThSort label="② 人件費" k="laborSave" sort={sort} toggle={toggle} />
                <ThSort label="③ 売上" k="salesSave" sort={sort} toggle={toggle} />
                <ThSort label="合計" k="total" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const w = (v: number) => `${(v / maxTotal) * 100}%`;
                return (
                  <tr key={s.cd}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                    <td className="num"><span className="roi-pill" style={{ color: LEV_COLOR[s.topLever] }}>{s.topLever}</span></td>
                    <td>
                      <span style={{ display: "flex", height: 13, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 100 }} title={`原価${man(s.costSave)}/人件費${man(s.laborSave)}/売上${man(s.salesSave)}`}>
                        <span style={{ width: w(s.costSave), background: LEV_COLOR["原価"] }} />
                        <span style={{ width: w(s.laborSave), background: LEV_COLOR["人件費"] }} />
                        <span style={{ width: w(s.salesSave), background: LEV_COLOR["売上"] }} />
                      </span>
                    </td>
                    <td className="num muted">{s.costSave > 0 ? man(s.costSave) : "—"}</td>
                    <td className="num muted">{s.laborSave > 0 ? man(s.laborSave) : "—"}</td>
                    <td className="num muted">{s.salesSave > 0 ? man(s.salesSave) : "—"}</td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>＋{man(s.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          バーの内訳＝<span style={{ color: LEV_COLOR["原価"] }}>原価</span>／<span style={{ color: LEV_COLOR["人件費"] }}>人件費</span>／<span style={{ color: LEV_COLOR["売上"] }}>売上</span>。
          店ごとに「まず効く打ち手（主打ち手）」が違います。上位店×主打ち手から着手すると、全社利益へのインパクトが最大化します。
        </div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { buildCostImpact } from "@/lib/costImpact";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

export default function CostImpact() {
  const r = useMemo(() => buildCostImpact(), []);
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name, sales: (s) => s.sales, actualRate: (s) => s.actualRate, theoRate: (s) => s.theoRate,
    bestRate: (s) => s.bestRate, saveBest: (s) => s.saveBest, saveTheo: (s) => s.saveTheo,
  }, { text: (s) => s.name, initialKey: "saveBest", initialDir: -1 });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "税抜売上", "実原価率%", "理論原価率%", "目標(ベスト)%", "利益インパクト_ベスト水準", "利益インパクト_理論まで"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.sales, s.actualRate, s.theoRate, s.bestRate, s.saveBest, s.saveTheo]);
    downloadCsv(`原価改善インパクト_${todayTag()}`, [head, ...body]);
  };

  const maxSave = Math.max(1, ...r.rows.map((s) => s.saveBest));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>原価改善インパクト試算</h2>
        <span className="sp">
          各店の<b>実原価率</b>（Infomart実仕入）を、<b>同業態ベスト水準</b>（全社実原価率の上位25%＝{r.bestRate}%、ただし理論を下回らない）または<b>理論原価</b>まで下げられた場合の
          <b>利益押し上げ額</b>を試算。原価削減は売上一定ならそのまま営業利益に効きます。{r.periodLabel}・実仕入のある{r.rows.length}店で算定。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>利益押し上げポテンシャル（ベスト水準まで・{r.periodLabel}・{r.rows.length}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ok)", lineHeight: 1.1 }}>＋{man(r.totSaveBest)}円</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>理論原価まで寄せれば最大 ＋{man(r.totSaveTheo)}円</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(r.totSales)}</div><div className="roi-sum-k">税抜売上</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{oku(r.totActual)}</div><div className="roi-sum-k">実仕入</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{oku(r.totTheo)}</div><div className="roi-sum-k">理論原価</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>＋{man(r.totSaveBest)}</div><div className="roi-sum-k">ベスト水準で</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>＋{man(r.totSaveTheo)}</div><div className="roi-sum-k">理論まで(上限)</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          ※ ベスト水準＝全社の実原価率25パーセンタイル（{r.bestRate}%）。それ自体が理論原価を下回る店は理論原価を目標に。
          利益インパクト＝売上×（実原価率−目標原価率）。実仕入がInfomart未経由の月は過小評価になる場合があります（原価管理の目安）。
          実原価率は飲み放題等の酒類仕入を含み高めに出る点、また「統合利益リカバリー」「粗利率リカバリー試算」と<b>同じ利益源を別角度で見ているため合算できない</b>点に注意。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">💰</span>店舗別 改善インパクト（ベスト水準まで寄せた時の利益押し上げ・大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 原価改善インパクト（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="税抜売上" k="sales" sort={sort} toggle={toggle} />
                <ThSort label="実原価率" k="actualRate" sort={sort} toggle={toggle} />
                <ThSort label="理論原価率" k="theoRate" sort={sort} toggle={toggle} />
                <ThSort label="目標(ベスト)" k="bestRate" sort={sort} toggle={toggle} />
                <th style={{ minWidth: 120 }}>インパクト</th>
                <ThSort label="ベスト水準で" k="saveBest" sort={sort} toggle={toggle} />
                <ThSort label="理論まで" k="saveTheo" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td className="num muted">{man(s.sales)}</td>
                  <td className="num" style={{ color: s.actualRate > s.theoRate ? "var(--crit)" : "var(--ok)" }}>{s.actualRate}%</td>
                  <td className="num muted">{s.theoRate}%</td>
                  <td className="num muted">{s.bestRate}%</td>
                  <td>
                    <span style={{ display: "flex", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 70 }} title={`ベスト水準で ${man(s.saveBest)}円`}>
                      <span style={{ width: `${(s.saveBest / maxSave) * 100}%`, background: "var(--ok)" }} />
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>{s.saveBest > 0 ? "＋" + man(s.saveBest) : "—"}</td>
                  <td className="num muted">{s.saveTheo > 0 ? "＋" + man(s.saveTheo) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          上位数店でインパクトの大半を占めます。<b style={{ color: "var(--crit)" }}>実原価率が理論を大きく上回る店</b>から、棚卸・発注精度・レシピ原価・歩留まりの点検に着手すると費用対効果が高いです。
        </div>
      </div>
    </div>
  );
}

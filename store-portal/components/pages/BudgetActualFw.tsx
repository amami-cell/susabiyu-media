"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBudgetActualFw } from "@/lib/budgetActualFw";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

const achvColor = (v: number) => (v >= 100 ? "var(--ok)" : v >= 95 ? "var(--warn)" : "var(--crit)");

export default function BudgetActualFw() {
  const r = useMemo(() => buildBudgetActualFw(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, actSales: (s) => s.actSales, budSales: (s) => s.budSales,
    salesAchv: (s) => s.salesAchv, diff: (s) => s.actSales - s.budSales,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "売上実績", "売上予算", "売上達成率%", "予算差"];
    const body = r.stores.map((s) => [s.name, s.actSales, s.budSales, s.salesAchv, s.actSales - s.budSales]);
    downloadCsv(`予実管理_FW予算_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>予実管理（FW実予算）</h2>
        <span className="sp">
          FWに登録された<b>実予算</b>（月別予算）と実績P&L（{r.period}・税抜）を突き合わせ、<b>店舗別の売上予算達成率</b>を可視化。
          従来の目標ベース予実と違い、現場が立てた<b>FWの実予算</b>との差が分かります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 売上予算達成率（{r.period}・{t.stores}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: achvColor(t.salesAchv), lineHeight: 1.1 }}>{t.salesAchv}%</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>実績 {oku(t.actSales)} / 予算 {oku(t.budSales)}</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: achvColor(t.salesAchv) }}>{t.salesAchv}%</div><div className="roi-sum-k">売上達成率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(t.actSales)}</div><div className="roi-sum-k">売上実績</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(t.budSales)}</div><div className="roi-sum-k">売上予算</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v"><span style={{ color: "var(--ok)" }}>{r.hitSales}</span><span style={{ fontSize: 14, color: "var(--muted)" }}> / {r.missSales}</span></div><div className="roi-sum-k">達成店 / 未達店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ FW月別予算のうち確実に入力されている<b>売上予算</b>を対象（人件費・FL・粗利・利益の予算は入力が不完全なため本ページでは扱いません。コスト管理は「店舗別P&L」「人件費・FL」ページで実績ベースに）。
          売上達成率＝実績÷予算（100%超＝予算超過達成）。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>店舗別 予実（売上未達 上位）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別予実（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="売上実績" k="actSales" sort={sort} toggle={toggle} /><ThSort label="売上予算" k="budSales" sort={sort} toggle={toggle} /><th style={{ minWidth: 150 }}>達成率</th><ThSort label="達成率" k="salesAchv" sort={sort} toggle={toggle} /><ThSort label="予算差" k="diff" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const diff = s.actSales - s.budSales;
                return (
                  <tr key={s.cd}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                    <td className="num muted">{man(s.actSales)}</td>
                    <td className="num muted">{man(s.budSales)}</td>
                    <td>
                      <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                        <span style={{ display: "block", height: "100%", width: `${Math.min(100, (s.salesAchv / 120) * 100)}%`, background: achvColor(s.salesAchv) }} />
                      </span>
                    </td>
                    <td className="num roi-final" style={{ color: achvColor(s.salesAchv) }}>{s.salesAchv}%</td>
                    <td className="num" style={{ color: diff >= 0 ? "var(--ok)" : "var(--crit)" }}>{diff >= 0 ? "+" : "▲"}{man(Math.abs(diff))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 達成率バー＝売上予算達成率（緑≧100%／黄95-100%／赤95%未満）。予算差＝実績−予算。売上未達（赤）の店は、集客・客単価の回復を「損益分岐点」「利益ドライバー診断」ページで深掘りできます。</div>
      </div>
    </div>
  );
}

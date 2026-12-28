"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBreakeven } from "@/lib/breakeven";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

const STAT: Record<string, { lab: string; color: string }> = {
  crit: { lab: "赤字", color: "var(--crit)" },
  warn: { lab: "要注意", color: "var(--warn)" },
  ok: { lab: "健全", color: "var(--ok)" },
};
const smLabel = (sm: number) => (sm <= -900 ? "赤字" : `${sm}%`);

export default function Breakeven() {
  const r = useMemo(() => buildBreakeven(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, sales: (s) => s.sales, bep: (s) => s.bep, safetyMargin: (s) => s.safetyMargin,
    marginRate: (s) => s.marginRate, status: (s) => STAT[s.status].lab,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "売上税抜", "損益分岐点売上", "BEP達成率%", "安全余裕率%", "粗利率%", "判定"];
    const body = r.stores.map((s) => [s.name, s.sales, s.bep, s.bepRate, s.safetyMargin <= -900 ? "赤字" : s.safetyMargin, s.marginRate, STAT[s.status].lab]);
    downloadCsv(`損益分岐点_安全余裕率_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>損益分岐点・安全余裕率</h2>
        <span className="sp">
          店舗別P&L（{r.period}・税抜）から、各店の<b>損益分岐点売上高</b>（利益ゼロになる売上）と<b>安全余裕率</b>（あと何%売上が落ちると赤字か）を計算。
          撤退・投資・固定費見直しの判断材料になります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 安全余裕率（{r.period}・{t.stores}店）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: t.safetyMargin >= 15 ? "var(--ok)" : "var(--warn)", lineHeight: 1.1 }}>{t.safetyMargin}%</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>損益分岐点売上 {oku(t.bep)}（実売上 {oku(t.sales)}）</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(t.bep)}</div><div className="roi-sum-k">損益分岐点売上</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.safetyMargin >= 15 ? "var(--ok)" : "var(--warn)" }}>{t.safetyMargin}%</div><div className="roi-sum-k">安全余裕率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.warn}</div><div className="roi-sum-k">要注意店<br /><span className="muted">余裕率15%未満</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.crit}</div><div className="roi-sum-k">赤字店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 損益分岐点売上＝固定費（人件費＋販管費）÷粗利率。安全余裕率＝（実売上−損益分岐点）÷実売上＝<b>あと何%売上が落ちると赤字になるか</b>。
          15%未満は景気・季節変動で赤字化しやすい要注意店。利益は本部費・償却控除前の店舗段階。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">⚖️</span>店舗別 安全余裕率（危険な店 上位）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別損益分岐点（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="売上" k="sales" sort={sort} toggle={toggle} /><ThSort label="損益分岐点" k="bep" sort={sort} toggle={toggle} /><th style={{ minWidth: 130 }}>安全余裕率</th><ThSort label="余裕率" k="safetyMargin" sort={sort} toggle={toggle} /><ThSort label="粗利率" k="marginRate" sort={sort} toggle={toggle} /><ThSort label="判定" k="status" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const w = Math.max(0, Math.min(100, (s.safetyMargin / 40) * 100)); // 0-40%で満幅
                return (
                  <tr key={s.cd}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                    <td className="num muted">{man(s.sales)}</td>
                    <td className="num muted">{man(s.bep)}</td>
                    <td>
                      <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                        <span style={{ display: "block", height: "100%", width: `${w}%`, background: STAT[s.status].color }} />
                      </span>
                    </td>
                    <td className="num roi-final" style={{ color: STAT[s.status].color }}>{smLabel(s.safetyMargin)}</td>
                    <td className="num muted">{s.marginRate}%</td>
                    <td className="num"><span className="roi-pill" style={{ color: STAT[s.status].color, borderColor: STAT[s.status].color }}>{STAT[s.status].lab}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ バー＝安全余裕率（赤=赤字／黄=15%未満／緑=健全）。上位＝最も危険な店。
          要注意・赤字の店は、<b>固定費（人件費・家賃）の見直し</b>か<b>売上回復（集客・客単価）</b>のどちらで損益分岐点を下げるかを、P&L・人件費・客単価ページで具体化できます。
        </div>
      </div>
    </div>
  );
}

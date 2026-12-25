"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildProfitTrend } from "@/lib/profitTrend";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const yen = (n: number) => (n > 0 ? "¥" + Math.round(n).toLocaleString() : "–");
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

export default function ProfitTrend() {
  const r = useMemo(() => buildProfitTrend(), []);
  const first = r.company[0], last = r.company[r.company.length - 1];
  const maxOp = Math.max(1, ...r.company.map((c) => c.opRate));
  const worstRows = useMemo(() => r.worst.slice(0, 40), [r]);
  const { q, setQ, sort, toggle, view } = useTableSort(worstRows, {
    name: (s) => s.name,
    opEarly: (s) => s.opEarly,
    opLate: (s) => s.opLate,
    opDelta: (s) => s.opDelta,
    flDelta: (s) => s.flDelta,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["月", "売上", "FL率%", "利益率%", "人時売上高"];
    const body = r.company.map((c) => [`${c.m}月`, Math.round(c.sales), c.flRate, c.opRate, c.jiUriage]);
    downloadCsv(`月次利益FL人時トレンド_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>月次 利益・FL・人時トレンド</h2>
        <span className="sp">
          2026年内の<b>月次推移</b>（利益率・FL比率・人時売上高）で全社の流れを掴み、<b>利益率が悪化しつつある店</b>を早期に抽出。
          通期の合算では見えない「直近の失速」を捉えます。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 店舗利益率（直近 {last?.m}月）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: last && first && last.opRate >= first.opRate ? "var(--ok)" : "var(--warn)", lineHeight: 1.1 }}>{last?.opRate}%</div>
          {first && last && <div style={{ fontSize: 12, color: "var(--muted)" }}>{first.m}月 {first.opRate}% → {last.m}月 {last.opRate}%</div>}
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{last?.flRate}%</div><div className="roi-sum-k">FL比率（直近）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{last?.opRate}%</div><div className="roi-sum-k">利益率（直近）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{yen(last?.jiUriage ?? 0)}</div><div className="roi-sum-k">人時売上高（直近）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.worsenCount}</div><div className="roi-sum-k">利益率 悪化店</div></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📈</span>全社 月次推移</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="全社月次推移（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th className="rowh" style={{ textAlign: "left" }}>月</th><th>売上</th><th>FL比率</th><th style={{ minWidth: 140 }}>利益率</th><th>利益率</th><th>人時売上高</th></tr></thead>
            <tbody>
              {r.company.map((c) => (
                <tr key={c.m}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{c.m}月</td>
                  <td className="num muted">{man(c.sales)}</td>
                  <td className="num muted">{c.flRate}%</td>
                  <td>
                    <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                      <span style={{ display: "block", height: "100%", width: `${(c.opRate / maxOp) * 100}%`, background: "var(--ok)" }} />
                    </span>
                  </td>
                  <td className="num roi-final">{c.opRate}%</td>
                  <td className="num muted">{yen(c.jiUriage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 月次の全社利益率・FL比率・人時売上高。右肩下がりなら全社的な失速、特定月の急変はイベント・季節要因や原価/人件費の変化を確認。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">⚠️</span>利益率が悪化している店（序盤3ヶ月→直近3ヶ月）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={worstRows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="悪化店（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="序盤 利益率" k="opEarly" sort={sort} toggle={toggle} /><ThSort label="直近 利益率" k="opLate" sort={sort} toggle={toggle} /><ThSort label="利益率変化" k="opDelta" sort={sort} toggle={toggle} /><th>FL 序盤→直近</th><ThSort label="FL変化" k="flDelta" sort={sort} toggle={toggle} /></tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num muted">{s.opEarly}%</td>
                  <td className="num roi-final">{s.opLate}%</td>
                  <td className="num" style={{ color: s.opDelta < 0 ? "var(--crit)" : s.opDelta > 0 ? "var(--ok)" : "var(--fg)" }}>{s.opDelta > 0 ? "+" : ""}{s.opDelta}pt</td>
                  <td className="num muted">{s.flEarly}→{s.flLate}%</td>
                  <td className="num" style={{ color: s.flDelta > 0 ? "var(--crit)" : s.flDelta < 0 ? "var(--ok)" : "var(--fg)" }}>{s.flDelta > 0 ? "+" : ""}{s.flDelta}pt</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 序盤3ヶ月と直近3ヶ月の平均利益率の差。マイナス（赤）＝失速中。FL変化がプラス（コスト悪化）を伴う店は原価・人件費、FL変化なしで利益率だけ落ちた店は売上・販管費を確認。上位40店を表示。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildLaborMetrics } from "@/lib/laborMetrics";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const h = (n: number) => Math.round(n).toLocaleString() + "h";

export default function LaborFl() {
  const r = useMemo(() => buildLaborMetrics(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, jiUriage: (s) => s.jiUriage, laborRate: (s) => s.laborRate,
    roudouBunpai: (s) => s.roudouBunpai, jiSeisan: (s) => s.jiSeisan, hours: (s) => s.hours, flRate: (s) => s.flRate,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "売上税抜", "人件費", "人件費率%", "総人時h", "人時売上高", "人時生産性", "労働分配率%", "FL率%"];
    const body = r.stores.map((s) => [s.name, s.sales, s.jinkenhi, s.laborRate, Math.round(s.hours), s.jiUriage, s.jiSeisan, s.roudouBunpai, s.flRate]);
    downloadCsv(`人件費FL労働生産性_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>人件費・FL・労働生産性</h2>
        <span className="sp">
          FWの<b>レイバーコントロール</b>（{r.period}・{t.stores}店・税抜）から、人件費だけでなく<b>労働時間（人時）</b>の実データを収集。
          原価率では見えない<b>人時売上高・労働分配率・人件費率</b>で、店舗の人の使い方（生産性）を可視化します。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 人時売上高（1人1時間あたり売上・{r.period}）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>{yen(t.jiUriage)}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>総労働時間 {h(t.hours)} ・ 人件費 {man(t.jinkenhi)}</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{t.laborRate}%</div><div className="roi-sum-k">人件費率<br /><span className="muted">対売上</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.roudouBunpai <= 50 ? "var(--ok)" : "var(--warn)" }}>{t.roudouBunpai}%</div><div className="roi-sum-k">労働分配率<br /><span className="muted">人件費/粗利</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{yen(t.jiSeisan)}</div><div className="roi-sum-k">人時生産性<br /><span className="muted">粗利/人時</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{yen(t.jiUriage)}</div><div className="roi-sum-k">人時売上高<br /><span className="muted">売上/人時</span></div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ <b>人時売上高</b>＝売上÷総労働時間。高いほど少ない人手で売れている＝生産性が高い（目安5,000円以上）。
          <b>労働分配率</b>＝人件費÷粗利。50%超は人件費が粗利を圧迫。人件費率（対売上）と合わせ、<b>シフト過多</b>か<b>低単価</b>かを見分けられます。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">⏱️</span>店舗別 労働生産性（人時売上高順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別労働生産性（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <th style={{ minWidth: 140 }}>人時売上高</th>
                <ThSort label="人時売上高" k="jiUriage" sort={sort} toggle={toggle} />
                <ThSort label="人件費率" k="laborRate" sort={sort} toggle={toggle} />
                <ThSort label="労働分配率" k="roudouBunpai" sort={sort} toggle={toggle} />
                <ThSort label="人時生産性" k="jiSeisan" sort={sort} toggle={toggle} />
                <ThSort label="総人時" k="hours" sort={sort} toggle={toggle} />
                <ThSort label="FL率" k="flRate" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td>
                    <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 70 }}>
                      <span style={{ display: "block", height: "100%", width: `${(s.jiUriage / r.maxJiUriage) * 100}%`, background: s.jiUriage >= r.medJiUriage ? "var(--ok)" : "var(--blue)" }} />
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: s.jiUriage >= r.medJiUriage ? "var(--ok)" : "var(--fg)" }}>{yen(s.jiUriage)}</td>
                  <td className="num muted">{s.laborRate}%</td>
                  <td className="num" style={{ color: s.roudouBunpai <= 50 ? "var(--ok)" : s.roudouBunpai <= 60 ? "var(--warn)" : "var(--crit)" }}>{s.roudouBunpai}%</td>
                  <td className="num muted">{yen(s.jiSeisan)}</td>
                  <td className="num muted">{h(s.hours)}</td>
                  <td className="num muted">{s.flRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ バー＝人時売上高（中央値 {yen(r.medJiUriage)} 以上は緑）。労働分配率：緑=50%以下／黄=50-60%／赤=60%超。
          人時売上高が低く労働分配率が高い店＝<b>シフトの最適化余地</b>（ピーク集中・アイドル削減）。
          <b>「シフト最適化の示唆」ページと併せて</b>、どの曜日・時間帯の人時を削るべきか具体化できます。
        </div>
      </div>
    </div>
  );
}

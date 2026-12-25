"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildProfitLoss } from "@/lib/profitLoss";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

export default function ProfitLoss() {
  const r = useMemo(() => buildProfitLoss(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name,
    sales: (s) => s.sales,
    costRate: (s) => s.costRate,
    laborRate: (s) => s.laborRate,
    flRate: (s) => s.flRate,
    sgaTotal: (s) => s.sgaTotal,
    opProfit: (s) => s.opProfit,
    opRate: (s) => s.opRate,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "売上税抜", "原価率%", "人件費率%", "FL率%", "販管費", "営業利益", "営業利益率%"];
    const body = r.stores.map((s) => [s.name, s.ini ? "○" : "", s.sales, s.costRate, s.laborRate, s.flRate, s.sgaTotal, s.opProfit, s.opRate]);
    downloadCsv(`店舗別PL_${todayTag()}`, [head, ...body]);
  };

  // 全社コスト構造（原価/人件費/その他販管費/営業利益＝100%）
  const sgaRate = t.sales > 0 ? Math.round((t.sgaTotal / t.sales) * 1000) / 10 : 0;
  const seg = [
    { k: "cost", lab: "原価", v: t.costRate, color: "var(--warn)" },
    { k: "labor", lab: "人件費", v: t.laborRate, color: "var(--blue)" },
    { k: "sga", lab: "その他販管費", v: sgaRate, color: "var(--purple)" },
    { k: "op", lab: "営業利益", v: Math.max(0, t.opRate), color: "var(--ok)" },
  ];
  const segTot = seg.reduce((s, x) => s + x.v, 0) || 100;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗別P&L・営業利益</h2>
        <span className="sp">
          FWの<b>店舗別損益計算書</b>（{r.period}・税抜）から、売上→粗利→人件費→販管費→<b>店舗利益</b>までを実データで集計。
          原価率だけでは見えなかった<b>人件費・固定費込みの利益体質</b>が店舗別に分かります。
          （利益＝FWの「予想利益」＝本部費・減価償却 控除前の<b>店舗段階利益</b>。原価・人件費が未入力の{r.excluded}店は集計から除外）
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 店舗利益（{r.period}・{t.stores}店・本部費/償却控除前）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: t.opProfit >= 0 ? "var(--ok)" : "var(--crit)", lineHeight: 1.1 }}>{yen(t.opProfit)}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>店舗利益率 {t.opRate}% ・ 黒字{t.profitable}店／赤字{t.loss}店</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(t.sales)}</div><div className="roi-sum-k">売上（税抜）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{t.costRate}%</div><div className="roi-sum-k">原価率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{t.laborRate}%</div><div className="roi-sum-k">人件費率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.flRate <= 60 ? "var(--ok)" : "var(--warn)" }}>{t.flRate}%</div><div className="roi-sum-k">FL比率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{t.opRate}%</div><div className="roi-sum-k">店舗利益率</div></div>
        </div>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>売上100%の内訳</div>
          <div style={{ display: "flex", height: 22, borderRadius: 5, overflow: "hidden", gap: 2 }} role="img" aria-label={seg.map((s) => `${s.lab}${s.v}%`).join("、")}>
            {seg.map((s) => s.v > 0 && (
              <span key={s.k} title={`${s.lab} ${s.v}%`} style={{ width: `${(s.v / segTot) * 100}%`, background: s.color }} />
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 6 }}>
            {seg.map((s) => (
              <span key={s.k} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--muted)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} aria-hidden="true" />
                {s.lab} <b style={{ color: "var(--fg)" }}>{s.v}%</b>
              </span>
            ))}
          </div>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          ※ FL比率（原価＋人件費/売上）は飲食の収益性の要。一般に<b>60%以下</b>が健全ライン。原価率が同じでも人件費の重い店は利益が出にくく、ここで初めて見えます。
          店舗利益＝売上総利益−人件費−販管費（地代家賃・水道光熱・販促等）で、FWの「予想利益」行。<b>本部費・減価償却・金利は含みません</b>（＝店舗段階の貢献利益）。販管費の入力完全性は店により差があるため、利益額は目安として扱い、店舗間の相対比較とFL比率を主に見てください。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 損益（店舗利益順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別損益（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="売上" k="sales" sort={sort} toggle={toggle} /><ThSort label="原価率" k="costRate" sort={sort} toggle={toggle} /><ThSort label="人件費率" k="laborRate" sort={sort} toggle={toggle} /><th style={{ minWidth: 120 }}>FL比率</th><ThSort label="FL率" k="flRate" sort={sort} toggle={toggle} /><ThSort label="販管費" k="sgaTotal" sort={sort} toggle={toggle} /><ThSort label="店舗利益" k="opProfit" sort={sort} toggle={toggle} /><ThSort label="利益率" k="opRate" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td className="num muted">{man(s.sales)}</td>
                  <td className="num muted">{s.costRate}%</td>
                  <td className="num muted">{s.laborRate}%</td>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ flex: 1, display: "flex", height: 11, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 70 }}>
                        <span style={{ width: `${Math.min(100, s.costRate)}%`, background: "var(--warn)" }} />
                        <span style={{ width: `${Math.min(100 - s.costRate, s.laborRate)}%`, background: "var(--blue)" }} />
                      </span>
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: s.flRate <= 60 ? "var(--ok)" : s.flRate <= 65 ? "var(--warn)" : "var(--crit)" }}>{s.flRate}%</td>
                  <td className="num muted">{man(s.sgaTotal)}</td>
                  <td className="num roi-final" style={{ color: s.opProfit >= 0 ? "var(--ok)" : "var(--crit)" }}>{s.opProfit >= 0 ? "" : "▲"}{man(Math.abs(s.opProfit))}</td>
                  <td className="num" style={{ color: s.opRate >= 0 ? "var(--fg)" : "var(--crit)" }}>{s.opRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ FL比率バー＝<span style={{ color: "var(--warn)" }}>原価</span>＋<span style={{ color: "var(--blue)" }}>人件費</span>。緑=FL60%以下（健全）／黄=60-65%／赤=65%超（要改善）。
          営業利益の▲は赤字。赤字・FL超過の店は、原価（レシピ・ロス）か人件費（人時・シフト）のどちらが重いかをバーで見分けて手を打てます。
        </div>
      </div>
    </div>
  );
}

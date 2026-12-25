"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildTypeProfitBench } from "@/lib/typeProfitBench";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const yen = (n: number) => (n > 0 ? "¥" + Math.round(n).toLocaleString() : "–");
const pct = (n: number) => n + "%";
const diff1 = (n: number) => (n > 0 ? "+" : "") + n;

export default function TypeProfitBench() {
  const r = useMemo(() => buildTypeProfitBench(), []);
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name,
    type: (s) => s.type,
    flRate: (s) => s.flRate,
    flVsType: (s) => s.flVsType,
    opRate: (s) => s.opRate,
    opVsType: (s) => s.opVsType,
    jiUriage: (s) => s.jiUriage,
    tanka: (s) => s.tanka,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "業態", "原価率%", "人件費率%", "FL率%", "業態平均FL差", "利益率%", "業態平均利益差", "人時売上高", "客単価"];
    const body = r.stores.map((s) => [s.name, s.type, s.costRate, s.laborRate, s.flRate, s.flVsType, s.opRate, s.opVsType, s.jiUriage, s.tanka]);
    downloadCsv(`業態別利益生産性ベンチ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>業態別 利益・生産性ベンチマーク</h2>
        <span className="sp">
          業態（アラカルト型／宴会型／放題型 等）ごとに、<b>FL比率・利益率・人時売上高・客単価</b>の標準値を出し、各店の立ち位置を可視化（イニ{r.stores.length}店・{r.period}）。
          「同じ業態の中で自店はどうか」を基準に、強み・弱みが分かります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏷️</span>業態別 標準値（平均）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="業態別標準値（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><th className="rowh" style={{ textAlign: "left" }}>業態</th><th>店数</th><th>原価率</th><th>人件費率</th><th>FL比率</th><th>利益率</th><th>人時売上高</th><th>客単価</th></tr>
            </thead>
            <tbody>
              {r.types.map((t) => (
                <tr key={t.type}>
                  <td className="rowh" style={{ textAlign: "left" }}>{t.type}</td>
                  <td className="num muted">{t.count}</td>
                  <td className="num muted">{pct(t.avgCost)}</td>
                  <td className="num muted">{pct(t.avgLabor)}</td>
                  <td className="num roi-final" style={{ color: t.avgFl <= 60 ? "var(--ok)" : "var(--warn)" }}>{pct(t.avgFl)}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>{pct(t.avgOp)}</td>
                  <td className="num muted">{yen(t.avgJiUriage)}</td>
                  <td className="num muted">{yen(t.avgTanka)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          ※ 業態は各店の売上構成（アラカルト/ランチ/宴会/食べ放題/飲み放題）で自動分類。FL比率は業態で適正水準が異なる（放題型は原価高め・宴会型は客単価高め 等）ため、<b>同業態どうしの比較</b>が公平です。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別（業態内の立ち位置）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別業態内比較（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="業態" k="type" sort={sort} toggle={toggle} /><ThSort label="FL率" k="flRate" sort={sort} toggle={toggle} /><ThSort label="業態差" k="flVsType" sort={sort} toggle={toggle} /><ThSort label="利益率" k="opRate" sort={sort} toggle={toggle} /><ThSort label="業態差" k="opVsType" sort={sort} toggle={toggle} /><ThSort label="人時売上高" k="jiUriage" sort={sort} toggle={toggle} /><ThSort label="客単価" k="tanka" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="muted" style={{ fontSize: 12 }}>{s.type.replace("型", "")}</td>
                  <td className="num muted">{pct(s.flRate)}</td>
                  <td className="num" style={{ color: s.flVsType <= 0 ? "var(--ok)" : "var(--crit)" }}>{diff1(s.flVsType)}</td>
                  <td className="num roi-final">{pct(s.opRate)}</td>
                  <td className="num" style={{ color: s.opVsType >= 0 ? "var(--ok)" : "var(--crit)" }}>{diff1(s.opVsType)}</td>
                  <td className="num muted">{yen(s.jiUriage)}</td>
                  <td className="num muted">{yen(s.tanka)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 「業態差」＝業態平均との差（pt）。FLは<span style={{ color: "var(--ok)" }}>マイナス（平均より低い）＝緑＝優秀</span>、利益率は<span style={{ color: "var(--ok)" }}>プラス＝緑＝優秀</span>。同業態で差が大きい店は、優秀店のやり方を横展開できます。</div>
      </div>
    </div>
  );
}

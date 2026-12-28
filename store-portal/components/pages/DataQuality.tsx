"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildDataQuality } from "@/lib/dataQuality";
import { buildFreshness, overallFreshness } from "@/lib/freshness";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

export default function DataQuality() {
  const r = useMemo(() => buildDataQuality(), []);
  const fresh = useMemo(() => buildFreshness(), []);
  const freshAll = useMemo(() => overallFreshness(fresh), [fresh]);
  const fmtDate = (s: string | null) => (s ? s.slice(0, 10) : "—");
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, zeroCount: (x) => x.zeroCount, zeroSum: (x) => x.zeroSum,
    zeroShare: (x) => x.zeroShare ?? -Infinity, hiddenCost: (x) => x.hiddenCost,
    costRate: (x) => x.costRate ?? -Infinity,
  }, { text: (x) => x.name });
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };

  const exportCsv = () => {
    const head = ["店舗", "cd", "原価未登録件数", "原価未登録売上(税込)", "対売上%", "隠れ原価推計", "現原価率%", "上位未登録品目"];
    const body = r.rows.map((x) => [x.name, x.cd, x.zeroCount, Math.round(x.zeroSum), x.zeroShare != null ? x.zeroShare.toFixed(2) : "", Math.round(x.hiddenCost), x.costRate ?? "", x.topItems.map((z) => `${z.nm}(${yen(z.u)})`).join("・")]);
    downloadCsv(`データ品質_利益漏れ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>データ品質・利益漏れ</h2>
        <span className="sp">FWで<b>原価が未登録（0円原価・売上あり）</b>の商品を全社集計。原価率が実態より低く見える＝値付け・原価管理の判断を誤らせるため、<b>正しく登録した場合に粗利から差し引かれる概算（隠れ原価）</b>を金額化し是正優先度を提示。</span>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
          <Icon name="Clock" size={15} />データ鮮度（収集時刻）
          {freshAll.latest && (
            <span className="roi-pill" style={{ marginLeft: 8, color: freshAll.anyStale ? "var(--warn)" : "var(--ok)" }}>
              {freshAll.anyStale ? `要更新（最古 ${freshAll.oldestAgeDays}日前）` : `最新 ${fmtDate(freshAll.latest)}`}
            </span>
          )}
        </h3>
        <div className="fresh-grid">
          {fresh.map((f) => (
            <div key={f.key} className="fresh-cell">
              <div className="fresh-src">{f.label}</div>
              <div className="fresh-date" style={{ color: f.stale ? "var(--warn)" : "var(--fg)" }}>{fmtDate(f.latest)}</div>
              <div className="fresh-age">{f.ageDays == null ? "—" : `${f.ageDays}日前`}{f.stale && <span style={{ color: "var(--warn)", marginLeft: 4 }}>⚠要更新</span>}</div>
            </div>
          ))}
          {!fresh.length && <div className="muted" style={{ padding: 10 }}>収集時刻の記録があるソースがありません。</div>}
        </div>
        <div className="roi-note">※ 各データソースの最終収集時刻。14日以上経過したソースは「要更新」。数値の鮮度が判断の前提になるため、古い場合はFW/Infomartの再収集を推奨します。</div>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="TriangleAlert" size={15} />是正インパクト サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.totals.storesWithIssues}</div><div className="roi-sum-k">原価未登録のある店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.zeroCount.toLocaleString()}</div><div className="roi-sum-k">原価未登録 品目数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.zeroSum)}</div><div className="roi-sum-k">原価未登録 売上</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{man(r.totals.hiddenCost)}</div><div className="roi-sum-k">隠れ原価 推計</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 原価未登録＝原価0・売価&gt;0（席料/チャージ/値引/クーポン等の料金行は除外済み）。隠れ原価推計＝原価未登録売上(税抜)×全社平均原価率({r.avgCostRate.toFixed(1)}%)。これらに正しく原価を付けると<b>見かけ粗利は約{man(r.totals.hiddenCost)}過大評価</b>されている計算＝実態の原価率はこの分だけ高い。放置すると値付け・原価改善の判断を誤ります。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🧹</span>是正優先度 ランキング</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="データ品質 是正優先度（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="未登録件数" k="zeroCount" sort={sort} toggle={toggle} />
                <ThSort label="未登録売上税込" k="zeroSum" sort={sort} toggle={toggle} />
                <ThSort label="対売上%" k="zeroShare" sort={sort} toggle={toggle} />
                <ThSort label="隠れ原価推計" k="hiddenCost" sort={sort} toggle={toggle} />
                <ThSort label="現原価率" k="costRate" sort={sort} toggle={toggle} />
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>上位の未登録品目</th>
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button>{!x.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}</td>
                  <td className="num" style={{ color: x.zeroCount >= 15 ? "var(--crit)" : undefined }}>{x.zeroCount}</td>
                  <td className="num">{man(x.zeroSum)}</td>
                  <td className="num muted">{x.zeroShare != null ? x.zeroShare.toFixed(2) + "%" : "—"}</td>
                  <td className="num roi-final" style={{ color: "var(--crit)" }}>{man(x.hiddenCost)}</td>
                  <td className="num muted">{x.costRate != null ? x.costRate.toFixed(1) + "%" : "—"}</td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11 }}>{x.topItems.slice(0, 3).map((z) => z.nm).join("・")}{x.zeroCount > 3 ? ` ほか${x.zeroCount - 3}件` : ""}</td>
                </tr>
              ))}
              {r.rows.length === 0 && <tr><td colSpan={7} className="muted" style={{ padding: 16, textAlign: "center" }}>原価未登録の商品はありません（データ良好）。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 件数15以上は赤。店名クリックで店舗カルテ（0円原価の全件は許可・アラートでも確認可）。各店FWでこれらの商品に原価を登録すると、原価率・粗利・放題採算・ROIの全分析が実態に近づきます。</div>
      </div>
    </div>
  );
}

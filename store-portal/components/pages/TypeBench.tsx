"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildTypeBench } from "@/lib/typeBench";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const dPt = (n: number | null) => (n == null ? "—" : (n >= 0 ? "+" : "") + n.toFixed(1) + "pt");
const dYen = (n: number | null) => (n == null ? "—" : (n >= 0 ? "+" : "−") + "¥" + Math.abs(Math.round(n)).toLocaleString());

export default function TypeBench() {
  const r = useMemo(() => buildTypeBench(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };

  const exportCsv = () => {
    const head = ["業態タイプ", "店舗", "税抜売上", "原価率%", "対業態pt", "客単価", "対業態円", "客数前年比%", "対業態pt", "所見"];
    const body: (string | number)[][] = [];
    for (const g of r.groups) for (const x of g.rows) body.push([g.type, x.name, Math.round(x.salesPretax), x.costRate ?? "", x.costDelta != null ? x.costDelta.toFixed(1) : "", x.kyakutanka ?? "", x.tankaDelta != null ? Math.round(x.tankaDelta) : "", x.yoyKyaku ?? "", x.yoyDelta != null ? x.yoyDelta.toFixed(1) : "", x.flags.map((f) => f.text).join("／")]);
    downloadCsv(`業態別ベンチマーク_${todayTag()}`, [head, ...body]);
  };

  const flagCls = (k: string) => (k === "costHigh" || k === "tankaLow" || k === "yoyWeak" ? "roi-pill-stop" : "roi-pill-good");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>業態タイプ別ベンチマーク</h2>
        <span className="sp">店を<b>業態タイプ</b>（宴会型・食べ放題型・アラカルト型等）でグループ分けし、同業態内で<b>原価率・客単価・客数前年比</b>を比較。業態平均から外れた店を自動検出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Scale" size={15} />業態ピア比較サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totalStores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.groups.length}</div><div className="roi-sum-k">業態タイプ数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.outliers}</div><div className="roi-sum-k">要注意の外れ値店</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 業態タイプ＝カテゴリミックスの主要非アラカルト構成で分類。各指標の基準は<b>同業態の中央値</b>。原価率+2pt以上／客単価−12%以上／客数前年比−5pt以上を要注意として検出（逆方向は好調として表示）。業態が異なる店同士は比較しません。
        </div>
      </div>

      {r.groups.map((g) => (
        <div className="card" key={g.type}>
          <h3 style={{ marginTop: 2, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="emoji">🍽️</span>{g.type}<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{g.count}店</span>
            <span className="muted" style={{ fontWeight: 400, fontSize: 11.5, marginLeft: "auto" }}>業態中央値：原価率 {g.medCost.toFixed(1)}%・客単価 ¥{Math.round(g.medTanka).toLocaleString()}・客数前年比 {g.medYoy.toFixed(1)}%</span>
          </h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label={`${g.type} 業態内比較（横スクロール可）`} style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead>
                <tr>
                  <th className="rowh" style={{ textAlign: "left" }}>店舗</th>
                  <th>税抜売上</th>
                  <th>原価率</th><th>対業態</th>
                  <th>客単価</th><th>対業態</th>
                  <th>客数前年比</th><th>対業態</th>
                  <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>所見</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map((x) => (
                  <tr key={x.cd}>
                    <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                    <td className="num muted">{man(x.salesPretax)}</td>
                    <td className="num">{x.costRate != null ? x.costRate.toFixed(1) + "%" : "—"}</td>
                    <td className="num" style={{ color: x.costDelta != null ? (x.costDelta >= 2 ? "var(--crit)" : x.costDelta <= -2 ? "var(--ok)" : "var(--muted)") : "var(--muted)" }}>{dPt(x.costDelta)}</td>
                    <td className="num">{x.kyakutanka != null ? "¥" + x.kyakutanka.toLocaleString() : "—"}</td>
                    <td className="num muted">{dYen(x.tankaDelta)}</td>
                    <td className="num">{x.yoyKyaku != null ? <span className={x.yoyKyaku >= 100 ? "fc-up" : "fc-down"}>{x.yoyKyaku.toFixed(1)}%</span> : "—"}</td>
                    <td className="num" style={{ color: x.yoyDelta != null ? (x.yoyDelta <= -5 ? "var(--crit)" : x.yoyDelta >= 5 ? "var(--ok)" : "var(--muted)") : "var(--muted)" }}>{dPt(x.yoyDelta)}</td>
                    <td style={{ textAlign: "left" }}>
                      {x.flags.length === 0 ? <span className="muted" style={{ fontSize: 11 }}>標準域</span>
                        : <span style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>{x.flags.map((f, i) => <span key={i} className={"roi-pill " + flagCls(f.kind)} style={{ fontSize: 10 }}>{f.text}</span>)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

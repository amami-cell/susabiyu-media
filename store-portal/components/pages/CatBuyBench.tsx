"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildCatBuyBench } from "@/lib/catBuyBench";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

export default function CatBuyBench() {
  const r = useMemo(() => buildCatBuyBench(), []);
  const [catI, setCatI] = useState(0);
  const cat = r.cats[catI] ?? r.cats[0];

  const exportCsv = () => {
    const head = ["商品分類", "店舗", "イニ", "分類仕入", "売上比%", "中央値%", "是正余地"];
    const body = r.cats.flatMap((c) => c.cells.map((x) => [c.cat, x.name, x.ini ? "○" : "", x.yen, x.ratio, c.medianRatio, x.over]));
    downloadCsv(`分類別仕入効率ベンチ_${todayTag()}`, [head, ...body]);
  };

  const cellMax = Math.max(1, ...(cat?.cells.map((x) => x.ratio) ?? [1]));
  const overMax = Math.max(1, ...r.storeOver.map((s) => s.overYen));
  const storeRows = r.storeOver.filter((s) => s.overYen > 0);
  const { q, setQ, sort, toggle, view } = useTableSort(storeRows, {
    name: (s) => s.name, overYen: (s) => s.overYen, topCat: (s) => s.topCat,
  }, { text: (s) => s.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>分類別 仕入効率ベンチマーク</h2>
        <span className="sp">
          Infomartの<b>商品分類</b>（青果・水産・畜産…）ごとに、各店の<b>分類仕入÷税抜売上（売上比）</b>を横並び比較。
          分類の<b>中央値から突出して仕入れている店</b>を検出し、中央値まで下げた<b>是正余地</b>を金額化します（食材分類ベース。{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{man(r.totalOver)}</div><div className="roi-sum-k">是正余地 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.cats.length}</div><div className="roi-sum-k">商品分類</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.storeOver.length}</div><div className="roi-sum-k">対象店舗</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ fontSize: 15 }}>{r.cats[0]?.cat ?? "—"}</div><div className="roi-sum-k">仕入最大分類</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ 是正余地＝各店の売上比が分類中央値を超える分×売上。中央値は「標準的な使用量」の代理指標で、業態や名物メニューにより適正値は異なります（過剰の“当たり”を付ける指標）。
        </div>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <div className="roi-title"><Icon name="BarChart3" size={15} /><b>分類別 店舗ランキング（売上比）</b></div>
          <span className="abc-field" style={{ marginLeft: "auto", maxWidth: 260 }}>
            <select value={catI} onChange={(e) => setCatI(Number(e.target.value))} aria-label="商品分類を選択">
              {r.cats.map((c, i) => (
                <option key={c.cat} value={i}>{c.cat}（仕入{man(c.totalYen)}・中央値{c.medianRatio}%）</option>
              ))}
            </select>
          </span>
        </div>
        {cat && (
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 6 }}>
            {cat.cells.map((x) => (
              <div key={x.cd} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 150, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}{x.ini ? <span className="roi-badge" style={{ marginLeft: 4 }}>ini</span> : null}</span>
                <span style={{ flex: 1, position: "relative", display: "flex", height: 14, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                  <span style={{ width: `${(x.ratio / cellMax) * 100}%`, background: x.ratio > cat.medianRatio ? "var(--crit)" : "var(--ok)" }} />
                  <span style={{ position: "absolute", left: `${(cat.medianRatio / cellMax) * 100}%`, top: 0, bottom: 0, width: 2, background: "var(--fg)", opacity: 0.6 }} title={`中央値 ${cat.medianRatio}%`} />
                </span>
                <span style={{ width: 48, textAlign: "right", fontSize: 12, fontWeight: 700, color: x.ratio > cat.medianRatio ? "var(--crit)" : "var(--muted)" }}>{x.ratio}%</span>
                <span style={{ width: 60, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>{man(x.yen)}</span>
                <span style={{ width: 66, textAlign: "right", fontSize: 12, color: x.over > 0 ? "var(--warn)" : "var(--muted)" }}>{x.over > 0 ? "余地" + man(x.over) : "—"}</span>
              </div>
            ))}
          </div>
        )}
        <div className="roi-note" style={{ marginTop: 8 }}>
          縦線＝分類の中央値（{cat?.medianRatio}%）。<span style={{ color: "var(--crit)" }}>赤バー</span>＝中央値超（売上比で使いすぎ／ロス／歩留まりの疑い）。この分類の全社是正余地：{man(cat?.overYen ?? 0)}。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>店舗別 是正余地（全分類合計・大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={storeRows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 是正余地（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><th style={{ minWidth: 140 }}>是正余地</th><ThSort label="是正余地合計" k="overYen" sort={sort} toggle={toggle} /><ThSort label="主因分類" k="topCat" sort={sort} toggle={toggle} style={{ textAlign: "left" }} /></tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td>
                    <span style={{ display: "flex", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                      <span style={{ width: `${(s.overYen / overMax) * 100}%`, background: "var(--warn)" }} />
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: "var(--warn)" }}>{man(s.overYen)}</td>
                  <td style={{ textAlign: "left", fontSize: 12, color: "var(--muted)" }}>{s.topCat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

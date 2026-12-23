"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildMenuCrossRank } from "@/lib/menuCrossRank";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

type SortKey = "gp" | "net" | "q" | "storeCount" | "avgGp";

export default function MenuCrossRank() {
  const r = useMemo(() => buildMenuCrossRank(), []);
  const [sort, setSort] = useState<SortKey>("gp");
  const [onlyMulti, setOnlyMulti] = useState(false);

  const rows = useMemo(() => {
    const base = onlyMulti ? r.rows.filter((x) => x.storeCount >= 2) : r.rows;
    const arr = [...base];
    arr.sort((a, b) => {
      if (sort === "net") return b.net - a.net;
      if (sort === "q") return b.q - a.q;
      if (sort === "storeCount") return b.storeCount - a.storeCount || b.gp - a.gp;
      if (sort === "avgGp") return b.avgGpPerStore - a.avgGpPerStore;
      return b.gp - a.gp;
    });
    return arr.slice(0, 120);
  }, [r, sort, onlyMulti]);

  const exportCsv = () => {
    const head = ["順位", "商品", "出店数", "出数", "売上(税抜)", "粗利", "粗利率%", "1店あたり粗利", "最大店", "横展開候補", "出ている店"];
    const body = r.rows.slice(0, 300).map((x, i) => [i + 1, x.nm, x.storeCount, x.q, Math.round(x.net), Math.round(x.gp), x.gpRate.toFixed(1), Math.round(x.avgGpPerStore), x.topStore, x.rollout ? "○" : "", x.storeNames.join("・")]);
    downloadCsv(`全社メニュー横断ランキング_${todayTag()}`, [head, ...body]);
  };

  const Th = ({ k, children, sub }: { k: SortKey; children: React.ReactNode; sub?: string }) => (
    <th className={sort === k ? "roi-th-on" : ""} style={{ cursor: "pointer" }} onClick={() => setSort(k)} aria-sort={sort === k ? "descending" : "none"}>
      <button className="roi-th-btn">{children}{sort === k && <Icon name="ChevronDown" size={11} />}</button>{sub && <small>{sub}</small>}
    </th>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社メニュー横断ランキング</h2>
        <span className="sp">ABC実績を全イニシ店で横断集計・同名メニューを名寄せ。<b>全社で稼ぐ商品（粗利）</b>と、少数店でしか出ていないが効率の高い<b>横展開候補</b>を抽出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.items)}</div><div className="roi-sum-k">名寄せ後 品目数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.gp)}</div><div className="roi-sum-k">粗利 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.rollout.length}</div><div className="roi-sum-k">横展開候補</div></div>
        </div>
      </div>

      {/* 横展開候補 */}
      {r.rollout.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🚀</span>横展開候補（少数店で強い・効率上位）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>2店以下・原価登録済・粗利率 中央値以上・1店あたり粗利 上位25%</span></h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="横展開候補（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>商品</th><th>出店数</th><th>出数</th><th>粗利</th><th>粗利率</th><th>1店あたり粗利</th><th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>展開元の店</th></tr></thead>
              <tbody>
                {r.rollout.map((x) => (
                  <tr key={x.key}>
                    <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                    <td className="num">{x.storeCount}</td>
                    <td className="num">{num(x.q)}</td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>{man(x.gp)}</td>
                    <td className="num">{x.gpRate.toFixed(0)}%</td>
                    <td className="num">{man(x.avgGpPerStore)}</td>
                    <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}>{x.storeNames.slice(0, 2).join("・")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 一部の店で粗利効率が高いのに全店展開されていないメニュー＝他店へ横展開する候補。業態差で合わない場合もあるため最終判断は各店の品揃えと照合を。</div>
        </div>
      )}

      {/* 全社ランキング */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}><span className="emoji">🏆</span>全社で稼ぐ商品 ランキング</h3>
          <label className="roi-toggle" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={onlyMulti} onChange={(e) => setOnlyMulti(e.target.checked)} />2店以上のみ
          </label>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="全社メニューランキング（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th>#</th>
                <th className="rowh" style={{ textAlign: "left" }}>商品</th>
                <Th k="storeCount">出店数</Th>
                <Th k="q">出数</Th>
                <Th k="net" sub="税抜">売上</Th>
                <Th k="gp">粗利</Th>
                <th>粗利率</th>
                <Th k="avgGp" sub="1店">効率</Th>
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>最大店</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x, i) => (
                <tr key={x.key}>
                  <td className="num muted">{i + 1}</td>
                  <td className="rowh" style={{ textAlign: "left" }}>{x.nm}{x.rollout && <span className="roi-pill roi-pill-good" style={{ marginLeft: 6, fontSize: 9.5 }}>横展開</span>}</td>
                  <td className="num">{x.storeCount}</td>
                  <td className="num">{num(x.q)}</td>
                  <td className="num">{man(x.net)}</td>
                  <td className="num roi-final">{man(x.gp)}</td>
                  <td className="num muted">{x.gpRate.toFixed(0)}%</td>
                  <td className="num">{man(x.avgGpPerStore)}</td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}>{x.topStore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 粗利＝売上(税抜)−原価。<b>粗利率100%は原価未登録の疑い</b>（横展開候補からは除外済み）。同名メニューは空白・サイズ・金額表記を除いて名寄せ（業態が異なる店の同名品も合算されます）。効率＝1店あたり粗利。上位120件を表示（CSVは上位300件）。お通し・席料・チャージ等の料金行は除外。</div>
      </div>
    </div>
  );
}

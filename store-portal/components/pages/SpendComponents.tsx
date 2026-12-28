"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildSpendComponents } from "@/lib/spendComponents";
import { CM_CATS, CM_CAT_JP, type CmCat } from "@/lib/catmix";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

const CATCOL: Record<CmCat, string> = { arakaruto: "var(--blue)", lunch: "var(--accent)", enkai: "var(--ok)", tabehodai: "var(--warn)", nomihodai: "var(--purple)" };

export default function SpendComponents() {
  const r = useMemo(() => buildSpendComponents(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name,
    type: (x) => x.type,
    perHeadTotal: (x) => x.perHeadTotal,
    totalGapYen: (x) => x.totalGapYen,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "業態", "客数", "客単価(税抜)", ...CM_CATS.flatMap((c) => [CM_CAT_JP[c] + "一人単価", CM_CAT_JP[c] + "業態中央値", CM_CAT_JP[c] + "取りこぼし"]), "取りこぼし合計"];
    const body = r.rows.map((x) => [x.name, x.type, x.kyaku, Math.round(x.perHeadTotal), ...x.comps.flatMap((c) => [Math.round(c.perHead), Math.round(c.peer), Math.round(c.gapYen)]), Math.round(x.totalGapYen)]);
    downloadCsv(`客単価コンポーネント分解_${todayTag()}`, [head, ...body]);
  };

  const maxPer = Math.max(1, ...r.rows.map((x) => x.perHeadTotal));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客単価コンポーネント分解</h2>
        <span className="sp">客単価（税抜）を<b>ABCカテゴリ別の一人あたり金額</b>に分解し、同業態ピアの中央値と比較。業態平均より低いカテゴリ＝<b>客単価の取りこぼし余地</b>を金額化。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Coins" size={15} />取りこぼしサマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.gapYen)}</div><div className="roi-sum-k">取りこぼし余地 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
          <div className="roi-sum-c" style={{ gridColumn: "span 2" }}><div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 4 }}>
            {CM_CATS.map((c) => <span key={c} style={{ fontSize: 11, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: CATCOL[c] }} />{CM_CAT_JP[c]}</span>)}
          </div><div className="roi-sum-k" style={{ marginTop: 4 }}>カテゴリ凡例</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 一人単価＝カテゴリ売上(税抜)÷店の総客数。取りこぼし＝（同業態中央値−自店の一人単価）×客数（業態平均より低いカテゴリのみ）。ドリンク比率が低い店は飲み放題・単品ドリンク訴求、宴会が薄い店は宴会送客が客単価UVの打ち所。業態差があるため同業態内比較です。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🧮</span>店別 客単価の内訳と取りこぼし（余地 大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="客単価コンポーネント（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="業態" k="type" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }} />
                <ThSort label="客単価" k="perHeadTotal" sort={sort} toggle={toggle} />
                <th style={{ minWidth: 220 }}>一人単価の内訳</th>
                <th>最大の取りこぼし</th>
                <ThSort label="取りこぼし合計" k="totalGapYen" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}>{x.type}</td>
                  <td className="num">{yen(x.perHeadTotal)}</td>
                  <td>
                    <span style={{ display: "flex", height: 16, width: `${Math.max(40, (x.perHeadTotal / maxPer) * 100)}%`, minWidth: 120, borderRadius: 3, overflow: "hidden" }} title={x.comps.map((c) => `${c.label} ${yen(c.perHead)}`).join(" / ")}>
                      {x.comps.filter((c) => c.perHead > 0).map((c) => (
                        <span key={c.cat} style={{ width: `${(c.perHead / x.perHeadTotal) * 100}%`, background: CATCOL[c.cat] }} />
                      ))}
                    </span>
                  </td>
                  <td className="muted" style={{ fontSize: 11.5 }}>{x.topGapCat ? `${CM_CAT_JP[x.topGapCat]} +${man(x.topGapYen)}` : "—"}</td>
                  <td className="num roi-final" style={{ color: x.totalGapYen > 0 ? "var(--ok)" : "var(--muted)" }}>{x.totalGapYen > 0 ? "+" + man(x.totalGapYen) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 内訳バーは一人単価のカテゴリ構成（幅＝金額）。最大の取りこぼし＝業態平均との差が最大のカテゴリ。店名クリックで店舗カルテへ。宴会はこのページの宴会ポテンシャル、ドリンクは飲み放題・お通し寄与と合わせて検討を。</div>
      </div>
    </div>
  );
}

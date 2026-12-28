"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildOtoshiPen, otoshiUplift } from "@/lib/otoshiPen";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function OtoshiPen() {
  const r = useMemo(() => buildOtoshiPen(true), []);
  const [target, setTarget] = useState(85);
  const [unit, setUnit] = useState(300);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "hodaicontrib"; };

  const rows = useMemo(() => r.rows.map((x) => ({ ...x, uplift: otoshiUplift(x, target, unit) })), [r, target, unit]);
  const totalUplift = rows.reduce((s, x) => s + x.uplift, 0);
  const belowCount = rows.filter((x) => x.pen < target).length;
  const { q, setQ, sort, toggle, view } = useTableSort(rows, {
    name: (x) => x.name, otoshi: (x) => x.otoshi, kyaku: (x) => x.kyaku, pen: (x) => x.pen, uplift: (x) => x.uplift,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "お通し提供数", "客数", "浸透率%", `目標${target}%まで上乗せ(¥${unit})`];
    const body = rows.map((x) => [x.name, x.otoshi, x.kyaku, x.pen.toFixed(1), Math.round(x.uplift)]);
    downloadCsv(`お通し浸透率_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>お通し浸透率の最適化</h2>
        <span className="sp">FWの<b>お通し提供数÷客数</b>で浸透率を算出し、付与漏れ（低浸透店）を抽出。浸透率を目標まで引き上げた場合の<b>お通し収益の上乗せ</b>を金額化。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Beer" size={15} />浸透率と上乗せ余地</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-assume">
          <label className="roi-field"><span>目標 浸透率 <b>{target}%</b></span>
            <input type="range" min={50} max={100} step={1} value={target} onChange={(e) => setTarget(+e.target.value)} />
            <small>この水準まで付与を徹底した場合の上乗せを試算</small></label>
          <label className="roi-field"><span>お通し単価 <b>¥{unit}</b></span>
            <input type="range" min={100} max={700} step={50} value={unit} onChange={(e) => setUnit(+e.target.value)} />
            <small>1人あたりお通し単価（店により異なるため前提値）</small></label>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.median.toFixed(0)}%</div><div className="roi-sum-k">浸透率 中央値</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{belowCount}</div><div className="roi-sum-k">目標未満の店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(totalUplift)}</div><div className="roi-sum-k">上乗せ余地 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 浸透率＝お通し提供数÷客数（100%上限）。上乗せ余地＝（目標−現浸透率）×客数×お通し単価。お通しはほぼ原価率が低く粗利効率が高いため、付与漏れの解消は粗利に直結。席料・チャージとの整理、店ごとの運用ルールの徹底が打ち手。実際のお通し単価は店により異なります。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🥢</span>お通し浸透率ランキング（低い順＝付与漏れ）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="お通し浸透率（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr>
              <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
              <ThSort label="お通し提供数" k="otoshi" sort={sort} toggle={toggle} />
              <ThSort label="客数" k="kyaku" sort={sort} toggle={toggle} />
              <ThSort label="浸透率" k="pen" sort={sort} toggle={toggle} />
              <ThSort label="上乗せ余地" k="uplift" sort={sort} toggle={toggle} />
            </tr></thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="num muted">{num(x.otoshi)}</td>
                  <td className="num muted">{num(x.kyaku)}</td>
                  <td className="num roi-final" style={{ color: x.pen < 60 ? "var(--crit)" : x.pen < 80 ? "var(--warn)" : "var(--ok)" }}>{x.pen.toFixed(1)}%</td>
                  <td className="num" style={{ color: x.uplift > 0 ? "var(--ok)" : "var(--muted)" }}>{x.uplift > 0 ? "+" + man(x.uplift) : "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 14, textAlign: "center" }}>お通しデータのある店舗がありません。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 浸透率60%未満は赤・80%未満は橙。低浸透＝お通し未提供（席料運用・オペ漏れ）の可能性。飲み放題・お通し寄与ページと合わせて運用を確認。</div>
      </div>
    </div>
  );
}

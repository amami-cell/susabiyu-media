"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildPotentialHub, type Lever } from "@/lib/potentialHub";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const go = (page: string) => { if (typeof location !== "undefined") location.hash = page; };

export default function PotentialHub() {
  const r = useMemo(() => buildPotentialHub(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "storepotential"; };

  const core = r.levers.filter((l) => l.core);
  const ref = r.levers.filter((l) => !l.core);
  const maxCore = Math.max(1, ...core.map((l) => l.amount));
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, cost: (x) => x.cost, disc: (x) => x.disc, priceUp: (x) => x.priceUp,
    weekday: (x) => x.weekday, enkai: (x) => x.enkai, total: (x) => x.total,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "原価改善", "値引き改善", "値上げ(+¥50)", "曜日底上げ", "宴会底上げ", "コア総余地"];
    const body = r.rows.map((x) => [x.name, Math.round(x.cost), Math.round(x.disc), Math.round(x.priceUp), Math.round(x.weekday), Math.round(x.enkai), Math.round(x.total)]);
    downloadCsv(`全社ポテンシャル統合_${todayTag()}`, [head, ...body]);
  };

  const confCls = (c: Lever["conf"]) => (c === "高" ? "roi-pill-good" : c === "中" ? "roi-pill-warn" : "roi-pill-stop");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社ポテンシャル統合サマリー</h2>
        <span className="sp">各分析の<b>金額余地</b>を打ち手（レバー）別・店舗別に積み上げ。機構の異なる主要5レバー（原価・値引き・値上げ・曜日・宴会）を<b>コア総余地</b>として合算、重複しうる切り口は参考併記。本部の優先順位づけに。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Target" size={15} />コア総余地</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div style={{ textAlign: "center", padding: "6px 0 12px" }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: "var(--ok)", lineHeight: 1 }}>+{man(r.coreTotal)}</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>主要5レバーの合計余地（理論上の上限・機構が異なるため加算可）</div>
        </div>
        <div>
          {core.map((l) => (
            <div key={l.key} style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0" }}>
              <button className="roi-store" style={{ width: 210, textAlign: "left", fontSize: 12.5 }} onClick={() => go(l.page)}>{l.label}</button>
              <span style={{ flex: 1, height: 16, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${(l.amount / maxCore) * 100}%`, background: l.kind === "粗利" ? "var(--ok)" : "var(--blue)" }} />
              </span>
              <span className={"roi-pill " + (l.kind === "粗利" ? "roi-pill-good" : "roi-pill-warn")} style={{ fontSize: 9.5 }}>{l.kind}</span>
              <span style={{ width: 90, textAlign: "right", fontWeight: 800, color: "var(--fg)", fontVariantNumeric: "tabular-nums" }}>+{man(l.amount)}</span>
            </div>
          ))}
        </div>
        <div className="roi-note">
          ※ <b>粗利</b>＝原価・値引き・値上げ（粗利に直結）、<b>売上</b>＝曜日底上げ・宴会（増収）。参考レバー（下表外）：{ref.map((l) => `${l.label} +${man(l.amount)}`).join("・")}。参考はコアと一部重複するため合算から除外。各レバー名クリックで該当ページへ。全て理論上の上限で、実際は業態・立地差で全ては届きません。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 コア総余地ランキング</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別ポテンシャル（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="原価改善" k="cost" sort={sort} toggle={toggle} />
                <ThSort label="値引き改善" k="disc" sort={sort} toggle={toggle} />
                <ThSort label="値上げ+¥50" k="priceUp" sort={sort} toggle={toggle} />
                <ThSort label="曜日底上げ" k="weekday" sort={sort} toggle={toggle} />
                <ThSort label="宴会底上げ" k="enkai" sort={sort} toggle={toggle} />
                <ThSort label="コア総余地" k="total" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                  <td className="num">{x.cost > 0 ? "+" + man(x.cost) : "—"}</td>
                  <td className="num">{x.disc > 0 ? "+" + man(x.disc) : "—"}</td>
                  <td className="num">{x.priceUp > 0 ? "+" + man(x.priceUp) : "—"}</td>
                  <td className="num">{x.weekday > 0 ? "+" + man(x.weekday) : "—"}</td>
                  <td className="num">{x.enkai > 0 ? "+" + man(x.enkai) : "—"}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>+{man(x.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ コア総余地＝原価改善＋値引き改善＋値上げ＋曜日底上げ＋宴会底上げ。店名クリックで店舗別 総合ポテンシャルカルテへ。粗利系と売上系が混在するため、優先度は確度（原価・値引きが高、集客系は中）も加味を。</div>
      </div>
    </div>
  );
}

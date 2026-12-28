"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { buildActionBoard, type AbLever } from "@/lib/actionBoard";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const LV: AbLever[] = ["原価", "人件費", "売上", "販管費"];
const LV_COLOR: Record<AbLever, string> = { "原価": "var(--warn)", "人件費": "var(--purple)", "売上": "var(--blue)", "販管費": "var(--crit)" };
const go = (page: string) => { location.hash = page; };

export default function ActionBoard() {
  const r = useMemo(() => buildActionBoard(), []);
  const [filter, setFilter] = useState<AbLever | "all">("all");
  const rows = filter === "all" ? r.rows : r.rows.filter((x) => x.lever === filter);
  const { q, setQ, sort, toggle, view } = useTableSort(rows, {
    name: (s) => s.name, lever: (s) => s.lever, amount: (s) => s.amount, owner: (s) => s.owner,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["順位", "店舗", "イニ", "主打ち手", "想定効果", "担当", "アクション", "補足"];
    const body = rows.map((s, i) => [i + 1, s.name, s.ini ? "○" : "", s.lever, s.amount, s.owner, s.action, s.flags.join(" / ")]);
    downloadCsv(`全店_最優先アクション一覧_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全店 最優先アクション一覧（実行ボード）</h2>
        <span className="sp">
          各診断（統合利益リカバリー・SGA診断・実FL・原価アラート）を横断し、店ごとの<b>「まずやる1つ」</b>を
          想定効果額・担当付きで優先順位化。上位×担当で着手すると全社インパクトが最大化（全{r.rows.length}件）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          {LV.map((lv) => (
            <div className="roi-sum-c" key={lv}><div className="roi-sum-v" style={{ color: LV_COLOR[lv] }}>＋{man(r.byLever[lv].amount)}</div><div className="roi-sum-k">{lv}（{r.byLever[lv].count}店）</div></div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ 主打ち手＝各店で最大効果のレバー。<b>原価・人件費・売上</b>は統合利益リカバリー（ベスト水準までの改善<b>余地</b>＝機会）、<b>販管費</b>はSGA診断の<b>前年増加額</b>（＝悪化実績。戻せる上限であって確定の削減可能額ではない）。
          <b>基準が異なるため4レバーの金額は単純合算しないでください</b>（販管費は実データ上66店で全体の約8割を占め、売上回復や実仕入のあるイニシエート店以外は販管費しか選べない構造的偏りがあります）。原価・人件費は実仕入ベースで飲放の酒類仕入を含み高め。担当は本部/店長の一次窓口の目安。
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}><span className="emoji">✅</span>実行リスト（効果額の大きい順）</h3>
          <span style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button className="exp-btn" onClick={() => setFilter("all")} style={{ borderColor: filter === "all" ? "var(--fg)" : undefined, fontWeight: filter === "all" ? 700 : 400 }}>全て</button>
            {LV.map((lv) => (
              <button key={lv} className="exp-btn" onClick={() => setFilter(lv)} style={{ borderColor: filter === lv ? LV_COLOR[lv] : undefined, color: filter === lv ? LV_COLOR[lv] : undefined, fontWeight: filter === lv ? 700 : 400 }}>{lv}</button>
            ))}
          </span>
        </div>
        <TableFilter q={q} setQ={setQ} count={view.length} total={rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="実行リスト（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><th className="rowh" style={{ textAlign: "left" }}>#</th><ThSort label="店舗" k="name" sort={sort} toggle={toggle} style={{ textAlign: "left" }} /><ThSort label="主打ち手" k="lever" sort={sort} toggle={toggle} /><ThSort label="想定効果" k="amount" sort={sort} toggle={toggle} /><ThSort label="担当" k="owner" sort={sort} toggle={toggle} style={{ textAlign: "left" }} /><th style={{ textAlign: "left" }}>アクション</th><th style={{ textAlign: "left" }}>補足</th><th>詳細</th></tr>
            </thead>
            <tbody>
              {view.map((s, i) => (
                <tr key={s.cd + s.lever}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{i + 1}</td>
                  <td style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td className="num"><span className="roi-pill" style={{ color: LV_COLOR[s.lever], borderColor: LV_COLOR[s.lever] }}>{s.lever}</span></td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>＋{man(s.amount)}</td>
                  <td style={{ textAlign: "left", fontSize: 12, color: "var(--muted)" }}>{s.owner}</td>
                  <td style={{ textAlign: "left", fontSize: 12 }}>{s.action}</td>
                  <td style={{ textAlign: "left", fontSize: 12 }}>{s.flags.map((f) => <span key={f} className="roi-pill" style={{ color: "var(--crit)", borderColor: "var(--crit)", marginRight: 4 }}>{f}</span>)}</td>
                  <td className="num"><button className="na-btn" onClick={() => go(s.page)}>開く</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">「開く」で各診断の詳細ページへ。補足の<span style={{ color: "var(--crit)" }}>実FL65%超／原価急騰</span>は、主打ち手に加えて緊急点検が必要なサインです。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildTargetSim } from "@/lib/targetSim";
import { FC_MONTH, FC_MON, FC_YEAR } from "@/lib/forecast";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();
const sgn = (n: number) => (n >= 0 ? "+" : "−") + man(Math.abs(n));

export default function TargetSim() {
  const [targetPct, setTargetPct] = useState(100);
  const r = useMemo(() => buildTargetSim(targetPct), [targetPct]);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "forecast"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name,
    prevFull: (x) => x.prevFull,
    target: (x) => x.target,
    landing: (x) => x.landing,
    gap: (x) => x.gap,
    yoyPct: (x) => x.yoyPct ?? 0,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "前年実績", `目標(前年×${targetPct}%)`, "着地見込み", "過不足", "必要追加客数(残期間)", "1日あたり必要客数", "必要客単価UP%", "着地前年比%"];
    const body = r.rows.map((x) => [
      nm(x.name), Math.round(x.prevFull), Math.round(x.target), Math.round(x.landing), Math.round(x.gap),
      x.neededKyaku != null ? Math.round(x.neededKyaku) : "", x.neededKyakuPerDay != null ? Math.ceil(x.neededKyakuPerDay) : "",
      x.neededTankaUpPct != null ? x.neededTankaUpPct.toFixed(1) : "", x.yoyPct != null ? x.yoyPct.toFixed(1) : "",
    ]);
    downloadCsv(`目標達成シミュレーター_${FC_MONTH}_${todayTag()}`, [head, ...body]);
  };

  const monthLabel = `${FC_YEAR}年${FC_MON}月`;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>目標達成シミュレーター</h2>
        <span className="sp">{monthLabel}の着地見込み（曜日補正）に対し、目標（前年×任意%）との<b>過不足</b>を「あと何人の客数」「客単価を何%UP」で届くかに逆算。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Target" size={15} />目標水準</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-assume" style={{ gridTemplateColumns: "1fr" }}>
          <label className="roi-field"><span>目標＝前年比 <b>{targetPct}%</b></span>
            <input type="range" min={90} max={120} step={1} value={targetPct} onChange={(e) => setTargetPct(+e.target.value)} />
            <small>前年同月実績に対する目標水準。100%＝前年並み、105%＝前年比+5%。</small></label>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.target)}</div><div className="roi-sum-k">全社 目標</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{man(r.totals.landing)}</div><div className="roi-sum-k">全社 着地見込み</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.totals.gap > 0 ? "var(--crit)" : "var(--ok)" }}>{sgn(-r.totals.gap)}</div><div className="roi-sum-k">全社 過不足</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.totals.behindCount}</div><div className="roi-sum-k">未達見込み 店数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.neededKyaku)}</div><div className="roi-sum-k">必要追加客数 合計</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 過不足＝着地−目標（＋＝超過見込み／−＝不足）。必要追加客数＝不足額÷当月の客あたり税抜売上（残期間で追加すべき客数）。必要客単価UP%＝不足額÷着地。前年実績の無い店は対象外。着地は曜日補正進捗率法。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>店舗別 目標達成の逆算（不足額 大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 目標達成の逆算（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="前年" k="prevFull" sort={sort} toggle={toggle} />
                <ThSort label={`目標(前年×${targetPct}%)`} k="target" sort={sort} toggle={toggle} />
                <ThSort label="着地(曜日補正)" k="landing" sort={sort} toggle={toggle} />
                <ThSort label="過不足" k="gap" sort={sort} toggle={toggle} />
                <th>必要追加<small>客数・残期間</small></th>
                <th>1日あたり<small>必要客数</small></th>
                <th>必要単価UP<small>%</small></th>
                <ThSort label="着地前年比" k="yoyPct" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd} className={x.behind ? "" : ""}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{nm(x.name)}</button></td>
                  <td className="num muted">{man(x.prevFull)}</td>
                  <td className="num">{man(x.target)}</td>
                  <td className="num">{man(x.landing)}</td>
                  <td className="num roi-final" style={{ color: x.gap > 0 ? "var(--crit)" : "var(--ok)" }}>{sgn(-x.gap)}</td>
                  <td className="num" style={{ color: x.behind ? "var(--crit)" : "var(--muted)" }}>{x.behind ? (x.neededKyaku != null ? "+" + num(x.neededKyaku) + "人" : "—") : "達成"}</td>
                  <td className="num muted">{x.behind && x.neededKyakuPerDay != null ? "+" + Math.ceil(x.neededKyakuPerDay) + "人/日" : "—"}</td>
                  <td className="num muted">{x.behind && x.neededTankaUpPct != null ? "+" + x.neededTankaUpPct.toFixed(1) + "%" : "—"}</td>
                  <td className="num">{x.yoyPct == null ? <span className="muted">—</span> : <span className={x.yoyPct >= 100 ? "fc-up" : "fc-down"}>{x.yoyPct >= 100 ? "▲" : "▼"}{x.yoyPct.toFixed(1)}%</span>}</td>
                </tr>
              ))}
              {r.rows.length === 0 && <tr><td colSpan={9} className="muted" style={{ padding: 16, textAlign: "center" }}>前年実績のある店舗がありません。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 残り日数は当月日数−経過日数。「必要追加客数」と「必要単価UP%」はどちらか一方で不足を埋める場合の目安（併用すれば各々の負担は軽くなります）。店名クリックで着地予測の詳細へ。</div>
      </div>
    </div>
  );
}

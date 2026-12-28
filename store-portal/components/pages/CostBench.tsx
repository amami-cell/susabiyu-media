"use client";
import { useMemo, useState } from "react";
import { buildCostBench, CAT_LABELS, CAT_ORDER, type CbRow } from "@/lib/costBench";
import { storeYoy } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e8) return `¥${(v / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `¥${Math.round(v / 1e4).toLocaleString()}万`;
  return `¥${Math.round(v).toLocaleString()}`;
};
const NEEDS = 2.0; // 中央値+2pt以上を要改善とみなす
const cbtid = (cd: string) => `cb-${cd}`;

// 原価率の水準でヒート（テキストはink、背景のみ色）
const heatCls = (r: number | null) => (r == null ? "" : r >= 32 ? "cb-h3" : r >= 27 ? "cb-h2" : r >= 23 ? "cb-h1" : "cb-h0");

function Spark({ spark }: { spark: (number | null)[] }) {
  const pts = spark.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return <span className="cb-sp-na">—</span>;
  const W = 84, H = 22, P = 2;
  const vs = pts.map((p) => p.v);
  const lo = Math.min(...vs), hi = Math.max(...vs), rng = hi - lo || 1;
  const x = (i: number) => P + (i / 10) * (W - 2 * P);
  const y = (v: number) => P + (1 - (v - lo) / rng) * (H - 2 * P);
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return (
    <svg className="cb-spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`原価率の月次推移 ${pts[0].v.toFixed(0)}%から${pts[pts.length - 1].v.toFixed(0)}%`}>
      <path d={d} className="cb-spark-ln" fill="none" />
      <circle cx={x(pts[pts.length - 1].i)} cy={y(pts[pts.length - 1].v)} r={2.2} className="cb-spark-dot" />
    </svg>
  );
}

export default function CostBench() {
  const [iniOnly, setIniOnly] = useState(true);
  const { rows, median, wavg, improveTotal } = useMemo(() => buildCostBench(iniOnly), [iniOnly]);
  const abcRows = useMemo(() => rows.filter((r) => r.cats), [rows]);
  const yoy = useMemo(() => Object.fromEntries(rows.map((r) => [r.cd, storeYoy(r.name)])), [rows]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: CbRow) => {
    const id = cbtid(r.cd);
    if (taskIds.has(id)) return;
    const title = `原価改善：${nm(r.name)}（原価率${r.costRate.toFixed(1)}%→中央値${median.toFixed(1)}%・余地${yen(r.improve)}）`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: r.improve >= 5_000_000 ? "高" : "中" } as Task);
  };
  const needs = useMemo(() => rows.filter((r) => r.overMed >= NEEDS), [rows]);
  const pending = useMemo(() => needs.filter((r) => !taskIds.has(cbtid(r.cd))), [needs, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "原価率%", "中央値差pt", "税抜売上", "改善余地", "推移", `前年原価率%(${ABC_PREV_YEAR})`, "前年差pt"];
    const body = rows.map((r) => {
      const y = yoy[r.cd];
      return [nm(r.name), r.costRate.toFixed(1), r.overMed.toFixed(1), Math.round(r.sales), Math.round(r.improve), r.trend ? (r.trend.dir === "up" ? "悪化" : r.trend.dir === "down" ? "改善" : "横ばい") : "-",
        y?.prevRate != null ? y.prevRate.toFixed(1) : "", y?.rateDeltaPt != null ? y.rateDeltaPt.toFixed(1) : ""];
    });
    downloadCsv(`原価率ベンチマーク_${todayTag()}`, [head, ...body]);
  };

  const maxCr = Math.max(...rows.map((r) => r.costRate), 1);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>原価率ベンチマーク</h2>
        <span className="sp">FW実測。全店の原価率を比較し、<b>中央値まで下げた時の粗利余地</b>を金額化。推移で悪化店も検知。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {rows.length}店（売上3千万以上の稼働店）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">加重平均 原価率</span><span className="hd-t-big">{wavg.toFixed(1)}%</span><span className="hd-t-sub">売上加重</span></div>
          <div className="hd-tile"><span className="hd-t-lab">中央値（標準ライン）</span><span className="hd-t-big">{median.toFixed(1)}%</span><span className="hd-t-sub">改善余地の基準</span></div>
          <div className="hd-tile crit"><span className="hd-t-lab">改善余地 合計</span><span className="hd-t-big">{yen(improveTotal)}</span><span className="hd-t-sub">要改善 {needs.length}店（中央値+2pt以上）</span></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, fontSize: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>原価率 改善シミュレーション<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>原価率を下げた時の粗利増</span></h3>
        {(() => {
          const totSales = rows.reduce((s, r) => s + r.sales, 0);
          return (
            <>
              <div className="pp-sim-head">
                全社（{rows.length}店）で原価率を
                <span className="pp-sim-chip">−1pt → 粗利 <b className="fc-up">+{yen(totSales * 0.01)}</b></span>
                <span className="pp-sim-chip">−2pt → 粗利 <b className="fc-up">+{yen(totSales * 0.02)}</b></span>
              </div>
              <div className="tbl-wrap" tabIndex={0} role="group" aria-label="原価率 改善シミュレーション 店別">
                <table className="pp-tbl">
                  <thead><tr><th>店舗</th><th>原価率</th><th>税抜売上</th><th>−1pt 粗利増</th><th>−2pt 粗利増</th></tr></thead>
                  <tbody>
                    {[...rows].sort((a, b) => b.sales - a.sales).slice(0, 8).map((r) => (
                      <tr key={r.cd}>
                        <td className="pp-band">{r.name.replace(/[\s　]/g, " ")}</td>
                        <td className="pp-num">{r.costRate.toFixed(1)}%</td>
                        <td className="pp-num">{yen(r.sales)}</td>
                        <td className="pp-num fc-up">+{yen(r.sales * 0.01)}</td>
                        <td className="pp-num fc-up">+{yen(r.sales * 0.02)}</td>
                      </tr>
                    ))}
                    <tr className="pp-sim-total">
                      <td className="pp-band">全社 合計</td><td className="pp-num">{wavg.toFixed(1)}%</td><td className="pp-num">{yen(totSales)}</td>
                      <td className="pp-num fc-up">+{yen(totSales * 0.01)}</td><td className="pp-num fc-up">+{yen(totSales * 0.02)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="abc-note">※ 粗利増＝税抜売上×原価率改善幅（pt/100）。原価率1pt＝売上の1%がそのまま粗利に乗る計算。売上規模が大きい店ほど同じ1ptでも絶対インパクトが大。仕入条件・歩留・レシピ見直しの目標設定に。表は売上上位8店。</div>
            </>
          );
        })()}
      </div>

      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>原価率ランキング <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>高い順・改善余地計 {yen(improveTotal)}</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />要改善を一括タスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hd-list">
          {rows.map((r) => {
            const done = taskIds.has(cbtid(r.cd));
            const needsFix = r.overMed >= NEEDS;
            const barPct = Math.min(100, (r.costRate / maxCr) * 100);
            const medPct = Math.min(100, (median / maxCr) * 100);
            return (
              <div key={r.cd} className={`hd-item${needsFix ? " hd-flag" : ""}`}>
                <button className="hd-it-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>{nm(r.name)}</button>
                <div className="hd-bar" role="img" aria-label={`原価率 ${r.costRate.toFixed(1)}%（中央値 ${median.toFixed(1)}%）`}>
                  <span className={`hd-bar-fill ${needsFix ? "cb-bar-hi" : "cb-bar-ok"}`} style={{ width: `${barPct}%` }} />
                  <span className="hd-bar-tgt" style={{ left: `${medPct}%` }} />
                </div>
                <span className="hd-it-pen">原価率<b className={needsFix ? "fc-down" : ""}>{r.costRate.toFixed(1)}%</b></span>
                {r.trend
                  ? <span className="cb-trend"><Spark spark={r.trend.spark} /><span className={`cb-tbadge cb-t-${r.trend.dir}`}>{r.trend.dir === "up" ? `↑${r.trend.delta.toFixed(1)}` : r.trend.dir === "down" ? `↓${Math.abs(r.trend.delta).toFixed(1)}` : "横ばい"}</span></span>
                  : <span className="cb-trend cb-sp-na">推移—</span>}
                {yoy[r.cd]?.rateDeltaPt != null
                  ? <span className={`cb-yoy ${yoy[r.cd]!.rateDeltaPt! > 0.3 ? "fc-down" : yoy[r.cd]!.rateDeltaPt! < -0.3 ? "fc-up" : ""}`} title={`原価率 前年差（${ABC_PREV_YEAR}年の原価率 ${yoy[r.cd]!.prevRate?.toFixed(1)}% との差・ABC実績）${yoy[r.cd]!.partial ? `／前年は${yoy[r.cd]!.months}ヶ月のみ・共通月で比較` : ""}`}>前年{yoy[r.cd]!.rateDeltaPt! >= 0 ? "+" : ""}{yoy[r.cd]!.rateDeltaPt!.toFixed(1)}pt{yoy[r.cd]!.partial ? "*" : ""}</span>
                  : <span className="cb-yoy cb-sp-na">前年—</span>}
                <span className="hd-it-gp">{needsFix ? `余地 ${yen(r.improve)}` : "—"}</span>
                {needsFix
                  ? <button className={`na-btn hd-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : "＋改善タスク"}</button>
                  : <span className="cb-ok">標準内</span>}
              </div>
            );
          })}
        </div>
        <div className="abc-note">※ 改善余地＝（原価率−中央値{median.toFixed(1)}%）×税抜売上。推移＝ABC実績の月次原価率（イニシエート店）、↑=直近3ヶ月で悪化。<b>前年±pt</b>＝ABC実績原価率の前年同期差（{ABC_PREV_YEAR}年1〜11月比・部門別／丼込み、イニシエート店のみ。＋=悪化・赤、−=改善・緑）。業態で自然な原価率は異なるため順位は参考値。店名クリックで店舗360°。</div>
      </div>

      {/* カテゴリ別 原価率（ABC実績のあるイニシエート店） */}
      {abcRows.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>カテゴリ別 原価率 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>イニシエート{abcRows.length}店・通期・どのカテゴリが高いか</span></h3>
          <div className="cb-matwrap" tabIndex={0} role="group" aria-label="カテゴリ別原価率マトリクス（横スクロール可）">
            <table className="cb-mat">
              <thead>
                <tr><th className="cb-mat-nm">店舗</th>{CAT_ORDER.map((k) => <th key={k}>{CAT_LABELS[k]}</th>)}</tr>
              </thead>
              <tbody>
                {abcRows.map((r) => (
                  <tr key={r.cd}>
                    <th className="cb-mat-nm" scope="row">{nm(r.name)}</th>
                    {CAT_ORDER.map((k) => {
                      const c = r.cats!.find((x) => x.key === k);
                      const rate = c?.rate ?? null;
                      return <td key={k} className={heatCls(rate)}>{rate == null ? "—" : rate.toFixed(1)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 各カテゴリの通期（1〜11月）加重原価率。濃いほど高原価＝改善余地。空欄はそのカテゴリの売上なし。</div>
        </div>
      )}
    </div>
  );
}

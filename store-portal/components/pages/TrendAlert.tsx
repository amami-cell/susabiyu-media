"use client";
import { useMemo } from "react";
import { buildTrendAlerts, taSummary, type TaRow, type TaStatus } from "@/lib/trendAlert";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const pct = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1) + "%";
const yen = (v: number) => {
  const sign = v < 0 ? "−" : v > 0 ? "+" : "";
  const a = Math.abs(v);
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
};
const tatid = (cd: string) => `ta-${cd}`;

function Spark({ series, status }: { series: (number | null)[]; status: TaStatus }) {
  const pts = series.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return <span className="cb-sp-na">—</span>;
  const W = 150, H = 30, P = 3;
  const vs = pts.map((p) => p.v);
  const lo = Math.min(...vs), hi = Math.max(...vs), rng = hi - lo || 1;
  const x = (i: number) => P + (i / 10) * (W - 2 * P);
  const y = (v: number) => P + (1 - (v - lo) / rng) * (H - 2 * P);
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg className={`ta-spark ta-${status}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`月次売上の推移（1〜11月）`}>
      <path d={d} className="ta-spark-ln" fill="none" />
      <circle cx={x(last.i)} cy={y(last.v)} r={2.6} className="ta-spark-dot" />
    </svg>
  );
}

const ST: Record<TaStatus, { label: string; cls: string }> = {
  drop: { label: "急落", cls: "ta-r-drop" }, surge: { label: "急伸", cls: "ta-r-surge" }, stable: { label: "安定", cls: "ta-r-stable" },
};

export default function TrendAlert() {
  const rows = useMemo(() => buildTrendAlerts(), []);
  const sum = useMemo(() => taSummary(rows), [rows]);
  const drops = useMemo(() => rows.filter((r) => r.status === "drop"), [rows]);
  const surges = useMemo(() => rows.filter((r) => r.status === "surge"), [rows]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: TaRow) => {
    const id = tatid(r.cd);
    if (taskIds.has(id)) return;
    const title = `売上急落 緊急対策：${nm(r.name)}（直近月 前3ヶ月比${pct(r.deltaPct)}・月影響${yen(r.monthlyImpact)}）`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: "高" } as Task);
  };
  const pending = useMemo(() => drops.filter((r) => !taskIds.has(tatid(r.cd))), [drops, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "判定", "直近月売上/日", "前3ヶ月平均/日", "増減率", "前年同月比%", "月次影響"];
    const body = rows.map((r) => [nm(r.name), ST[r.status].label, Math.round(r.latest), Math.round(r.trail), (r.deltaPct * 100).toFixed(1) + "%", r.yoyLatest != null ? r.yoyLatest.toFixed(1) : "", Math.round(r.monthlyImpact)]);
    downloadCsv(`月次トレンド異常検知_${todayTag()}`, [head, ...body]);
  };

  const row = (r: TaRow, withTask: boolean) => {
    const done = taskIds.has(tatid(r.cd));
    return (
      <div key={r.cd} className={`hd-item ta-item ${ST[r.status].cls}`}>
        <button className="hd-it-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>
          <span className={`ta-badge ${ST[r.status].cls}`}>{ST[r.status].label}</span>{nm(r.name)}
        </button>
        <Spark series={r.series} status={r.status} />
        <span className="ta-delta"><b className={r.deltaPct < 0 ? "fc-down" : "fc-up"}>{pct(r.deltaPct)}</b></span>
        <span className="hd-it-pen">前年<b className={r.yoyLatest == null ? "" : r.yoyLatest >= 100 ? "fc-up" : "fc-down"}>{r.yoyLatest != null ? r.yoyLatest.toFixed(0) + "%" : "—"}</b></span>
        <span className="hd-it-pen">日商<b>{yen(r.latest).replace(/^[+−]/, "")}</b></span>
        <span className="hd-it-gp">月影響 {yen(r.monthlyImpact)}</span>
        {withTask
          ? <button className={`na-btn hd-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : "＋緊急対策"}</button>
          : <span className="ta-good">勝ち筋</span>}
      </div>
    );
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>月次トレンド異常検知</h2>
        <span className="sp">ABC実測。<b>直近月の売上/日</b>が前3ヶ月平均からどれだけ動いたかで、<b>崩れ始めた店</b>を早期検知。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <span className="muted" style={{ fontSize: 12 }}>対象 {sum.n}店（ABC実績・月次売上の取れるイニシエート店）・1〜11月</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="hd-sum">
          <div className="hd-tile crit"><span className="hd-t-lab">急落（−8%超）</span><span className="hd-t-big">{sum.drop}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">月次影響 {yen(sum.dropImpact)}</span></div>
          <div className="hd-tile ta-t-surge"><span className="hd-t-lab">急伸（+8%超）</span><span className="hd-t-big">{sum.surge}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">勝ち筋の横展開ヒント</span></div>
          <div className="hd-tile"><span className="hd-t-lab">安定</span><span className="hd-t-big">{sum.stable}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">±8%以内</span></div>
        </div>
      </div>

      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>急落アラート <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{drops.length}店・影響の大きい順</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />緊急対策を一括タスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hd-list">
          {drops.map((r) => row(r, true))}
          {!drops.length && <div className="muted" style={{ fontSize: 13, padding: "6px 2px" }}>急落店はありません。</div>}
        </div>
        <div className="abc-note">※ 売上/日＝月次売上(税抜)÷日数（月の日数差を除去）。増減率＝直近月(11月)÷前3ヶ月平均−1。月次影響＝(直近月−前3ヶ月)日商差×当月日数。店名クリックで店舗360°。</div>
      </div>

      {surges.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>急伸（好調） <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{surges.length}店・勝ち筋の横展開候補</span></h3>
          <div className="hd-list">{surges.map((r) => row(r, false))}</div>
          <div className="abc-note">※ 急伸店の施策・商品を「成功施策の横展開」で他店へ。新店・再開店は立ち上がりで大きく出ることがあります。</div>
        </div>
      )}
    </div>
  );
}

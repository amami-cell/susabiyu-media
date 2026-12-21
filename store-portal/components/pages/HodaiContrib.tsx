"use client";
import { useMemo, useState } from "react";
import { buildHodai, hdSummary, nomiUpside, NOMI_GP_PER_HEAD, type HdRow, type HdUpside } from "@/lib/hodaiContrib";
import { catSalesYoy } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const pct = (v: number, d = 1) => (v * 100).toFixed(d) + "%";
const yen = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e8) return `¥${(v / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `¥${Math.round(v / 1e4).toLocaleString()}万`;
  return `¥${Math.round(v).toLocaleString()}`;
};
const heads = (v: number) => `${Math.round(v).toLocaleString()}人`;
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");

const hdtid = (cd: string) => `hd-nomi-${cd}`;

export default function HodaiContrib() {
  const [iniOnly, setIniOnly] = useState(true);
  const all = useMemo(() => buildHodai(), []);
  const rows = useMemo(() => (iniOnly ? all.filter((r) => r.ini) : all), [all, iniOnly]);
  const sum = useMemo(() => hdSummary(rows), [rows]);
  const ups = useMemo(() => nomiUpside(rows, sum.nomiTarget), [rows, sum.nomiTarget]);
  const otoRows = useMemo(() => [...rows].sort((a, b) => b.otoContrib - a.otoContrib), [rows]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (u: HdUpside) => {
    const id = hdtid(u.cd);
    if (taskIds.has(id)) return;
    const title = `飲み放題アップセル強化：${nm(u.name)}（浸透${pct(u.nomiPen, 0)}→目標${pct(sum.nomiTarget, 0)}）`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: u.upsideGp >= 5_000_000 ? "高" : "中" } as Task);
  };
  const pending = useMemo(() => ups.filter((u) => !taskIds.has(hdtid(u.cd))), [ups, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "客数", "お通し浸透率", "お通し単価", "お通し売上", "お通し寄与率", "飲放浸透率", "飲放余地(人)", "飲放余地(粗利)", `飲放売上前年比%(${ABC_PREV_YEAR})`];
    const body = rows.map((r) => {
      const u = ups.find((x) => x.cd === r.cd);
      const ny = catSalesYoy(r.name, "nomihodai");
      return [nm(r.name), r.kyaku, pct(r.otoPen), Math.round(r.otoUnit), Math.round(r.otoSales), pct(r.otoContrib), pct(r.nomiPen), u ? Math.round(u.addHeads) : 0, u ? Math.round(u.upsideGp) : 0, ny != null ? ny.toFixed(0) : ""];
    });
    downloadCsv(`飲み放題お通し寄与_${todayTag()}`, [head, ...body]);
  };

  const upTotal = ups.reduce((s, u) => s + u.upsideGp, 0);
  const scale = Math.max(sum.nomiTarget * 1.5, ...rows.filter((r) => r.hasNomi).map((r) => r.nomiPen), 0.01);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>飲み放題・お通し寄与</h2>
        <span className="sp">FW実測。<b>浸透率（対客数）</b>と<b>売上寄与</b>を全店比較。低浸透×客数多の店はアップセル余地＝横展開先。</span>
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
          <div className="hd-tile oto">
            <span className="hd-t-lab">お通し 平均浸透率</span>
            <span className="hd-t-big">{pct(sum.otoPenAvg, 0)}</span>
            <span className="hd-t-sub">導入 {sum.otoN}/{sum.n}店</span>
          </div>
          <div className="hd-tile oto">
            <span className="hd-t-lab">お通し 売上寄与</span>
            <span className="hd-t-big">{pct(sum.otoContrib, 1)}</span>
            <span className="hd-t-sub">売上計 {yen(sum.otoSalesTotal)}・原価僅少でほぼ粗利</span>
          </div>
          <div className="hd-tile nomi">
            <span className="hd-t-lab">飲み放題 平均浸透率</span>
            <span className="hd-t-big">{pct(sum.nomiPenAvg, 1)}</span>
            <span className="hd-t-sub">運用 {sum.nomiN}/{sum.n}店</span>
          </div>
          <div className="hd-tile nomi">
            <span className="hd-t-lab">飲み放題 到達目標</span>
            <span className="hd-t-big">{pct(sum.nomiTarget, 1)}</span>
            <span className="hd-t-sub">対象内 上位25%ライン</span>
          </div>
        </div>
      </div>

      {/* 飲み放題アップセル余地 */}
      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>飲み放題アップセル余地 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{ups.length}店・余地計 {yen(upTotal)}</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />アップセル施策を一括タスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hd-list">
          {ups.map((u) => {
            const done = taskIds.has(hdtid(u.cd));
            const fillPct = Math.min(100, (u.nomiPen / scale) * 100);
            const tgtPct = Math.min(100, (sum.nomiTarget / scale) * 100);
            return (
              <div key={u.cd} className="hd-item">
                <button className="hd-it-nm" onClick={() => open(u.cd)} aria-label={`${nm(u.name)} の店舗360°を開く`}>{nm(u.name)}</button>
                <div className="hd-bar" role="img" aria-label={`飲み放題浸透率 ${pct(u.nomiPen)}（目標 ${pct(sum.nomiTarget)}）`}>
                  <span className="hd-bar-fill" style={{ width: `${fillPct}%` }} />
                  <span className="hd-bar-tgt" style={{ left: `${tgtPct}%` }} />
                </div>
                <span className="hd-it-pen">浸透<b className="fc-down">{pct(u.nomiPen)}</b></span>
                <span className="hd-chip">+{heads(u.addHeads)}</span>
                <span className="hd-it-gp">余地 {yen(u.upsideGp)}</span>
                {(() => { const ny = catSalesYoy(u.name, "nomihodai"); return ny != null
                  ? <span className={`gr-yoy ${yoyCls(ny)}`} title={`飲み放題の売上 前年同期比（${ABC_PREV_YEAR}年1〜11月比・ABC実績）`}>飲放前年{ny.toFixed(0)}%</span>
                  : <span className="gr-yoy muted" title="前年の飲み放題売上データなし">飲放前年—</span>; })()}
                <button className={`na-btn hd-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(u)}>{done ? "✓ 済" : "＋施策タスク"}</button>
              </div>
            );
          })}
          {!ups.length && <div className="muted" style={{ fontSize: 13, padding: "6px 2px" }}>目標水準に満たない店はありません。</div>}
        </div>
        <div className="abc-note">※ 余地＝（目標浸透率−現浸透率）×客数×飲み放題1名あたり粗利{yen(NOMI_GP_PER_HEAD)}（平均¥1,000×粗利率50%想定）。バーの縦線＝到達目標。<b>飲放前年○%</b>＝飲み放題カテゴリ売上の前年同期比（{ABC_PREV_YEAR}年1〜11月比・ABC実績、イニシエート店）。店名クリックで店舗360°。</div>
      </div>

      {/* お通し寄与一覧 */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>お通し寄与 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>売上寄与の大きい順</span></h3>
        <div className="hd-list">
          {otoRows.map((r) => {
            const low = r.hasOto && r.otoPen < 0.5;
            const salesKnown = r.otoSales > 0;
            return (
              <div key={r.cd} className={`hd-item${low ? " hd-flag" : ""}`}>
                <button className="hd-it-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>
                  {low && <span className="hd-it-badge">低浸透</span>}{!r.hasOto && <span className="hd-it-badge none">お通し無</span>}{nm(r.name)}
                </button>
                <span className="hd-it-pen">浸透<b>{r.hasOto ? pct(r.otoPen, 0) : "—"}</b></span>
                <span className="hd-it-pen">単価<b>{salesKnown ? yen(r.otoUnit) : "—"}</b></span>
                <span className="hd-chip oto">寄与 {salesKnown ? pct(r.otoContrib, 1) : "—"}</span>
                <span className="hd-it-gp">売上 {salesKnown ? yen(r.otoSales) : "—"}</span>
              </div>
            );
          })}
        </div>
        <div className="abc-note">※ お通し浸透率＝お通し数量÷客数。寄与率＝お通し売上÷総売上（お通しは原価僅少のためほぼ粗利）。浸透50%未満は取りこぼし候補。<b>お通しの前年比は非対応</b>（お通しはABCの独立カテゴリでなくアラカルト内の付だし品のため、前年の単独値が取れません）。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { buildSkuBench, skuBloatedCount, SKU_PREV_PERIOD, type SkuRow } from "@/lib/skuBench";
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
const skutid = (cd: string) => `sku-${cd}`;

export default function SkuBench() {
  const [iniOnly, setIniOnly] = useState(true);
  const { rows, medItems, medSPI, maxItems } = useMemo(() => buildSkuBench(iniOnly), [iniOnly]);
  const bloatedN = useMemo(() => skuBloatedCount(rows), [rows]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: SkuRow) => {
    const id = skutid(r.cd);
    if (taskIds.has(id)) return;
    const title = `メニュー品目整理：${nm(r.name)}（品目${r.items}・1品目あたり売上${yen(r.salesPerItem)}）`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: "中" } as Task);
  };
  const bloated = useMemo(() => rows.filter((r) => r.bloated), [rows]);
  const pending = useMemo(() => bloated.filter((r) => !taskIds.has(skutid(r.cd))), [bloated, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "品目数", "1品目あたり売上", "原価率%", "客単価", "判定", "前年品目数", "品目数前年比%", "1品目あたり売上前年比%"];
    const body = rows.map((r) => [nm(r.name), r.items, Math.round(r.salesPerItem), r.costRate.toFixed(1), Math.round(r.tanka), r.bloated ? "過剰SKU候補" : "",
      r.prevItems ?? "", r.itemsYoY != null ? r.itemsYoY.toFixed(0) : "", r.spiYoY != null ? r.spiYoY.toFixed(0) : ""]);
    downloadCsv(`メニュー品目数ベンチマーク_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>メニュー品目数ベンチマーク</h2>
        <span className="sp">FW実測。<b>提供品目数</b>と<b>1品目あたり売上</b>を全店比較。多品目×低効率は死に筋整理・メニュー改定の候補。</span>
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
          <div className="hd-tile"><span className="hd-t-lab">中央値 品目数</span><span className="hd-t-big">{medItems}<em style={{ fontSize: 14, fontWeight: 600 }}>品</em></span><span className="hd-t-sub">提供メニュー種類</span></div>
          <div className="hd-tile"><span className="hd-t-lab">中央値 1品目あたり売上</span><span className="hd-t-big">{yen(medSPI)}</span><span className="hd-t-sub">高いほど効率的</span></div>
          <div className="hd-tile crit"><span className="hd-t-lab">過剰SKU候補</span><span className="hd-t-big">{bloatedN}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">多品目 × 低効率</span></div>
        </div>
      </div>

      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>品目数ランキング <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>多い順</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />過剰SKUをメニュー見直しタスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hd-list">
          {rows.map((r) => {
            const done = taskIds.has(skutid(r.cd));
            const barPct = Math.min(100, (r.items / maxItems) * 100);
            const medPct = Math.min(100, (medItems / maxItems) * 100);
            return (
              <div key={r.cd} className={`hd-item${r.bloated ? " hd-flag" : ""}`}>
                <button className="hd-it-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>
                  {r.bloated && <span className="hd-it-badge">過剰SKU</span>}{nm(r.name)}
                </button>
                <div className="hd-bar" role="img" aria-label={`品目数 ${r.items}（中央値 ${medItems}）`}>
                  <span className={`hd-bar-fill ${r.bloated ? "cb-bar-hi" : "cb-bar-ok"}`} style={{ width: `${barPct}%` }} />
                  <span className="hd-bar-tgt" style={{ left: `${medPct}%` }} />
                </div>
                <span className="hd-it-pen">品目<b className={r.bloated ? "fc-down" : ""}>{r.items}</b>{r.itemsYoY != null && <i className="sku-yoy" title={`品目数 前年同期比（前年 ${r.prevItems}品）`}> 前年{r.itemsYoY.toFixed(0)}%</i>}</span>
                <span className="hd-chip">1品目 {yen(r.salesPerItem)}{r.spiYoY != null && <b className={r.spiYoY >= 103 ? "fc-up" : r.spiYoY <= 97 ? "fc-down" : ""} style={{ marginLeft: 5 }} title="1品目あたり売上 前年同期比（高い＝効率改善）">前年{r.spiYoY.toFixed(0)}%</b>}</span>
                <span className="hd-it-pen">原価<b>{r.costRate.toFixed(1)}%</b></span>
                {r.bloated
                  ? <button className={`na-btn hd-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : "＋見直しタスク"}</button>
                  : <span className="cb-ok">—</span>}
              </div>
            );
          })}
        </div>
        <div className="abc-note">※ 品目数＝期間内に売上のあったメニュー種類数。1品目あたり売上＝税抜売上÷品目数（低いほど死に筋が多い）。過剰SKU候補＝品目数が中央値超 かつ 1品目あたり売上が中央値未満。<b>前年○%</b>＝{SKU_PREV_PERIOD}との同期比（イニシエート店のみ）。品目数は増加＝必ずしも良ではないため色付けなし、1品目あたり売上は高い＝効率改善で緑。バーの縦線＝中央値。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

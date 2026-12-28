"use client";
import { useMemo, useState } from "react";
import { buildUnifiedAlerts, SIG_META, type SigKind, type UaRow } from "@/lib/unifiedAlert";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const SIG_ORDER: SigKind[] = ["loss", "drop", "landing", "yoy", "cost", "upsell", "sku"];
const uatid = (cd: string) => `ua-${cd}`;
const PRI_CLS: Record<UaRow["priority"], string> = { 高: "ua-p-hi", 中: "ua-p-mid", 低: "ua-p-lo" };

export default function UnifiedAlert() {
  const [iniOnly, setIniOnly] = useState(true);
  const { rows, counts, highN } = useMemo(() => buildUnifiedAlerts(iniOnly), [iniOnly]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: UaRow) => {
    const id = uatid(r.cd);
    if (taskIds.has(id)) return;
    const labels = r.signals.slice(0, 3).map((s) => s.label).join("・");
    create("tasks", { id, title: `重点対応：${nm(r.name)}（${labels}）`, assignee: "本部販促", due: "", status: "未着手", priority: "高" } as Task);
  };
  const highs = useMemo(() => rows.filter((r) => r.priority === "高"), [rows]);
  const pending = useMemo(() => highs.filter((r) => !taskIds.has(uatid(r.cd))), [highs, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "優先度", "スコア", "シグナル", "最優先の打ち手"];
    const body = rows.map((r) => [nm(r.name), r.priority, r.score, r.signals.map((s) => s.label).join(" / "), r.signals[0]?.action ?? ""]);
    downloadCsv(`店舗統合アラート_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗統合アラート</h2>
        <span className="sp">各分析の<b>全シグナル</b>を店舗ごとに統合し、要注意スコアで優先度ランキング。どの店をどの観点で見るべきか。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>要対策 {rows.length}店（うち高優先 {highN}店）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="ua-legend">
          {SIG_ORDER.map((k) => (
            <span key={k} className={`ua-chip ${SIG_META[k].cls}`} title={SIG_META[k].group === "problem" ? "問題シグナル" : "改善余地シグナル"}>
              {SIG_META[k].label}<b>{counts[k]}</b>
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>優先度ランキング <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>要注意スコア順</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />高優先を一括タスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hd-list">
          {rows.map((r) => {
            const done = taskIds.has(uatid(r.cd));
            return (
              <div key={r.cd} className={`ua-item ${PRI_CLS[r.priority]}`}>
                <div className="ua-top">
                  <span className={`ua-pri ${PRI_CLS[r.priority]}`}>{r.priority}</span>
                  <button className="ua-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>{nm(r.name)}</button>
                  <span className="ua-score" title="要注意スコア">{r.score}</span>
                  {r.priority === "高"
                    ? <button className={`na-btn ua-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : "＋重点対応"}</button>
                    : <span className="ua-sp" />}
                </div>
                <div className="ua-bot">
                  <div className="ua-chips">
                    {r.signals.map((s, i) => <span key={i} className={`ua-chip ${s.cls}`}>{s.label}<em>{s.detail}</em></span>)}
                  </div>
                  <div className="ua-action"><span className="ua-action-k">打ち手</span>{r.signals[0]?.action}</div>
                </div>
              </div>
            );
          })}
          {!rows.length && <div className="muted" style={{ fontSize: 13, padding: "6px 2px" }}>要対策の店舗はありません。</div>}
        </div>
        <div className="abc-note">※ スコア＝各シグナルの重み合計（不採算30・急落28・着地割れ15〜26・前年割れ18・原価余地8・飲放余地6・過剰SKU5）。高≥50／中≥25。各シグナルは専用ページと同一ロジック。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

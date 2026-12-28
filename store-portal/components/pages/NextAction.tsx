"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { buildRecommendations, RECO_TYPE_LABEL, type RecoType, type Reco } from "@/lib/nextAction";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const TYPES: (RecoType | "all")[] = ["all", "decline", "tanka", "kyaku", "cost", "weekday", "category"];
const prioCls = (p: number) => (p >= 70 ? "hi" : p >= 50 ? "mid" : "lo");

export default function NextAction() {
  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const [type, setType] = useState<RecoType | "all">("all");
  const [iniOnly, setIniOnly] = useState(false);

  const all = useMemo(() => buildRecommendations(), []);
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const rows = useMemo(() => {
    let r = all;
    if (iniOnly) r = r.filter((x) => x.ini);
    if (type !== "all") r = r.filter((x) => x.type === type);
    return r.slice(0, 60);
  }, [all, type, iniOnly]);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));
  const taskId = (r: Reco) => `task-reco-${r.cd}-${r.type}`;
  const makeTask = (r: Reco) => {
    const id = taskId(r);
    if (taskIds.has(id)) return;
    const task: Task = { id, title: `【${nm(r.name)}】${r.action}`, assignee: "本部販促", due: "", status: "未着手", priority: r.priority >= 70 ? "高" : r.priority >= 50 ? "中" : "低" };
    create("tasks", task);
  };
  const makeAll = () => { for (const r of rows) { const id = taskId(r); if (!taskIds.has(id)) makeTask(r); } };

  const exportCsv = () => {
    const head = ["優先度", "店名", "イニシエート", "種別", "課題", "根拠", "推奨アクション"];
    const body = rows.map((r) => [r.priority, nm(r.name), r.ini ? "○" : "", RECO_TYPE_LABEL[r.type], r.title, r.reason, r.action]);
    downloadCsv(`打ち手レコメンド_${todayTag()}`, [head, ...body]);
  };

  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const r of all) c[r.type] = (c[r.type] ?? 0) + 1; return c; }, [all]);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>打ち手レコメンド</h2>
        <span className="sp">各分析のシグナル（前年割れ・客単価/客数要因・原価率・弱い曜日・カテゴリ構成）を店別に統合し、優先度順の推奨アクションを提示。ワンクリックでタスク化。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
          <div className="na-types">
            {TYPES.map((t) => <button key={t} className={`na-type${type === t ? " on" : ""}`} onClick={() => setType(t)}>{t === "all" ? `全て ${all.length}` : `${RECO_TYPE_LABEL[t]} ${counts[t] ?? 0}`}</button>)}
          </div>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="exp-bar" style={{ marginLeft: "auto", gap: 6 }}>
            <button className="exp-btn" onClick={makeAll}><Icon name="ListChecks" size={12} />表示分を一括タスク化</button>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          </span>
        </div>

        <div className="na-list">
          {rows.map((r, i) => {
            const done = taskIds.has(taskId(r));
            return (
              <div key={r.cd + r.type + i} className="na-item">
                <span className={`na-prio ${prioCls(r.priority)}`} title="優先度">{r.priority}</span>
                <div className="na-main">
                  <div className="na-top">
                    <button className="na-nm" onClick={() => open(r.cd)} title="店舗360°">{r.ini ? "◆ " : ""}{nm(r.name)}</button>
                    <span className={`na-tag na-${r.type}`}>{r.tag}</span>
                    <span className="na-title">{r.title}</span>
                  </div>
                  <div className="na-reason">{r.reason}</div>
                  <div className="na-action"><Icon name="Lightbulb" size={12} />{r.action}</div>
                </div>
                <div className="na-cta">
                  <button className={`na-btn${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ タスク化済" : "＋ タスク化"}</button>
                  <button className="na-go" onClick={() => open(r.cd)} title="店舗360°"><Icon name="Maximize2" size={13} /></button>
                </div>
              </div>
            );
          })}
          {!rows.length && <div className="muted" style={{ fontSize: 12, padding: 12 }}>該当する打ち手はありません。</div>}
        </div>
        <div className="tr-note">※ 優先度は各シグナルの深刻度×店舗規模で算出（0〜100）。「タスク化」で本部販促のタスク一覧へ登録（同一店×種別は重複登録されません）。店名クリックで店舗360°ドロワー。</div>
      </div>
    </div>
  );
}

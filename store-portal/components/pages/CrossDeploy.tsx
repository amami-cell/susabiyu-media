"use client";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { buildCrossDeploy, type Target } from "@/lib/crossDeploy";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");

export default function CrossDeploy() {
  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const groups = useMemo(() => buildCrossDeploy(), []);
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const tid = (cd: string) => `task-deploy-${cd}`;
  const makeTask = (t: Target, action: string, modelName: string) => {
    const id = tid(t.cd);
    if (taskIds.has(id)) return;
    const task: Task = { id, title: `【${nm(t.name)}】${action}（お手本: ${nm(modelName)}）`, assignee: "本部販促", due: "", status: "未着手", priority: t.yoyS != null && t.yoyS < 100 ? "高" : "中" };
    create("tasks", task);
  };

  const exportCsv = () => {
    const head = ["カテゴリ型", "お手本店", "お手本偏差値", "展開先店", "展開先の状況", "推奨アクション"];
    const body = groups.flatMap((g) => g.targets.map((t) => [g.type, nm(g.model?.name ?? ""), g.model?.comp.toFixed(1) ?? "", nm(t.name), t.reason, g.action]));
    downloadCsv(`横展開レコメンド_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>成功施策の横展開</h2>
        <span className="sp">同じカテゴリ型の<b>好調店（お手本）</b>の勝ち筋を、<b>同型の弱点店</b>へ横展開する提案。偏差値・前年比で展開先を抽出。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
      </div>

      {groups.length ? groups.map((g) => (
        <div key={g.type} className="card xd-card">
          <div className="xd-head">
            <span className="xd-type">{g.type}</span>
            <span className="xd-angle">勝ち筋：{g.angle}</span>
          </div>
          {g.model && (
            <div className="xd-model">
              <span className="xd-model-k">🏆 お手本</span>
              <button className="xd-model-nm" onClick={() => open(g.model!.cd)}>{nm(g.model.name)}</button>
              <span className="xd-model-s">{g.model.strength}</span>
            </div>
          )}
          <div className="xd-arrow">↓ 同型の弱点店へ展開（{g.targets.length}店）</div>
          <div className="xd-list">
            {g.targets.map((t) => {
              const done = taskIds.has(tid(t.cd));
              return (
                <div key={t.cd} className="xd-item">
                  <button className="xd-nm" onClick={() => open(t.cd)}>{nm(t.name)}</button>
                  <span className={`xd-reason${t.yoyS != null && t.yoyS < 100 ? " bad" : ""}`}>{t.reason}</span>
                  <span className="xd-action">{g.action}</span>
                  <span className="xd-cta">
                    <button className={`na-btn${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(t, g.action, g.model?.name ?? "")}>{done ? "✓ タスク化済" : "＋ タスク化"}</button>
                    <button className="na-go" onClick={() => open(t.cd)} title="店舗360°"><Icon name="Maximize2" size={13} /></button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )) : <div className="card"><div className="muted" style={{ fontSize: 12 }}>横展開の候補が見つかりません。</div></div>}

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ お手本＝同じカテゴリ型で総合偏差値が最も高い店。展開先＝同型でお手本より偏差値が低い、または前年割れの店。勝ち筋（宴会・飲み放題・ランチ・食べ放題の訴求）を展開先に適用。効果は<b>施策効果測定</b>で事後検証できます。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { buildCrossDeploy, type Target } from "@/lib/crossDeploy";
import { buildWinnerPlays } from "@/lib/winnerPlays";
import { buildHappyHourTargets } from "@/lib/happyHourTargets";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const TAG_CLS: Record<string, string> = { overall: "wp-tg-ov", band: "wp-tg-bd", dow: "wp-tg-dw", media: "wp-tg-md" };

export default function CrossDeploy() {
  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const groups = useMemo(() => buildCrossDeploy(), []);
  const plays = useMemo(() => buildWinnerPlays(), []);
  const hh = useMemo(() => buildHappyHourTargets(), []);
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const tid = (cd: string) => `task-deploy-${cd}`;
  const makeTask = (t: Target, action: string, modelName: string) => {
    const id = tid(t.cd);
    if (taskIds.has(id)) return;
    const task: Task = { id, title: `【${nm(t.name)}】${action}（お手本: ${nm(modelName)}）`, assignee: "本部販促", due: "", status: "未着手", priority: t.yoyS != null && t.yoyS < 100 ? "高" : "中" };
    create("tasks", task);
  };

  // 勝ち筋プレイの展開先タスク
  const ptid = (winnerCd: string, targetCd: string) => `task-wplay-${winnerCd}-${targetCd}`;
  const makePlayTask = (winnerCd: string, winnerName: string, targetCd: string, targetName: string, action: string) => {
    const id = ptid(winnerCd, targetCd);
    if (taskIds.has(id)) return;
    const task: Task = { id, title: `【${nm(targetName)}】${action}（勝ち筋: ${nm(winnerName)}）`, assignee: "本部販促", due: "", status: "未着手", priority: "高" };
    create("tasks", task);
  };

  // ハッピーアワー横展開タスク
  const hhtid = (cd: string) => `task-hh-${cd}`;
  const makeHhTask = (cd: string, name: string) => {
    const id = hhtid(cd);
    if (taskIds.has(id)) return;
    const task: Task = { id, title: `【${nm(name)}】ハッピーアワー（¥80タイムサービス）導入 ― 入りだし・アイドル帯の集客（こまつ原の横展開）`, assignee: "本部販促", due: "", status: "未着手", priority: "中" };
    create("tasks", task);
  };
  const hhPending = useMemo(() => hh.targets.filter((t) => !taskIds.has(hhtid(t.cd))), [hh, taskIds]);
  const makeAllHh = () => hhPending.forEach((t) => makeHhTask(t.cd, t.name));

  const exportCsv = () => {
    const head = ["区分", "お手本/勝ち筋店", "勝ち筋", "展開先店", "展開先の状況", "推奨アクション"];
    const wbody = plays.flatMap((p) => p.targets.map((t) => ["着地勝ち筋", nm(p.name), `${p.primary.label}（着地前年比${p.yoyPct.toFixed(0)}%）`, nm(t.name), t.detail, p.primary.action]));
    const hbody = hh.targets.map((t) => ["ハッピーアワー", "こまつ原", "¥80タイムサービスで入りだし集客", nm(t.name), `アイドル帯${t.idleShare.toFixed(0)}%・ディナー${t.dinnerShare.toFixed(0)}%`, "入りだし・アイドル帯に¥80看板→フード/飲放で回収"]);
    const body = groups.flatMap((g) => g.targets.map((t) => ["カテゴリ型", nm(g.model?.name ?? ""), g.type, nm(t.name), t.reason, g.action]));
    downloadCsv(`横展開レコメンド_${todayTag()}`, [head, ...wbody, ...hbody, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>成功施策の横展開</h2>
        <span className="sp"><b>着地見込みが伸びている店</b>の勝ち筋（強い時間帯・曜日・媒体クーポン）を、<b>同型の伸び悩み店</b>へ横展開する提案。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
      </div>

      {/* 着地トップ店の勝ち筋 → 横展開 */}
      {plays.length > 0 && (
        <div className="card wp-wrap">
          <h3 style={{ marginTop: 0 }}><span className="emoji">🔥</span>着地トップ店の勝ち筋 → 横展開<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>着地前年比{`\u2265`}105%の勝ち筋店 {plays.length}件</span></h3>
          {plays.map((p) => (
            <div key={p.cd} className="wp-card">
              <div className="wp-head">
                <button className="wp-model" onClick={() => open(p.cd)}>🏆 {nm(p.name)}</button>
                <span className="wp-type">{p.type}</span>
                <span className="wp-tags">{p.tags.map((t, i) => <span key={i} className={`wp-tg ${TAG_CLS[t.kind]}`}>{t.label}</span>)}</span>
              </div>
              <div className="wp-play"><span className="wp-play-k">勝ち筋</span><b>{p.primary.label}</b>の強化 → {p.primary.action}</div>
              <div className="xd-arrow">↓ 同型の伸び悩み店へ展開（{p.targets.length}店）</div>
              <div className="xd-list">
                {p.targets.map((t) => {
                  const done = taskIds.has(ptid(p.cd, t.cd));
                  return (
                    <div key={t.cd} className="xd-item">
                      <button className="xd-nm" onClick={() => open(t.cd)}>{nm(t.name)}</button>
                      <span className="xd-reason bad">{t.detail}</span>
                      <span className="xd-action">{p.primary.action}</span>
                      <span className="xd-cta">
                        <button className={`na-btn${done ? " done" : ""}`} disabled={done} onClick={() => makePlayTask(p.cd, p.name, t.cd, t.name, p.primary.action)}>{done ? "✓ タスク化済" : "＋ タスク化"}</button>
                        <button className="na-go" onClick={() => open(t.cd)} title="店舗360°"><Icon name="Maximize2" size={13} /></button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="tr-note" style={{ marginBottom: 0 }}>※ 勝ち筋店＝{`12月`}の着地見込みが前年比105%以上の店。勝ち筋＝着地の伸びを牽引する時間帯/曜日/媒体クーポン。展開先＝同じカテゴリ型で着地が前年割れの店（勝ち筋の次元でも弱い店を優先）。効果は<b>施策効果測定</b>で事後検証できます。</div>
        </div>
      )}

      {/* こまつ原ハッピーアワー → 横展開候補 */}
      {hh.targets.length > 0 && (
        <div className="card xd-card">
          <h3 style={{ marginTop: 0 }}>
            <span className="emoji">🍺</span>こまつ原ハッピーアワー → 横展開候補
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>ディナー偏重・アイドル帯が薄い同型店 {hh.targets.length}店</span>
            <button className="na-btn fc-al-bulk" style={{ marginLeft: "auto" }} disabled={!hhPending.length} onClick={makeAllHh}>
              <Icon name="ListChecks" size={13} />一括タスク化{hhPending.length ? `（${hhPending.length}）` : ""}
            </button>
          </h3>
          <div className="wp-play"><span className="wp-play-k">勝ち筋</span>こまつ原は<b>¥80タイムサービス（ハイボール・サワー・梅酒）</b>で入りだし集客＋飲み放題・フードで回収。アイドル/入りだし帯の弱い店に横展開。</div>
          <div className="xd-arrow">↓ アイドル帯が中央値（{hh.medIdle.toFixed(0)}%）未満 かつ ディナー偏重の店へ（{hh.year}年・時間帯構成）</div>
          <div className="xd-list">
            {hh.targets.map((t) => {
              const done = taskIds.has(hhtid(t.cd));
              return (
                <div key={t.cd} className="xd-item">
                  <button className="xd-nm" onClick={() => open(t.cd)}>{nm(t.name)}</button>
                  <span className="xd-reason bad">アイドル{t.idleShare.toFixed(0)}%・ディナー{t.dinnerShare.toFixed(0)}%</span>
                  <span className="xd-action">入りだし(16-18時)・平日アイドルに¥80看板 → フード/飲放で回収</span>
                  <span className="xd-cta">
                    <button className={`na-btn${done ? " done" : ""}`} disabled={done} onClick={() => makeHhTask(t.cd, t.name)}>{done ? "✓ タスク化済" : "＋ タスク化"}</button>
                  </span>
                </div>
              );
            })}
          </div>
          <div className="tr-note" style={{ marginBottom: 0 }}>※ 候補＝アイドル帯(14-17時)売上構成比が全店中央値（{hh.medIdle.toFixed(0)}%）未満 かつ ディナー帯が中央値（{hh.medDinner.toFixed(0)}%）以上＝こまつ原と同じ「ディナー偏重・早い時間が薄い」構造の店。ピーク(18-20時)には出さず、入りだし前・アイドルに限定。効果は<b>施策効果測定</b>で事後検証。</div>
        </div>
      )}

      <div className="xd-sec-sep">カテゴリ型ベースの横展開（総合偏差値）</div>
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

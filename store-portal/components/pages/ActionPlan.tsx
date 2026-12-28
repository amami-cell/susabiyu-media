"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildActionPlan, type ActionItem } from "@/lib/actionPlan";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import type { Task } from "@/lib/types";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");

export default function ActionPlan() {
  const r = useMemo(() => buildActionPlan(), []);
  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const go = (page: string, store: string) => { useStore.getState().setFocusStore(store); if (typeof location !== "undefined") location.hash = page; };

  const makeTask = (a: ActionItem) => {
    if (taskIds.has(a.id)) return;
    create("tasks", { id: a.id, title: a.title, assignee: "本部販促", due: "", status: "未着手", priority: a.conf === "高" ? "高" : "中" } as Task);
  };
  const top = r.items.slice(0, 40);
  const { q, setQ, sort, toggle, view } = useTableSort(top, {
    name: (a) => a.store, conf: (a) => a.conf, amount: (a) => a.amount,
  }, { text: (a) => a.store });
  const pending = top.filter((a) => !taskIds.has(a.id));
  const makeAll = () => pending.forEach(makeTask);

  const exportCsv = () => {
    const head = ["優先度", "店舗", "打ち手", "種別", "確度", "余地金額", "アクション"];
    const body = r.items.map((a, i) => [i + 1, a.store, a.leverLabel, a.kind, a.conf, Math.round(a.amount), a.title.split("：")[1] ?? ""]);
    downloadCsv(`本部実行プラン_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>本部 実行プラン</h2>
        <span className="sp">全社ポテンシャル統合の店舗×打ち手を<b>金額×確度</b>で優先順位づけ。各アクションはワンクリックで<b>タスク化</b>（本部販促に登録）。「気づき→実行」のループを閉じる。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="ListChecks" size={15} />実行プラン（余地2百万以上・{r.items.length}件）</span>
          <span className="exp-bar">
            <button className="na-btn" style={{ marginRight: 6 }} disabled={!pending.length} onClick={makeAll}>{pending.length ? `＋ 上位${top.length}件をまとめてタスク化（未登録${pending.length}）` : "✓ 上位すべてタスク化済"}</button>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          </span>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 優先スコア＝余地金額×確度（原価・値引き=1.0／値上げ=0.8／曜日・宴会=0.7）。確度「高」＝粗利直結（原価・値引き）、「中」＝増収系（値上げ・曜日・宴会）。タスクは<b>タスク一覧</b>に本部販促・優先度つきで登録されます（重複登録なし）。金額は理論上の上限です。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">✅</span>優先アクション（上位40・スコア順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={top.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="実行プラン（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th>#</th>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>打ち手</th>
                <ThSort label="確度" k="conf" sort={sort} toggle={toggle} />
                <ThSort label="余地" k="amount" sort={sort} toggle={toggle} />
                <th>タスク</th>
              </tr>
            </thead>
            <tbody>
              {view.map((a, i) => {
                const done = taskIds.has(a.id);
                return (
                  <tr key={a.id}>
                    <td className="num muted">{i + 1}</td>
                    <td className="rowh"><button className="roi-store" onClick={() => go(a.page, a.store)}>{a.store}</button></td>
                    <td style={{ textAlign: "left" }}>
                      <span className={"roi-pill " + (a.kind === "粗利" ? "roi-pill-good" : "roi-pill-warn")} style={{ fontSize: 9.5, marginRight: 6 }}>{a.leverLabel}</span>
                      <span className="muted" style={{ fontSize: 11.5 }}>{a.title.split("：")[1]}</span>
                    </td>
                    <td className="num"><span className={a.conf === "高" ? "fc-up" : "muted"} style={{ fontSize: 11.5 }}>{a.conf}</span></td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>+{man(a.amount)}</td>
                    <td><button className={`na-btn${done ? " done" : ""}`} style={{ fontSize: 11, padding: "3px 10px" }} disabled={done} onClick={() => makeTask(a)}>{done ? "✓ 登録済" : "＋ タスク化"}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 打ち手名クリックで該当分析（その店にフォーカス）へ。原価・値引きは確度が高く（粗利直結）優先度上位。集客系（曜日・宴会）は中確度。タスク化後は<b>タスク一覧</b>で進捗管理を。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { profitByBand, PB_STORES, PB_YEARS, type BandProfit } from "@/lib/profitBand";
import { forecastAlerts } from "@/lib/forecast";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import type { Task } from "@/lib/types";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const man = (n: number) => "¥" + (n / 10000).toLocaleString(undefined, { maximumFractionDigits: 0 }) + "万";

export default function ProfitBand() {
  const [cd, setCd] = useState<string>("all");
  const [year, setYear] = useState<string>(PB_YEARS[PB_YEARS.length - 1] ?? "2026");
  const r = useMemo(() => profitByBand(cd, year), [cd, year]);
  const gpMax = Math.max(1, ...r.bands.map((b) => b.gp));
  const scopeName = cd === "all" ? "全社（イニシエート）" : nm(PB_STORES.find((s) => s.cd === cd)?.name ?? "");
  const scopeShort = cd === "all" ? "全社" : nm(PB_STORES.find((s) => s.cd === cd)?.name ?? "");
  const top = r.bands.find((b) => b.key === r.topKey);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const btid = (storeCd: string, key: string) => `task-profitband-${storeCd}-${key}`;
  const makeBandTask = (storeCd: string, storeName: string, b: BandProfit) => {
    const id = btid(storeCd, b.key);
    if (taskIds.has(id)) return;
    const eff = b.index >= 0 ? `高効率帯(稼ぐ指数+${b.index.toFixed(1)}・粗利率${(100 - b.costRate).toFixed(0)}%)` : `粗利率${(100 - b.costRate).toFixed(0)}%`;
    const title = `【${storeName}】${b.label}帯（${b.range}）の集客施策 ｜ ${eff}・粗利${man(b.gp)}`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: b.index >= 0.2 ? "高" : "中" } as Task);
  };

  // 着地アラート店 × 各店の最効率帯（構成比10%以上で稼ぐ指数が最大）
  const alertBest = useMemo(() => {
    return forecastAlerts().map((a) => {
      const res = profitByBand(a.cd, year);
      const mat = res.bands.filter((b) => b.salesShare >= 10);
      const best = (mat.length ? mat : res.bands).reduce((x, y) => (y.index > x.index ? y : x), (mat.length ? mat : res.bands)[0]);
      return best ? { cd: a.cd, name: nm(a.name), band: best, yoyPct: a.yoyPct } : null;
    }).filter(Boolean) as { cd: string; name: string; band: BandProfit; yoyPct: number }[];
  }, [year]);
  const alertPending = alertBest.filter((x) => !taskIds.has(btid(x.cd, x.band.key)));
  const makeAllAlertBest = () => alertPending.forEach((x) => makeBandTask(x.cd, x.name, x.band));

  const exportCsv = () => {
    const head = ["時間帯", "売上(税抜)", "粗利", "粗利率%", "原価率%", "売上構成比%", "粗利構成比%", "稼ぐ指数(pt)"];
    const body = r.bands.map((b) => [b.label, Math.round(b.net), Math.round(b.gp), (100 - b.costRate).toFixed(1), b.costRate.toFixed(1), b.salesShare.toFixed(1), b.gpShare.toFixed(1), b.index.toFixed(1)]);
    downloadCsv(`稼ぐ時間帯_${cd === "all" ? "全社" : cd}_${year}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>稼ぐ時間帯</h2>
        <span className="sp">FW実測。時間帯別の<b>粗利（売上税抜−原価）</b>で利益貢献の大きい帯を可視化。<b>稼ぐ指数＝粗利構成比−売上構成比</b>（プラス＝高効率）。※人件費は含みません。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          <label className="abc-field"><span>対象</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              <option value="all">全社（イニシエート）</option>
              {PB_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <label className="abc-field"><span>年</span>
            <select value={year} onChange={(e) => setYear(e.target.value)}>{PB_YEARS.map((y) => <option key={y} value={y}>{y}年</option>)}</select>
          </label>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        {top && (
          <div className="kpis">
            <div className="kpi">
              <div className="k"><Icon name="Ticket" size={14} />粗利 計（税抜）</div>
              <div className="v">{man(r.totalGp)}</div>
              <div className="d muted">売上計 {man(r.totalNet)}・{year}年{r.months.length}か月</div>
            </div>
            <div className="kpi">
              <div className="k"><Icon name="TrendingUp" size={14} />稼ぎ頭の時間帯</div>
              <div className="v" style={{ color: "var(--blue)" }}>{top.label}<span className="muted" style={{ fontSize: 14 }}> {top.range}</span></div>
              <div className="d muted">粗利 {man(top.gp)}（粗利構成 {top.gpShare.toFixed(0)}%）</div>
            </div>
            <div className="kpi">
              <div className="k"><Icon name="Gauge" size={14} />最も効率的な帯</div>
              {(() => { const eff = r.bands.reduce((a, b) => (b.index > a.index ? b : a)); return (<>
                <div className="v">{eff.label}</div>
                <div className="d muted">稼ぐ指数 {eff.index >= 0 ? "+" : ""}{eff.index.toFixed(1)}pt・粗利率{(100 - eff.costRate).toFixed(0)}%</div>
              </>); })()}
            </div>
          </div>
        )}
      </div>

      {alertBest.length > 0 && (
        <div className="card fc-alert-card">
          <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">⚠️</span>着地アラート店の集客（最効率帯）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>前年割れ見込み {alertBest.length}店</span></span>
            <button className="na-btn fc-al-bulk" style={{ marginLeft: "auto" }} disabled={!alertPending.length} onClick={makeAllAlertBest}>
              {alertPending.length ? `＋ 全アラート店の最効率帯を一括タスク化（${alertPending.length}店）` : "✓ 全アラート店 タスク化済"}
            </button>
          </h3>
          <div className="pb-al-list">
            {alertBest.map((x) => {
              const done = taskIds.has(btid(x.cd, x.band.key));
              return (
                <span key={x.cd} className={`pb-al-chip${done ? " done" : ""}`}>
                  <StoreName cd={x.cd} name={x.name} /><i className={`tb-dot ${x.band.cls}`} />{x.band.label}帯<em>稼ぐ指数{x.band.index >= 0 ? "+" : ""}{x.band.index.toFixed(1)}</em>{done && <span className="pb-al-done">✓</span>}
                </span>
              );
            })}
          </div>
          <div className="abc-note">※ 着地が前年割れ見込みのアラート店について、各店の最も効率的な時間帯（構成比10%以上で稼ぐ指数が最大）の集客施策を一括でタスク登録します。歌舞伎町は深夜、多くの店はディナーが対象（優先度は稼ぐ指数で自動設定）。</div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}><span className="emoji">💰</span>時間帯別の粗利貢献｜{scopeName}・{year}年</h3>
        <div className="pb-rows">
          {r.bands.map((b) => {
            const done = taskIds.has(btid(cd, b.key));
            return (
            <div key={b.key} className="pb-row">
              <span className="pb-lab"><i className={`tb-dot ${b.cls}`} />{b.label}<em>{b.range}</em></span>
              <span className="pb-bar"><i className={b.cls} style={{ width: `${(b.gp / gpMax) * 100}%` }} /></span>
              <span className="pb-gp">{man(b.gp)}<em>粗利構成{b.gpShare.toFixed(0)}%</em></span>
              <span className="pb-cr">粗利率{(100 - b.costRate).toFixed(0)}%</span>
              <span className={`pb-idx ${b.index >= 0 ? "pos" : "neg"}`}>稼ぐ指数 {b.index >= 0 ? "+" : ""}{b.index.toFixed(1)}</span>
              <button className={`na-btn pb-task${done ? " done" : ""}`} disabled={done} onClick={() => makeBandTask(cd, scopeShort, b)}>{done ? "✓ 済" : "＋集客タスク"}</button>
            </div>
          );})}
        </div>
        <div className="abc-note">※ 粗利＝売上(税抜)−原価。粗利構成比＝各帯の粗利が全体に占める割合。<b>稼ぐ指数＝粗利構成比−売上構成比</b>（プラス＝売上比率より粗利比率が高い＝原価率が低く効率的な帯）。<b>人件費は含みません</b>（FWの人件費データは別モジュールのため）。真の時間帯別利益には人件費の加味が必要です。「＋集客タスク」で、その帯の集客施策を優先度つきでタスク一覧に登録できます（高効率帯は優先度「高」）。</div>
      </div>
    </div>
  );
}

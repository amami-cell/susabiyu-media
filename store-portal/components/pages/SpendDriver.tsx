"use client";
import { useMemo, useState } from "react";
import { buildSpendDrivers, sdSummary, driverCounts, DRIVER_INFO, DRIVER_ORDER, type SdRow, type Driver } from "@/lib/spendDriver";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");

// 符号付きの金額（億/万）。±付き。
function yen(v: number): string {
  const sign = v < 0 ? "−" : v > 0 ? "+" : "";
  const a = Math.abs(v);
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
}
const yenAbs = (v: number) => yen(v).replace(/^[+−]/, "");

const sdtid = (cd: string) => `sd-${cd}`;
const taskFor = (r: SdRow) =>
  r.driver === "spend"
    ? `単価テコ入れ：${nm(r.name)}（客単価前年比${r.yoyT.toFixed(0)}%）`
    : `集客強化：${nm(r.name)}（客数前年比${r.yoyK.toFixed(0)}%）`;

// 全社の要因内訳バー（中央0起点、左＝マイナス寄与）
function FactorBar({ traf, spend }: { traf: number; spend: number }) {
  const scale = Math.max(1, Math.abs(traf), Math.abs(spend));
  const row = (label: string, v: number, cls: string) => {
    const pct = (Math.abs(v) / scale) * 50; // 片側最大50%
    const neg = v < 0;
    return (
      <div className="sd-fb-row">
        <span className="sd-fb-lab">{label}</span>
        <div className="sd-fb-track" role="img" aria-label={`${label} ${yen(v)}`}>
          <span className="sd-fb-mid" />
          <span className={`sd-fb-fill ${cls} ${neg ? "neg" : "pos"}`} style={neg ? { right: "50%", width: `${pct}%` } : { left: "50%", width: `${pct}%` }} />
        </div>
        <span className={`sd-fb-val ${neg ? "fc-down" : "fc-up"}`}>{yen(v)}</span>
      </div>
    );
  };
  return (
    <div className="sd-fb">
      {row("客数要因", traf, "sd-c-traf")}
      {row("単価要因", spend, "sd-c-spend")}
    </div>
  );
}

export default function SpendDriver() {
  const [iniOnly, setIniOnly] = useState(true);
  const all = useMemo(() => buildSpendDrivers(), []);
  const rows = useMemo(() => (iniOnly ? all.filter((r) => r.ini) : all), [all, iniOnly]);
  const sum = useMemo(() => sdSummary(rows), [rows]);
  const counts = useMemo(() => driverCounts(rows), [rows]);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: SdRow) => {
    const id = sdtid(r.cd);
    if (taskIds.has(id)) return;
    create("tasks", { id, title: taskFor(r), assignee: "本部販促", due: "", status: "未着手", priority: r.grossRecover >= 3_000_000 ? "高" : "中" } as Task);
  };
  const decl = useMemo(() => rows.filter((r) => r.dSales < 0), [rows]);
  const pending = useMemo(() => decl.filter((r) => !taskIds.has(sdtid(r.cd))), [decl, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "分類", "売上前年比%", "客数前年比%", "客単価前年比%", "売上前年差", "客数要因", "単価要因", "粗利回復余地"];
    const body = rows.map((r) => [nm(r.name), DRIVER_INFO[r.driver].label, r.yoyS.toFixed(1), r.yoyK.toFixed(1), r.yoyT.toFixed(1), Math.round(r.dSales), Math.round(r.trafFactor), Math.round(r.spendFactor), Math.round(r.grossRecover)]);
    downloadCsv(`客単価ドライバー分解_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客単価ドライバー分解</h2>
        <span className="sp">FW実測。売上の前年差を<b>客数要因×単価要因</b>に分解し、<b>客数型／単価型</b>を診断。回復余地は粗利換算。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {rows.length}店（前年比が不連続な新店・再開店は除外）／減収 {sum.nDecl}店・増収 {sum.nUp}店</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>

        <div className="sd-sum">
          <div className="sd-sum-head">
            <span className="sd-sum-lab">対象計 売上前年差</span>
            <span className={`sd-sum-big ${sum.dSales < 0 ? "fc-down" : "fc-up"}`}>{yen(sum.dSales)}</span>
            <span className="sd-sum-sub">うち回復余地（粗利）<b>{yenAbs(sum.grossRecover)}</b></span>
          </div>
          <FactorBar traf={sum.traf} spend={sum.spend} />
          <div className="abc-note" style={{ marginTop: 6 }}>※ 売上前年差＝客数要因＋単価要因（過不足なく一致）。マイナス側に伸びている要因が、減収の主因。</div>
        </div>

        <div className="sd-counts">
          {DRIVER_ORDER.map((d) => (
            <div key={d} className={`sd-cnt ${DRIVER_INFO[d].cls}`}>
              <span className="sd-cnt-dot" /><span className="sd-cnt-lab">{DRIVER_INFO[d].label}</span><span className="sd-cnt-n">{counts[d]}<em>店</em></span>
            </div>
          ))}
        </div>
      </div>

      {/* 要対策（減収店）一覧＋一括タスク化 */}
      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>要対策 減収店 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{decl.length}店・悪い順</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />主因に沿って一括タスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>

        <div className="sd-list">
          {rows.map((r) => {
            const d = DRIVER_INFO[r.driver];
            const done = taskIds.has(sdtid(r.cd));
            const declining = r.dSales < 0;
            return (
              <div key={r.cd} className={`sd-item ${d.cls}`}>
                <button className="sd-it-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>
                  <span className="sd-it-badge">{d.label}</span>{nm(r.name)}
                </button>
                <div className="sd-it-yoy">
                  <span>売上<b className={r.yoyS >= 100 ? "fc-up" : "fc-down"}>{r.yoyS.toFixed(0)}%</b></span>
                  <span>客数<b className={r.yoyK >= 100 ? "fc-up" : "fc-down"}>{r.yoyK.toFixed(0)}%</b></span>
                  <span>客単価<b className={r.yoyT >= 100 ? "fc-up" : "fc-down"}>{r.yoyT.toFixed(0)}%</b></span>
                </div>
                <div className="sd-it-fac">
                  <span className="sd-chip sd-c-traf" title="客数要因">客数 {yen(r.trafFactor)}</span>
                  <span className="sd-chip sd-c-spend" title="単価要因">単価 {yen(r.spendFactor)}</span>
                  <span className={`sd-it-d ${r.dSales < 0 ? "fc-down" : "fc-up"}`}>差 {yen(r.dSales)}</span>
                </div>
                <div className="sd-it-act">
                  {declining ? (
                    <>
                      <span className="sd-it-rec" title="前年水準まで戻した場合の粗利増">回復余地 {yenAbs(r.grossRecover)}</span>
                      <button className={`na-btn sd-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : d.cls === "sd-spend" ? "＋単価タスク" : "＋集客タスク"}</button>
                    </>
                  ) : (
                    <span className="sd-it-ok">増収</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="abc-note">※ 粗利回復余地＝前年水準まで売上を戻した時の粗利増（税抜×粗利率、減収店のみ）。主因が客数＝集客タスク／単価＝単価タスクを自動割当。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

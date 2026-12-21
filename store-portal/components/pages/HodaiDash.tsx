"use client";
import { useMemo } from "react";
import { buildHodaiDash, MODEL_LABEL, HODAI_HIGH_CR, crReliable, type HodaiDashRow } from "@/lib/hodaiDash";
import { kindLabel } from "@/lib/hodaiCalc";
import { catsSalesYoy } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { Task } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number | null) => (v == null ? "—" : "¥" + Math.round(v).toLocaleString());
const crCls = (cr: number | null) => (!crReliable(cr) ? "" : (cr as number) >= HODAI_HIGH_CR ? "fc-down" : (cr as number) >= 30 ? "hdo-mid" : "fc-up");
const crText = (cr: number | null) => (crReliable(cr) ? (cr as number).toFixed(1) + "%" : "要確認");
const hdotid = (cd: string) => `hdo-${cd}`;
const MAX_PLANS = 6;

export default function HodaiDash() {
  const { rows, n, avgCr, highN, uncertainN } = useMemo(() => buildHodaiDash(), []);

  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  const makeTask = (r: HodaiDashRow) => {
    const id = hdotid(r.cd);
    if (taskIds.has(id)) return;
    create("tasks", { id, title: `放題採算見直し：${nm(r.name)}（原価率${r.costRatio?.toFixed(1)}%・一人原価${yen(r.perHead)}）`, assignee: "本部販促", due: "", status: "未着手", priority: "中" } as Task);
  };
  const highs = useMemo(() => rows.filter((r) => r.high), [rows]);
  const pending = useMemo(() => highs.filter((r) => !taskIds.has(hdotid(r.cd))), [highs, taskIds]);
  const makeAll = () => pending.forEach(makeTask);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "モデル", "代表原価率%", "一人売価", "一人原価", "料理原価", "ドリンク原価", "放題利用件数", `放題売上前年比%(${ABC_PREV_YEAR})`];
    const body = rows.map((r) => { const hy = catsSalesYoy(r.name, ["tabehodai", "nomihodai"]); return [nm(r.name), MODEL_LABEL[r.model], r.costRatio?.toFixed(1) ?? "", r.price ?? "", r.perHead ?? "", r.food ?? "", r.drink ?? "", r.uses, hy != null ? hy.toFixed(0) : ""]; });
    downloadCsv(`放題採算_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>放題採算ダッシュボード</h2>
        <span className="sp">FW明細から算出。食べ飲み放題の<b>一人原価・原価率</b>と料理/ドリンク内訳を店別に。高原価率は採算見直し候補。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <span className="muted" style={{ fontSize: 12 }}>放題運用 {n}店（FW原価明細の取れるイニシエート店）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">放題運用店</span><span className="hd-t-big">{n}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">食べ/飲み放題あり</span></div>
          <div className="hd-tile"><span className="hd-t-lab">平均 放題原価率</span><span className="hd-t-big">{avgCr != null ? avgCr.toFixed(1) + "%" : "—"}</span><span className="hd-t-sub">利用件数で加重・要確認店を除く</span></div>
          <div className="hd-tile crit"><span className="hd-t-lab">高原価率（{HODAI_HIGH_CR}%以上）</span><span className="hd-t-big">{highN}<em style={{ fontSize: 14, fontWeight: 600 }}>店</em></span><span className="hd-t-sub">採算見直し候補・要確認{uncertainN}店</span></div>
        </div>
      </div>

      <div className="card">
        <div className="sd-row-head">
          <h3 style={{ margin: 0 }}>店別 放題採算 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>放題利用の多い順</span></h3>
          <button className="na-btn fc-al-bulk" disabled={!pending.length} onClick={makeAll}>
            <Icon name="ListChecks" size={13} />高原価率を見直しタスク化{pending.length ? `（${pending.length}）` : ""}
          </button>
        </div>
        <div className="hdo-list">
          {rows.map((r) => {
            const done = taskIds.has(hdotid(r.cd));
            const allPlans = r.plans.filter((p) => p.kind !== "ext").sort((a, b) => b.uses - a.uses);
            const plans = allPlans.slice(0, MAX_PLANS);
            const moreN = allPlans.length - plans.length;
            return (
              <div key={r.cd} className={`hdo-card${r.high ? " hdo-high" : ""}`}>
                <div className="hdo-head">
                  <span className="hdo-model">{MODEL_LABEL[r.model]}</span>
                  <button className="hdo-nm" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°を開く`}>{nm(r.name)}</button>
                  <span className="hdo-uses">放題 {r.uses.toLocaleString()}件</span>
                  <span className="hdo-cr">原価率 <b className={crCls(r.costRatio)}>{crText(r.costRatio)}</b></span>
                  {(() => { const hy = catsSalesYoy(r.name, ["tabehodai", "nomihodai"]); return hy != null
                    ? <span className={`hdo-yoy ${hy >= 103 ? "fc-up" : hy <= 97 ? "fc-down" : ""}`} title={`放題（食べ放題＋飲み放題）売上の前年同期比（${ABC_PREV_YEAR}年1〜11月比・ABC実績）`}>放題売上 前年{hy.toFixed(0)}%</span>
                    : null; })()}
                  {r.high && <span className="hdo-flag">要見直し</span>}
                  {r.high
                    ? <button className={`na-btn hdo-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(r)}>{done ? "✓ 済" : "＋見直し"}</button>
                    : <span className="hdo-sp" />}
                </div>
                <div className="hdo-metrics">
                  <span className="hdo-m"><em>一人売価</em><b>{yen(r.price)}</b></span>
                  <span className="hdo-m"><em>一人原価</em><b>{yen(r.perHead)}</b></span>
                  {r.food != null && <span className="hdo-m"><em>料理原価</em><b>{yen(r.food)}</b>{r.foodQtyPerHead != null && <i>{r.foodQtyPerHead}皿×{yen(r.foodUnitCost)}</i>}</span>}
                  {r.drink != null && <span className="hdo-m"><em>ドリンク原価</em><b>{yen(r.drink)}</b>{r.drinkQtyPerHead != null && <i>{r.drinkQtyPerHead}杯×{yen(r.drinkUnitCost)}</i>}</span>}
                </div>
                {plans.length > 0 && (
                  <div className="hdo-plans">
                    {plans.map((p, i) => (
                      <div key={i} className="hdo-plan">
                        <span className="hdo-pl-nm">{p.nm}<span className="hdo-pl-kind">{kindLabel(p.kind)}</span></span>
                        <span className="hdo-pl-v">{p.uses.toLocaleString()}件</span>
                        <span className="hdo-pl-v">売価{yen(p.priceX)}</span>
                        <span className="hdo-pl-v">原価率<b className={crCls(p.costRatio)}>{crText(p.costRatio)}</b></span>
                        <span className="hdo-basis">{p.basis}</span>
                      </div>
                    ))}
                    {moreN > 0 && <div className="hdo-more">他 {moreN}件のプラン</div>}
                  </div>
                )}
                {r.note && <div className="hdo-note">{r.note}</div>}
              </div>
            );
          })}
        </div>
        <div className="abc-note">※ 一人原価・原価率はFWの放題プラン計上方式（原価内包／放)飲)タグ／推計）に応じて算出。basis＝算出根拠（内包/プール/推計/店別）。<b>放題売上 前年○%</b>＝食べ放題＋飲み放題カテゴリ売上の前年同期比（{ABC_PREV_YEAR}年1〜11月比・ABC実績）。推計はFWで放題ドリンクの部門・タグ整備により精緻化可能。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

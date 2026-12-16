"use client";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import { Icon } from "../Icon";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { computeRoi, DEFAULT_ROI, latestPromoMonth, type RoiState } from "@/lib/roi";
import { discountActualOrNull } from "@/lib/discount";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import type { CouponPromo as CP, Task } from "@/lib/types";

const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const PROMO_MONTH = latestPromoMonth();
const PROMO_MLABEL = parseInt(PROMO_MONTH.slice(5), 10) + "月";
const todayPlus = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

type Th = { cost: number; yoyS: number; yoyK: number; roi: boolean };
const DEFAULT_TH: Th = { cost: 33, yoyS: 85, yoyK: 85, roi: true };

type Flag = { cd: string; store: string; ruleKey: string; ruleLabel: string; valText: string; tier: "crit" | "warn"; sev: number; taskTitle: string; priority: "高" | "中" };

export default function StoreAlerts() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CP[];
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const create = useCreate();
  const [th, setTh] = useState<Th>(DEFAULT_TH);
  const [critOnly, setCritOnly] = useState(false);
  const [local, setLocal] = useState<Set<string>>(new Set()); // 直近に起票したID

  useEffect(() => { try { const r = JSON.parse(localStorage.getItem("store-alert-th") || "null"); if (r) setTh({ ...DEFAULT_TH, ...r }); } catch {} }, []);
  const upd = (patch: Partial<Th>) => setTh((p) => { const n = { ...p, ...patch }; try { localStorage.setItem("store-alert-th", JSON.stringify(n)); } catch {} return n; });

  const roiByCd = useMemo(() => {
    const m: Record<string, RoiState> = {};
    for (const r of coupons) {
      const uses = FW_PROMO[r.cd]?.months?.[PROMO_MONTH]?.cq ?? r.counts?.[PROMO_MONTH] ?? 0;
      const discS = FW_PROMO_RCPT[r.cd]?.months?.[PROMO_MONTH]?.discS ?? 0;
      const res = computeRoi(uses * (r.kyakutanka || 0), discS, FW_SNAPSHOTS[r.cd]?.costRate, r.mediaFees, DEFAULT_ROI, discountActualOrNull(r.cd, PROMO_MONTH));
      if (res) m[r.cd] = res.state;
    }
    return m;
  }, [coupons]);

  const flags = useMemo(() => {
    const out: Flag[] = [];
    for (const s of FW_STORES) {
      const sn = FW_SNAPSHOTS[s.cd];
      if (!sn || sn.salesTaxIncl < 3e7) continue;
      if (sn.costRate >= th.cost) out.push({ cd: s.cd, store: s.name, ruleKey: "cost", ruleLabel: "原価率が高い", valText: `${sn.costRate.toFixed(1)}%（≥${th.cost}%）`, tier: sn.costRate >= th.cost + 2 ? "crit" : "warn", sev: sn.costRate - th.cost, taskTitle: `${s.name} 原価率 ${sn.costRate.toFixed(1)}%（基準${th.cost}%超）要改善`, priority: sn.costRate >= th.cost + 2 ? "高" : "中" });
      if (sn.yoySales != null && sn.yoySales >= 50 && sn.yoySales < th.yoyS) out.push({ cd: s.cd, store: s.name, ruleKey: "yoyS", ruleLabel: "売上 前年割れ", valText: `${sn.yoySales.toFixed(1)}%（<${th.yoyS}%）`, tier: sn.yoySales < th.yoyS - 8 ? "crit" : "warn", sev: th.yoyS - sn.yoySales, taskTitle: `${s.name} 売上 前年比${sn.yoySales.toFixed(0)}%（基準${th.yoyS}%割れ）対応`, priority: sn.yoySales < th.yoyS - 8 ? "高" : "中" });
      if (sn.yoyKyaku != null && sn.yoyKyaku >= 50 && sn.yoyKyaku < th.yoyK) out.push({ cd: s.cd, store: s.name, ruleKey: "yoyK", ruleLabel: "客数 前年割れ", valText: `${sn.yoyKyaku.toFixed(1)}%（<${th.yoyK}%）`, tier: sn.yoyKyaku < th.yoyK - 8 ? "crit" : "warn", sev: th.yoyK - sn.yoyKyaku, taskTitle: `${s.name} 客数 前年比${sn.yoyKyaku.toFixed(0)}%（基準${th.yoyK}%割れ）対応`, priority: sn.yoyKyaku < th.yoyK - 8 ? "高" : "中" });
      if (th.roi) { const rs = roiByCd[s.cd]; if (rs && rs !== "good") out.push({ cd: s.cd, store: s.name, ruleKey: "roi", ruleLabel: rs === "stop" ? "販促ROI 止めるべき" : "販促ROI 赤字", valText: `${PROMO_MLABEL}時点`, tier: rs === "stop" ? "crit" : "warn", sev: rs === "stop" ? 20 : 8, taskTitle: `${s.name} 販促ROI ${rs === "stop" ? "止めるべき" : "赤字"}（${PROMO_MLABEL}）見直し`, priority: rs === "stop" ? "高" : "中" });
      }
    }
    return out.sort((a, b) => (b.tier === a.tier ? b.sev - a.sev : a.tier === "crit" ? -1 : 1));
  }, [th, roiByCd]);

  const taskId = (f: Flag) => `task-alert-${f.cd}-${f.ruleKey}`;
  const existingIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const isDone = (f: Flag) => existingIds.has(taskId(f)) || local.has(taskId(f));

  const makeTask = async (f: Flag) => {
    const id = taskId(f);
    setLocal((p) => new Set(p).add(id));
    await create("tasks", { id, title: f.taskTitle, assignee: "本部販促", due: todayPlus(7), status: "未着手", priority: f.priority });
  };
  const nCrit = flags.filter((f) => f.tier === "crit").length;
  const shown = critOnly ? flags.filter((f) => f.tier === "crit") : flags;
  const pending = shown.filter((f) => !isDone(f)).length;

  const makeAll = async () => {
    for (const f of shown) if (!isDone(f)) await makeTask(f);
  };
  const exportCsv = () => {
    const head = ["店舗", "cd", "アラート", "値", "重大度", "優先度", "起票状態"];
    const body = shown.map((f) => [f.store, f.cd, f.ruleLabel, f.valText, f.tier === "crit" ? "重大" : "注意", f.priority, isDone(f) ? "起票済み" : "未起票"]);
    downloadCsv(`店舗アラート_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗アラート</h2>
        <span className="sp">しきい値を超えた店を自動フラグ。気づいたらその場でタスク起票（「気づく→やる」を1画面で）</span>
      </div>

      <div className="card al-th">
        <div className="al-th-h">しきい値（この基準を超えるとアラート）</div>
        <div className="al-th-grid">
          <label className="al-field"><span>原価率 <b>{th.cost}%</b> 以上</span><input type="range" min={28} max={40} step={1} value={th.cost} onChange={(e) => upd({ cost: +e.target.value })} /></label>
          <label className="al-field"><span>売上 前年比 <b>{th.yoyS}%</b> 未満</span><input type="range" min={80} max={100} step={1} value={th.yoyS} onChange={(e) => upd({ yoyS: +e.target.value })} /></label>
          <label className="al-field"><span>客数 前年比 <b>{th.yoyK}%</b> 未満</span><input type="range" min={80} max={100} step={1} value={th.yoyK} onChange={(e) => upd({ yoyK: +e.target.value })} /></label>
          <label className="al-check"><input type="checkbox" checked={th.roi} onChange={(e) => upd({ roi: e.target.checked })} /><span>販促ROIが赤字・止めるべきも対象</span></label>
        </div>
      </div>

      <div className="al-summary">
        <button type="button" className={`al-sum-c al-sum-btn${!critOnly ? " on" : ""}`} onClick={() => setCritOnly(false)}><div className="al-sum-v" style={{ color: "var(--crit)" }}>{flags.length}</div><div className="al-sum-k">アラート該当{!critOnly ? "（表示中）" : ""}</div></button>
        <button type="button" className={`al-sum-c al-sum-btn${critOnly ? " on" : ""}`} onClick={() => setCritOnly(true)}><div className="al-sum-v" style={{ color: "var(--crit)" }}>{nCrit}</div><div className="al-sum-k">重大のみ{critOnly ? "（表示中）" : ""}</div></button>
        <div className="al-sum-c"><div className="al-sum-v">{pending}</div><div className="al-sum-k">未起票{critOnly ? "(重大)" : ""}</div></div>
        <div className="al-sum-act">
          <span className="exp-bar" style={{ marginRight: 8 }}><button className="exp-btn" onClick={exportCsv} disabled={shown.length === 0}><Icon name="Download" size={12} />CSV</button></span>
          <button className="btn al-allbtn" disabled={pending === 0} onClick={makeAll}><Icon name="ListChecks" size={13} />未起票をまとめてタスク化（{pending}）</button>
        </div>
      </div>

      <div className="card al-list-card">
        {shown.length === 0 ? (
          <div className="muted" style={{ fontSize: 12, padding: 8 }}>{critOnly ? "重大に該当する店はありません。「アラート該当」をタップで全件表示。" : "現在のしきい値に該当する店はありません。基準を厳しくすると検出されます。"}</div>
        ) : shown.map((f) => {
          const done = isDone(f);
          return (
            <div key={f.cd + f.ruleKey} className={`al-row al-${f.tier}`}>
              <span className="al-dot" />
              <button className="al-store" onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: f.cd }))} title="店舗360°を開く">{f.store}</button>
              <span className="al-rule">{f.ruleLabel}</span>
              <span className="al-val">{f.valText}</span>
              <span className="al-pri" data-p={f.priority}>優先{f.priority}</span>
              <button className={`al-task${done ? " done" : ""}`} disabled={done} onClick={() => makeTask(f)}>
                <Icon name={done ? "ClipboardCheck" : "Plus"} size={12} />{done ? "起票済み" : "タスク化"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="al-note">※ 起票したタスクは「タスク」ページに追加されます（担当：本部販促／期限：7日後／状態：未着手）。同じ店・同じ指標のタスクは重複起票されません。稼働店・前年比50%以上の実データが対象。</div>
    </div>
  );
}

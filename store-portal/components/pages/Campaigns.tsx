"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useMutate, useCreate } from "@/lib/useMutate";
import { Icon } from "../Icon";
import { COUPON_MONTHS } from "@/lib/couponData";
import { ABC_REAL } from "@/lib/abcReal";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import type { Campaign, CouponPromo } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const mLabel = (m: string) => parseInt(m.slice(5), 10) + "月";

// 当月の宴会関与売上(税抜)＝ABCの「宴会・コース」＋「飲み放題」
function enkaiSales(store: string, monthIdx: number): number {
  const y = ABC_REAL[store];
  if (!y) return 0;
  return (y.enkai?.[monthIdx]?.uriage ?? 0) + (y.nomihodai?.[monthIdx]?.uriage ?? 0);
}

// 施策カレンダー：2026/1〜2027/1 の13ヶ月を列にする
const TL: string[] = [];
for (let i = 0; i < 13; i++) { const y = 2026 + Math.floor(i / 12); const m = (i % 12) + 1; TL.push(`${y}-${String(m).padStart(2, "0")}`); }
const tlIndex = (ym: string) => { const [y, m] = ym.slice(0, 7).split("-").map(Number); return (y - 2026) * 12 + (m - 1); };

const STATUS: Campaign["status"][] = ["計画", "実施中", "終了"];
const statusColor = (s: string) => s === "実施中" ? "var(--ok)" : s === "計画" ? "var(--blue)" : "var(--muted)";

export default function Campaigns() {
  const camps = (useStore((s) => s.collections.campaigns) ?? []) as Campaign[];
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CouponPromo[];
  const mutate = useMutate();
  const create = useCreate();
  const [editId, setEditId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [fStatus, setFStatus] = useState<"all" | Campaign["status"]>("all");

  const month = COUPON_MONTHS[COUPON_MONTHS.length - 1];
  const monthIdx = COUPON_MONTHS.indexOf(month);

  // 販促サマリー（C）
  const summary = useMemo(() => {
    let coupon = 0, enkai = 0, filled = 0;
    for (const r of coupons) {
      coupon += (r.counts?.[month] ?? 0) * (r.kyakutanka || 0);
      enkai += enkaiSales(r.store, monthIdx);
      if (r.tabelog || r.gnavi || r.hotpepper || r.google || r.enkaiPlan) filled++;
    }
    const active = camps.filter((c) => c.status === "実施中").length;
    const budget = camps.reduce((s, c) => s + (c.budget || 0), 0);
    const actual = camps.reduce((s, c) => s + (c.actualSales || 0), 0);
    return { coupon, enkai, filled, active, budget, actual, roi: budget > 0 ? actual / budget : 0 };
  }, [coupons, camps, month, monthIdx]);

  const shown = fStatus === "all" ? camps : camps.filter((c) => c.status === fStatus);

  const save = (id: string, patch: Partial<Campaign>) => { mutate("campaigns", id, patch); setEditId(null); };
  const addNew = async (c: Campaign) => { const ok = await create("campaigns", c); if (ok) setAdding(false); };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>販促ハブ</h2>
        <span className="sp">施策（キャンペーン）台帳・効果測定・販促カレンダー。{mLabel(month)}時点のサマリー</span>
      </div>

      {/* C. 販促サマリー */}
      <div className="cp-kpis">
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Target" size={14} />実施中の施策</div>
          <div className="cp-kpi-v">{summary.active}<span style={{ fontSize: 15, color: "var(--muted)" }}> / 全{camps.length}件</span></div>
          <div className="cp-kpi-s">計画・実施中・終了の台帳</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Ticket" size={14} />クーポン関与売上（{mLabel(month)}）</div>
          <div className="cp-kpi-v">{man(summary.coupon)}</div>
          <div className="cp-kpi-s">媒体クーポン・全店合計</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Presentation" size={14} />宴会関与売上（{mLabel(month)}・税抜）</div>
          <div className="cp-kpi-v">{man(summary.enkai)}</div>
          <div className="cp-kpi-s">FW宴会・コース＋飲み放題</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="ClipboardCheck" size={14} />施策ROI（実績÷予算）</div>
          <div className="cp-kpi-v">{summary.budget > 0 ? "×" + summary.roi.toFixed(1) : "—"}</div>
          <div className="cp-kpi-s">予算{summary.budget > 0 ? man(summary.budget) : "未入力"}・実績{summary.actual > 0 ? man(summary.actual) : "未入力"}</div>
        </div>
      </div>

      {/* F. 販促カレンダー */}
      <div className="card abc-detail">
        <h3><span className="emoji">🗓️</span>販促カレンダー（2026年〜2027年1月）</h3>
        <div className="tbl-wrap">
          <div className="cmp-cal" style={{ gridTemplateColumns: `180px repeat(${TL.length}, 1fr)` }}>
            <div className="cmp-cal-h cmp-cal-name">施策</div>
            {TL.map((m) => <div key={m} className="cmp-cal-h">{mLabel(m)}</div>)}
            {camps.map((c) => {
              const a = Math.max(0, tlIndex(c.start)), b = Math.min(TL.length - 1, tlIndex(c.end));
              return (
                <div key={c.id} className="cmp-cal-row" style={{ display: "contents" }}>
                  <div className="cmp-cal-name" title={c.stores}>{c.name}</div>
                  {TL.map((m, i) => (
                    <div key={m} className="cmp-cal-cell">
                      {i >= a && i <= b && (
                        <span className="cmp-bar" style={{ background: statusColor(c.status), opacity: c.status === "終了" ? 0.4 : 1 }} />
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <div className="abc-note">※ バーは施策の実施期間。<span style={{ color: "var(--ok)" }}>緑＝実施中</span>／<span style={{ color: "var(--blue)" }}>青＝計画</span>／灰＝終了。</div>
      </div>

      {/* A+B. 施策台帳＋ROI */}
      <div className="card abc-detail">
        <h3 style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span><span className="emoji">📋</span>施策台帳・効果測定</span>
          <label className="abc-field" style={{ fontWeight: 400 }}>
            <span>状態</span>
            <select value={fStatus} onChange={(e) => setFStatus(e.target.value as typeof fStatus)}>
              <option value="all">すべて</option>
              {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <span className="exp-bar">
            <button className="exp-btn" onClick={() => {
              const head = ["施策", "対象店", "開始", "終了", "媒体", "状態", "予算", "実績関与売上", "ROI", "粗利貢献", "目標KPI", "メモ"];
              const body = camps.map((c) => { const roi = c.budget > 0 ? (c.actualSales / c.budget).toFixed(2) : ""; const gp = Math.round(c.actualSales * (1 - (c.costRate || 30) / 100)); return [c.name, c.stores, c.start, c.end, c.media, c.status, c.budget, c.actualSales, roi, gp || "", c.kpiTarget, c.memo]; });
              downloadCsv(`施策台帳_${todayTag()}`, [head, ...body]);
            }}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
          <button className="cp-save" onClick={() => setAdding((v) => !v)}>
            <Icon name={adding ? "ClipboardCheck" : "FilePenLine"} size={13} />{adding ? "閉じる" : "＋新規施策"}
          </button>
        </h3>

        {adding && <CampForm onSave={addNew} onCancel={() => setAdding(false)} isNew />}

        <div className="tbl-wrap">
          <table className="abc-table cmp-table">
            <thead>
              <tr>
                <th className="rowh">施策／対象</th><th>期間</th><th>媒体</th><th>状態</th>
                <th>予算</th><th>実績関与売上</th><th>ROI</th><th>粗利貢献</th><th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const roi = c.budget > 0 ? c.actualSales / c.budget : null;
                const gp = c.actualSales * (1 - (c.costRate || 30) / 100);
                return (
                  <tr key={c.id}>
                    <td className="rowh"><b>{c.name}</b><span className="unit"> {c.stores}</span></td>
                    <td>{c.start.slice(5)}〜{c.end.slice(5)}</td>
                    <td>{c.media}</td>
                    <td style={{ color: statusColor(c.status), fontWeight: 700 }}>{c.status}</td>
                    <td>{c.budget > 0 ? yen(c.budget) : "—"}</td>
                    <td>{c.actualSales > 0 ? yen(c.actualSales) : "—"}</td>
                    <td style={{ fontWeight: 800, color: roi == null ? "var(--muted)" : roi >= 1 ? "var(--ok)" : "var(--crit)" }}>{roi == null ? "—" : "×" + roi.toFixed(1)}</td>
                    <td style={{ color: "var(--purple)" }}>{gp > 0 ? yen(gp) : "—"}</td>
                    <td><button className="cp-edit" onClick={() => setEditId(editId === c.id ? null : c.id)}><Icon name="FilePenLine" size={12} />{editId === c.id ? "閉" : "編集"}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {editId && (() => { const c = camps.find((x) => x.id === editId); return c ? <CampForm row={c} onSave={(p) => save(c.id, p)} onCancel={() => setEditId(null)} /> : null; })()}
        <div className="abc-note">
          ※ <b>ROI＝実績関与売上÷予算</b>（×1.0以上で黒字）、<b>粗利貢献＝実績関与売上×(1−原価率)</b>。
          実績はクーポン関与売上（媒体クーポン）や管理画面の数値を入力してください。予算・実績が0の施策は「—」表示です。
        </div>
      </div>
    </div>
  );
}

function CampForm({ row, onSave, onCancel, isNew }: { row?: Campaign; onSave: (c: Campaign) => void; onCancel: () => void; isNew?: boolean }) {
  const [f, setF] = useState<Campaign>(row ?? {
    id: "cmp" + Date.now().toString(36), name: "", start: "2026-12-01", end: "2026-12-31",
    stores: "全店", media: "ホットペッパー／ぐるなび", budget: 0, kpiTarget: "", actualSales: 0, costRate: 30, status: "実施中", memo: "",
  });
  const up = (k: keyof Campaign, v: string | number) => setF((s) => ({ ...s, [k]: v }));
  const num = (v: string) => Math.max(0, parseInt(v.replace(/[^\d-]/g, "") || "0", 10) || 0);
  return (
    <div className="cmp-form">
      <div className="cmp-form-grid">
        <label className="cp-fld" style={{ gridColumn: "1 / -1" }}><span>施策名</span><input value={f.name} onChange={(e) => up("name", e.target.value)} placeholder="例：忘新年会キャンペーン2026" /></label>
        <label className="cp-fld"><span>対象店</span><input value={f.stores} onChange={(e) => up("stores", e.target.value)} placeholder="全店 または 店名,店名" /></label>
        <label className="cp-fld"><span>媒体</span><input value={f.media} onChange={(e) => up("media", e.target.value)} placeholder="ホットペッパー／ぐるなび／SNS 等" /></label>
        <label className="cp-fld"><span>開始</span><input type="date" value={f.start} onChange={(e) => up("start", e.target.value)} /></label>
        <label className="cp-fld"><span>終了</span><input type="date" value={f.end} onChange={(e) => up("end", e.target.value)} /></label>
        <label className="cp-fld"><span>状態</span><select value={f.status} onChange={(e) => up("status", e.target.value as Campaign["status"])}>{STATUS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
        <label className="cp-fld"><span>予算（円）</span><input value={f.budget || ""} onChange={(e) => up("budget", num(e.target.value))} placeholder="例：300000" /></label>
        <label className="cp-fld"><span>実績 関与売上（円）</span><input value={f.actualSales || ""} onChange={(e) => up("actualSales", num(e.target.value))} placeholder="例：1200000" /></label>
        <label className="cp-fld"><span>原価率（%）</span><input value={f.costRate || ""} onChange={(e) => up("costRate", num(e.target.value))} placeholder="30" /></label>
        <label className="cp-fld"><span>目標KPI</span><input value={f.kpiTarget} onChange={(e) => up("kpiTarget", e.target.value)} placeholder="例：来店+300組" /></label>
        <label className="cp-fld" style={{ gridColumn: "1 / -1" }}><span>メモ</span><textarea rows={2} value={f.memo} onChange={(e) => up("memo", e.target.value)} /></label>
      </div>
      <div className="cp-form-foot" style={{ gap: 8 }}>
        <button className="cp-edit" onClick={onCancel}>キャンセル</button>
        <button className="cp-save" onClick={() => f.name.trim() && onSave(f)}><Icon name="ClipboardCheck" size={13} />{isNew ? "追加" : "保存"}</button>
      </div>
    </div>
  );
}

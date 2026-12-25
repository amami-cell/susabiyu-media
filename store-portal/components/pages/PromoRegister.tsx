"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useCreate, useMutate } from "@/lib/useMutate";
import { measureEffect, resolveStores, PE_MONTHS, VERDICT_LABEL, type Effect } from "@/lib/promoEffect";
import { Icon } from "../Icon";
import type { Campaign } from "@/lib/types";

const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const STATUS: Campaign["status"][] = ["計画", "実施中", "終了"];
const VCLS: Record<Effect["verdict"], string> = { positive: "pe-v-pos", flat: "pe-v-flat", negative: "pe-v-neg", insufficient: "pe-v-ins" };

// 施策の期間（YYYY-MM）→ABC測定月（2026年・1〜11月）。PromoEffectと同じ扱い。
function campaignMonths(start?: string, end?: string): { during: number[]; before: number[] } {
  const parse = (s?: string) => { if (!s) return null; const m = /^(\d{4})-(\d{2})/.exec(s); return m ? { y: +m[1], mo: +m[2] } : null; };
  const a = parse(start), b = parse(end);
  if (!a) return { during: [], before: [] };
  const sM = a.y < 2026 ? 1 : a.y > 2026 ? 99 : a.mo;
  const eM = !b ? sM : b.y < 2026 ? 0 : b.y > 2026 ? PE_MONTHS : b.mo;
  const during: number[] = [];
  for (let m = Math.max(1, sM); m <= Math.min(PE_MONTHS, eM); m++) during.push(m);
  const before: number[] = [];
  if (during[0]) for (let m = during[0] - 3; m < during[0]; m++) if (m >= 1) before.push(m);
  return { during, before };
}

const emptyForm = (): Omit<Campaign, "id"> => ({ name: "", start: "", end: "", stores: "全店", media: "", status: "計画", memo: "", budget: undefined, goal: "" });

export default function PromoRegister() {
  const campaigns = (useStore((s) => s.collections.campaigns) ?? []) as Campaign[];
  const create = useCreate();
  const mutate = useMutate();
  const [f, setF] = useState<Omit<Campaign, "id">>(emptyForm());

  const canAdd = f.name.trim() && f.start;
  const add = async () => {
    if (!canAdd) return;
    const item: Campaign = {
      ...f,
      id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: f.name.trim(),
      start: f.start ? `${f.start}-01` : "",
      end: f.end ? `${f.end}-01` : "",
      stores: f.stores.trim() || "全店",
      media: f.media.trim(),
      budget: f.budget ? Number(f.budget) : undefined,
    };
    const ok = await create("campaigns", item);
    if (ok) setF(emptyForm());
  };

  const rows = useMemo(() => campaigns.map((c) => {
    const { during, before } = campaignMonths(c.start, c.end);
    const tgt = c.stores && /全店|全社/.test(c.stores) ? resolveStores("全店") : resolveStores(c.stores ?? "");
    const e = measureEffect(tgt, during, before);
    const sales = e.ok ? e.metrics.find((m) => m.key === "sales") : undefined;
    const effPct = sales ? (sales.didPct ?? sales.liftPct) : null;
    return { c, e, effPct, isDid: sales?.didPct != null };
  }), [campaigns]);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>販促施策 登録・効果トラッキング</h2>
        <span className="sp">販促施策を登録すると<b>施策台帳</b>に入り、期間×対象店をABC月次に突合して<b>効果（実質増分＝DiD）</b>を自動追跡します。詳細は<b>施策効果測定</b>へ。</span>
      </div>

      <div className="card">
        <div className="cm-sum-h" style={{ marginBottom: 10 }}>＋ 施策を登録</div>
        <div className="pr-form">
          <label className="pr-field pr-wide"><span>施策名 *</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="例：忘年会コース 一斉訴求" /></label>
          <label className="pr-field"><span>対象店</span><input value={f.stores} onChange={(e) => setF({ ...f, stores: e.target.value })} placeholder="全店 または 店名カンマ区切り" /></label>
          <label className="pr-field"><span>媒体</span><input value={f.media} onChange={(e) => setF({ ...f, media: e.target.value })} placeholder="ホットペッパー／ぐるなび 等" /></label>
          <label className="pr-field"><span>開始月 *</span><input type="month" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
          <label className="pr-field"><span>終了月</span><input type="month" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label>
          <label className="pr-field"><span>状態</span><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Campaign["status"] })}>{STATUS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
          <label className="pr-field"><span>販促予算（円）</span><input type="number" value={f.budget ?? ""} onChange={(e) => setF({ ...f, budget: e.target.value ? Number(e.target.value) : undefined })} placeholder="任意" /></label>
          <label className="pr-field pr-wide"><span>ねらい・想定効果</span><input value={f.goal ?? ""} onChange={(e) => setF({ ...f, goal: e.target.value })} placeholder="任意：客数+5%／宴会単価UP 等" /></label>
          <label className="pr-field pr-wide"><span>メモ</span><input value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} placeholder="任意：コース内容・条件など" /></label>
          <div className="pr-actions"><button className="exp-btn" onClick={add} disabled={!canAdd}><Icon name="Plus" size={12} />施策台帳に登録</button></div>
        </div>
        <div className="tr-note" style={{ marginTop: 8 }}>※ 効果測定はABC実データ（2026年1〜11月）の範囲で自動計算。12月以降・年初継続の施策は範囲外で測定不可です。</div>
      </div>

      <div className="card">
        <div className="cm-sum-h" style={{ marginBottom: 10 }}>📋 施策台帳（{campaigns.length}件）</div>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="施策台帳（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>施策</th><th>対象店</th><th>媒体</th><th>期間</th><th>予算</th><th>状態</th><th>効果(売上)</th><th className="no-print">詳細</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, e, effPct, isDid }) => (
                <tr key={c.id}>
                  <td className="rowh" style={{ textAlign: "left" }}><b>{c.name}</b>{c.goal ? <small style={{ display: "block", color: "var(--muted)" }}>{c.goal}</small> : null}</td>
                  <td className="num muted" style={{ maxWidth: 160, whiteSpace: "normal" }}>{c.stores || "—"}</td>
                  <td className="num muted">{c.media || "—"}</td>
                  <td className="num muted">{c.start?.slice(0, 7) || "?"}〜{c.end?.slice(0, 7) || "?"}</td>
                  <td className="num muted">{c.budget ? man(c.budget) : "—"}</td>
                  <td className="num">
                    <select className="pr-status" value={c.status} onChange={(ev) => mutate("campaigns", c.id, { status: ev.target.value as Campaign["status"] })} aria-label="状態変更">
                      {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="num">
                    {e.ok && effPct != null
                      ? <span className={`pe-badge ${VCLS[e.verdict]}`}>{VERDICT_LABEL[e.verdict]} {isDid ? "実質" : ""}{effPct >= 0 ? "+" : "−"}{Math.abs(effPct).toFixed(1)}%</span>
                      : <span className="muted" style={{ fontSize: 11 }}>{e.ok ? "—" : "測定不可"}</span>}
                  </td>
                  <td className="no-print"><button className="exp-btn" onClick={() => { location.hash = "promoeffect"; }}><Icon name="ChevronsRight" size={11} />効果測定</button></td>
                </tr>
              ))}
              {!campaigns.length && <tr><td colSpan={8} className="muted" style={{ padding: 16, textAlign: "center" }}>登録された施策はありません。上のフォームから登録してください。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="tr-note">※ 効果(売上)＝対象店の「実施前→実施中」売上変化から全店の同期間変化を差し引いた<b>実質増分（DiD）</b>。対照群が取れない全店施策は生の変化率。状態はこの表から直接変更できます。</div>
      </div>
    </div>
  );
}

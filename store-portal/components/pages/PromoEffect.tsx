"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  measureEffect, resolveStores, PE_ABC_STORES, PE_MLABELS, PE_MONTHS, VERDICT_LABEL, type Effect,
} from "@/lib/promoEffect";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const signPt = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "pt";
const signPct = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%";
const MONTH_OPTS = Array.from({ length: PE_MONTHS }, (_, i) => i + 1);

const VERDICT_CLS: Record<Effect["verdict"], string> = { positive: "pe-v-pos", flat: "pe-v-flat", negative: "pe-v-neg", insufficient: "pe-v-ins" };
const fmtMetric = (key: string, v: number | null) => v == null ? "—" : key === "tanka" ? yen(v) : key === "sales" ? man(v) : Math.round(v).toLocaleString() + "人";

// 施策台帳の期間→月配列（2026年・1〜11月に限定）
function campaignMonths(start?: string, end?: string): { during: number[]; before: number[] } {
  const parse = (s?: string) => { if (!s) return null; const m = /^(\d{4})-(\d{2})/.exec(s); return m ? { y: +m[1], mo: +m[2] } : null; };
  const a = parse(start), b = parse(end);
  if (!a) return { during: [], before: [] };
  const sM = a.y < 2026 ? 1 : a.y > 2026 ? 99 : a.mo;
  const eM = !b ? sM : b.y < 2026 ? 0 : b.y > 2026 ? PE_MONTHS : b.mo;
  const during: number[] = [];
  for (let m = Math.max(1, sM); m <= Math.min(PE_MONTHS, eM); m++) during.push(m);
  const firstDuring = during[0];
  const before: number[] = [];
  if (firstDuring) for (let m = firstDuring - 3; m < firstDuring; m++) if (m >= 1) before.push(m);
  return { during, before };
}

export default function PromoEffect() {
  const campaigns = (useStore((s) => s.collections.campaigns) ?? []) as { id: string; name: string; start?: string; end?: string; stores?: string; status?: string }[];

  const [allStores, setAllStores] = useState(false);
  const [stores, setStores] = useState<string[]>([PE_ABC_STORES.find((s) => s.includes("京都烏丸")) ?? PE_ABC_STORES[0]]);
  const [startM, setStartM] = useState(10);
  const [endM, setEndM] = useState(11);
  const [beforeN, setBeforeN] = useState(3);

  const during = useMemo(() => MONTH_OPTS.filter((m) => m >= Math.min(startM, endM) && m <= Math.max(startM, endM)), [startM, endM]);
  const before = useMemo(() => { const f = Math.min(startM, endM); const o: number[] = []; for (let m = f - beforeN; m < f; m++) if (m >= 1) o.push(m); return o; }, [startM, endM, beforeN]);
  const target = allStores ? resolveStores("全店") : stores;
  const eff = useMemo(() => measureEffect(target, during, before), [target, during, before]);

  const addStore = (s: string) => setStores((p) => (p.includes(s) || p.length >= 6 ? p : [...p, s]));
  const removeStore = (s: string) => setStores((p) => (p.length <= 1 ? p : p.filter((x) => x !== s)));

  const loadCampaign = (c: { stores?: string; start?: string; end?: string }) => {
    const { during: d } = campaignMonths(c.start, c.end);
    if (d.length) { setStartM(d[0]); setEndM(d[d.length - 1]); }
    setBeforeN(3);
    if (c.stores && /全店|全社/.test(c.stores)) setAllStores(true);
    else { const r = resolveStores(c.stores ?? ""); if (r.length) { setAllStores(false); setStores(r.slice(0, 6)); } }
  };

  const exportCsv = () => {
    if (!eff.ok) return;
    const head = ["指標", "実施前", "実施中", "lift%", "対照(全店)%", "実質増分(pt)"];
    const body = eff.metrics.map((m) => [m.label, m.before == null ? "" : Math.round(m.before), m.during == null ? "" : Math.round(m.during), m.liftPct?.toFixed(1) ?? "", m.ctrlPct?.toFixed(1) ?? "", m.didPct?.toFixed(1) ?? ""]);
    downloadCsv(`施策効果_${todayTag()}`, [head, ...body]);
  };

  const lab = (m: number) => PE_MLABELS[m - 1] ?? m + "月";

  return (
    <div className="pg">
      <div className="page-head">
        <h2>施策効果測定</h2>
        <span className="sp">ABC実データ（2026年1〜11月）で「実施前→実施中」の変化を測定。全店の同期間変化を差し引いた<b>実質増分（DiD）</b>で季節性・市況を補正。</span>
      </div>

      {/* 効果チェッカー */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
          <label className="yb-toggle"><input type="checkbox" checked={allStores} onChange={(e) => setAllStores(e.target.checked)} />全店（対照群なし）</label>
          <label className="abc-field"><span>実施（開始〜終了月）</span>
            <span style={{ display: "flex", gap: 4 }}>
              <select value={startM} onChange={(e) => setStartM(+e.target.value)}>{MONTH_OPTS.map((m) => <option key={m} value={m}>{lab(m)}</option>)}</select>
              <span style={{ alignSelf: "center" }}>〜</span>
              <select value={endM} onChange={(e) => setEndM(+e.target.value)}>{MONTH_OPTS.map((m) => <option key={m} value={m}>{lab(m)}</option>)}</select>
            </span>
          </label>
          <label className="abc-field"><span>比較前</span>
            <select value={beforeN} onChange={(e) => setBeforeN(+e.target.value)}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>直前{n}ヶ月</option>)}</select>
          </label>
          {eff.ok && <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>}
        </div>

        {!allStores && (
          <div className="abc-field" style={{ marginBottom: 12 }}><span>対象店（最大6店）</span>
            <div className="tr-pick">
              {stores.map((s) => <span key={s} className="tr-chip"><i className="tr-chip-dot" style={{ background: "var(--trs0)" }} />{nm(s)}{stores.length > 1 && <button onClick={() => removeStore(s)} aria-label="外す">×</button>}</span>)}
              {stores.length < 6 && <select className="tr-add" aria-label="対象店を追加" value="" onChange={(e) => { if (e.target.value) addStore(e.target.value); }}>
                <option value="">＋店舗を追加</option>
                {PE_ABC_STORES.filter((s) => !stores.includes(s)).map((s) => <option key={s} value={s}>{nm(s)}</option>)}
              </select>}
            </div>
          </div>
        )}

        {eff.ok ? (
          <>
            <div className="pe-head">
              <span className={`pe-verdict ${VERDICT_CLS[eff.verdict]}`}>{VERDICT_LABEL[eff.verdict]}</span>
              <span className="pe-sub">{allStores ? "全店" : eff.resolvedStores.length + "店"}・実施 {during.map(lab).join("・")} vs 前 {before.map(lab).join("・")}</span>
              {eff.incrementalSales != null && <span className="pe-inc">実質増分売上 <b className={eff.incrementalSales >= 0 ? "up" : "down"}>{eff.incrementalSales >= 0 ? "+" : "−"}{man(Math.abs(eff.incrementalSales))}/月</b></span>}
            </div>
            <div className="pe-grid">
              <div className="pe-h"><span /><span>実施前</span><span>実施中</span><span>変化</span><span>対照（全店）</span><span>実質増分</span></div>
              {eff.metrics.map((m) => (
                <div key={m.key} className="pe-row">
                  <span className="pe-k">{m.label}</span>
                  <span className="pe-v">{fmtMetric(m.key, m.before)}</span>
                  <span className="pe-v">{fmtMetric(m.key, m.during)}</span>
                  <span className={`pe-v ${m.liftPct != null ? (m.liftPct >= 0 ? "up" : "down") : ""}`}>{m.liftPct == null ? "—" : signPct(m.liftPct)}</span>
                  <span className="pe-v muted">{m.ctrlPct == null ? "—" : signPct(m.ctrlPct)}</span>
                  <span className={`pe-v pe-did ${m.didPct != null ? (m.didPct >= 0 ? "up" : "down") : ""}`}>{m.didPct == null ? "—" : signPt(m.didPct)}</span>
                </div>
              ))}
            </div>
            <div className="tr-note">※ <b>実質増分</b>＝対象店の「実施前→実施中」変化率 −（全店の同期間変化率）。市場全体の増減を差し引いた施策固有の寄与。全店対象は対照群が無いため実質増分は出せません（生の変化のみ）。因果の厳密な証明ではなく近似。{allStores ? "" : `対照群＝対象を除く${PE_ABC_STORES.length - eff.resolvedStores.length}店。`}</div>
          </>
        ) : (
          <div className="spot-empty">測定できません：{eff.reason}</div>
        )}
      </div>

      {/* 施策台帳からの自動効果 */}
      <div className="card">
        <div className="cm-sum-h" style={{ marginBottom: 10 }}>📋 施策台帳の自動効果（期間×対象店をABC月次で測定）</div>
        {campaigns.length ? (
          <div className="pe-list">
            {campaigns.map((c) => {
              const { during: d, before: bm } = campaignMonths(c.start, c.end);
              const tgt = c.stores && /全店|全社/.test(c.stores) ? resolveStores("全店") : resolveStores(c.stores ?? "");
              const e = measureEffect(tgt, d, bm);
              const sales = e.metrics.find((m) => m.key === "sales");
              const effPct = sales ? (sales.didPct ?? sales.liftPct) : null;
              return (
                <button key={c.id} className="pe-litem" onClick={() => loadCampaign(c)} title="クリックで上のチェッカーに読み込み">
                  <span className="pe-li-nm">{c.name}<small>{c.stores ?? "—"}・{c.start?.slice(0, 7) ?? "?"}〜{c.end?.slice(0, 7) ?? "?"}</small></span>
                  {e.ok ? (
                    <>
                      <span className={`pe-badge ${VERDICT_CLS[e.verdict]}`}>{VERDICT_LABEL[e.verdict]}</span>
                      <span className={`pe-li-v ${effPct != null && effPct >= 0 ? "up" : "down"}`}>{effPct == null ? "—" : (sales?.didPct != null ? "実質" : "") + signPct(effPct)}</span>
                    </>
                  ) : <span className="pe-li-ng">測定不可：{e.reason}</span>}
                </button>
              );
            })}
          </div>
        ) : <div className="muted" style={{ fontSize: 12 }}>施策台帳に登録がありません。</div>}
        <div className="tr-note">※ 施策の期間（2026年・1〜11月に限定）と対象店をABC月次に突合。比較前＝開始の直前3ヶ月。12月以降・年初継続の施策はデータ範囲外で測定不可。クリックで上のチェッカーに条件を読み込み、詳細を確認できます。</div>
      </div>
    </div>
  );
}

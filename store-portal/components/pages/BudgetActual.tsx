"use client";
import { useEffect, useMemo, useState } from "react";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { ACTIVE_MIN } from "@/lib/scorecard";
import { storeYoy } from "@/lib/yoyAbc";
import { ABC_PERIOD } from "@/lib/abcReal";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
};
const LS_KEY = "sp-budget-targets-v1";
const rateCls = (p: number) => (p >= 100 ? "fc-up" : p < 95 ? "fc-down" : "");

type Base = { cd: string; name: string; ini: boolean; actual: number; prev: number | null };

export default function BudgetActual() {
  const [iniOnly, setIniOnly] = useState(true);
  const [growth, setGrowth] = useState(100); // 前年比 目標成長率%
  const [overrides, setOverrides] = useState<Record<string, number>>({});

  useEffect(() => { try { const v = localStorage.getItem(LS_KEY); if (v) setOverrides(JSON.parse(v)); } catch {} }, []);
  const saveOverrides = (next: Record<string, number>) => { setOverrides(next); try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch {} };

  const base: Base[] = useMemo(() => {
    const cds = Object.keys(FW_SNAPSHOTS).filter((cd) => {
      const s = FW_SNAPSHOTS[cd];
      if (!s || s.salesTaxIncl < ACTIVE_MIN || s.salesPretax <= 0) return false;
      return iniOnly ? FW_STORE_BY_CD[cd]?.ini : true;
    });
    return cds.map((cd) => {
      const s = FW_SNAPSHOTS[cd]; const fw = FW_STORE_BY_CD[cd];
      const y = storeYoy(fw?.name ?? cd);
      // 期中開業など前年が揃わない店は前年を基準にしない（目標初期値は実績）
      const prev = y.partial ? null : y.prevSales;
      return { cd, name: fw?.name ?? cd, ini: fw?.ini ?? false, actual: s.salesPretax, prev };
    }).sort((a, b) => b.actual - a.actual);
  }, [iniOnly]);

  const targetOf = (b: Base) => overrides[b.cd] ?? (b.prev != null ? Math.round((b.prev * growth) / 100) : Math.round(b.actual));
  const rows = base.map((b) => { const t = targetOf(b); return { ...b, target: t, rate: t > 0 ? (b.actual / t) * 100 : 0, diff: b.actual - t }; });
  const totActual = rows.reduce((s, r) => s + r.actual, 0);
  const totTarget = rows.reduce((s, r) => s + r.target, 0);
  const totRate = totTarget > 0 ? (totActual / totTarget) * 100 : 0;
  const hitN = rows.filter((r) => r.rate >= 100).length;

  const setTarget = (cd: string, v: string) => {
    const n = Math.round(Number(v.replace(/[^\d]/g, "")));
    const next = { ...overrides }; if (!v || isNaN(n) || n <= 0) delete next[cd]; else next[cd] = n; saveOverrides(next);
  };
  const resetAll = () => saveOverrides({});

  const exportCsv = () => {
    const head = ["順位", "店舗", "実績(税抜)", "目標(税抜)", "達成率%", "差分", "前年実績"];
    const body = rows.map((r, i) => [i + 1, nm(r.name), Math.round(r.actual), r.target, r.rate.toFixed(1), Math.round(r.diff), r.prev != null ? Math.round(r.prev) : ""]);
    downloadCsv(`予実管理_${iniOnly ? "ini" : "全店"}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head no-print">
        <h2>予実管理（目標対比）</h2>
        <span className="sp">店別の<b>目標</b>（前年実績×成長率で初期設定・店ごとに編集可）と<b>実績</b>の達成率を可視化。目標はこの端末に保存されます。</span>
      </div>

      <div className="card no-print" style={{ padding: "10px 14px" }}>
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 14, margin: 0, alignItems: "center" }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <label className="abc-field" style={{ minWidth: 220 }}><span>目標＝前年実績 ×{growth}%</span>
            <input type="range" min={90} max={120} step={1} value={growth} onChange={(e) => setGrowth(+e.target.value)} aria-label="目標成長率" style={{ accentColor: "var(--accent)" }} />
          </label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {rows.length}店{Object.keys(overrides).length ? `・手動設定 ${Object.keys(overrides).length}店` : ""}</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={resetAll} disabled={!Object.keys(overrides).length}><Icon name="RotateCcw" size={12} />目標リセット</button>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
      </div>

      <div className="card">
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">全社 実績</span><span className="hd-t-big">{yen(totActual)}</span><span className="hd-t-sub">{ABC_PERIOD}・税抜</span></div>
          <div className="hd-tile"><span className="hd-t-lab">全社 目標</span><span className="hd-t-big">{yen(totTarget)}</span><span className="hd-t-sub">前年×{growth}%＋手動設定</span></div>
          <div className="hd-tile"><span className="hd-t-lab">全社 達成率</span><span className="hd-t-big" style={{ color: totRate >= 100 ? "var(--ok)" : totRate < 95 ? "var(--crit)" : undefined }}>{totRate.toFixed(1)}%</span><span className="hd-t-sub">差分 {yen(totActual - totTarget)}</span></div>
          <div className="hd-tile"><span className="hd-t-lab">目標達成</span><span className="hd-t-big">{hitN}<em style={{ fontSize: 14, fontWeight: 600 }}>/{rows.length}店</em></span><span className="hd-t-sub">達成率100%以上</span></div>
        </div>

        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="予実管理表（横スクロール可）">
          <table className="abc-table ba-table">
            <thead><tr><th className="rowh">店舗</th><th>実績(税抜)</th><th>目標(税抜)</th><th>達成率</th><th>差分</th><th>進捗</th><th className="no-print">前年実績</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.cd}>
                  <td className="rowh"><b>{i + 1}. <StoreName cd={r.cd} name={nm(r.name)} ini={r.ini} /></b></td>
                  <td style={{ fontWeight: 700 }}>{yen(r.actual)}</td>
                  <td className="no-print"><input className="ba-input" inputMode="numeric" value={r.target.toLocaleString()} onChange={(e) => setTarget(r.cd, e.target.value)} aria-label={`${nm(r.name)} の目標`} />{overrides[r.cd] != null && <span className="ba-manual" title="手動設定">手</span>}</td>
                  <td className="only-print">{yen(r.target)}</td>
                  <td className={rateCls(r.rate)} style={{ fontWeight: 800 }}>{r.rate.toFixed(0)}%</td>
                  <td className={r.diff >= 0 ? "fc-up" : "fc-down"}>{r.diff >= 0 ? "+" : ""}{yen(r.diff)}</td>
                  <td><span className="ba-bar" role="img" aria-label={`達成率 ${r.rate.toFixed(0)}%`}><i className={r.rate >= 100 ? "ok" : r.rate < 95 ? "bad" : ""} style={{ width: `${Math.min(100, r.rate)}%` }} /></span></td>
                  <td className="muted no-print">{r.prev != null ? yen(r.prev) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="abc-note">※ 実績＝{ABC_PERIOD}のFW実測（税抜）。目標の初期値＝前年実績（2025年同期・部門別ABC／丼込み）×成長率。前年実績のない新店は実績を初期目標に。<b>目標セルは直接編集でき、この端末（ブラウザ）に保存</b>されます（サーバー共有はされません）。達成率100%以上＝緑、95%未満＝赤。</div>
      </div>
    </div>
  );
}

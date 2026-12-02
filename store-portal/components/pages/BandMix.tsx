"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import MonthLine from "@/components/charts/MonthLine";
import { BD_PERIOD, BD_NOTE, BD_STORES, bdView, bdYms, fmtYm, type BandMonth } from "@/lib/band";

const LC = "#f47230", DC = "#257de0", NC = "#6b7482";

export default function BandMix() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => bdView(cd), [cd]);
  const yms = useMemo(() => bdYms(view.months), [view]);
  const rows = yms.map((ym) => view.months[ym] as BandMonth);
  const labels = yms.map(fmtYm);
  const last = rows[rows.length - 1];

  const kpis = [
    { k: "ランチ", r: last?.lunchR ?? 0, t: last?.lunchT ?? 0, c: LC, ic: "Soup" },
    { k: "ディナー", r: last?.dinnerR ?? 0, t: last?.dinnerT ?? 0, c: DC, ic: "Wine" },
    { k: "深夜", r: last?.lateR ?? 0, t: last?.lateT ?? 0, c: NC, ic: "Clock" },
  ];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>時間帯バンド構成</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{BD_PERIOD}・ランチ/ディナー/深夜の売上構成と客単価</span>
      </div>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 220 }}>
            <option value="all">全社（合算）</option>
            {BD_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name="Info" size={13} />{BD_NOTE}</span>
      </div>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        {kpis.map((k) => (
          <div className="kpi" key={k.k} style={{ borderTop: `3px solid ${k.c}` }}>
            <div className="k"><Icon name={k.ic} size={13} />{k.k}（直近）</div>
            <div className="v" style={{ color: k.c }}>{k.r.toFixed(1)}<span style={{ fontSize: 13, fontWeight: 400 }}>%</span></div>
            <div className="d" style={{ color: "var(--muted,#8a93a0)" }}>客単価 ¥{k.t.toLocaleString()}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3><Icon name="PieChart" size={15} />売上構成比 月次推移（{view.nm}）</h3>
        <MonthLine labels={labels} fmt={(n) => n.toFixed(1) + "%"} series={[
          { name: "ランチ", vals: rows.map((r) => r?.lunchR ?? 0), color: LC },
          { name: "ディナー", vals: rows.map((r) => r?.dinnerR ?? 0), color: DC },
          { name: "深夜", vals: rows.map((r) => r?.lateR ?? 0), color: NC },
        ]} />
      </div>
      <div className="card">
        <h3><Icon name="Coins" size={15} />バンド別 客単価 月次推移</h3>
        <MonthLine labels={labels} fmt={(n) => "¥" + Math.round(n).toLocaleString()} series={[
          { name: "ランチ", vals: rows.map((r) => r?.lunchT ?? 0), color: LC },
          { name: "ディナー", vals: rows.map((r) => r?.dinnerT ?? 0), color: DC },
          { name: "深夜", vals: rows.map((r) => r?.lateT ?? 0), color: NC },
        ]} />
      </div>
      <div className="card">
        <h3><Icon name="TableProperties" size={15} />月次明細（構成比／客単価）</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 560 }}>
            <thead><tr><th>月</th><th style={{ textAlign: "right" }}>ランチ</th><th style={{ textAlign: "right" }}>ディナー</th><th style={{ textAlign: "right" }}>深夜</th></tr></thead>
            <tbody>
              {yms.slice().reverse().map((ym) => { const r = view.months[ym]; return (
                <tr key={ym}>
                  <td style={{ fontWeight: 600 }}>{fmtYm(ym)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: LC }}>{r.lunchR.toFixed(1)}% <span style={{ color: "var(--muted,#8a93a0)" }}>¥{r.lunchT.toLocaleString()}</span></td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: DC }}>{r.dinnerR.toFixed(1)}% <span style={{ color: "var(--muted,#8a93a0)" }}>¥{r.dinnerT.toLocaleString()}</span></td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--ink2,#5b6472)" }}>{r.lateR.toFixed(1)}% <span style={{ color: "var(--muted,#8a93a0)" }}>¥{r.lateT.toLocaleString()}</span></td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

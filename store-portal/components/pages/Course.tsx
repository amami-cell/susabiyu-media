"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import MonthLine from "@/components/charts/MonthLine";
import { CO_PERIOD, CO_NOTE, CO_STORES, coView, coYms, fmtYm, oku, type CourseMonth } from "@/lib/course";

export default function Course() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => coView(cd), [cd]);
  const yms = useMemo(() => coYms(view.months), [view]);
  const rows = yms.map((ym) => view.months[ym] as CourseMonth);
  const labels = yms.map(fmtYm);
  const last = rows[rows.length - 1], prev = rows[rows.length - 2];
  const d = (a?: number, b?: number) => (a == null || b == null) ? 0 : +(a - b).toFixed(2);

  const kpis = [
    { k: "コース構成比（直近）", v: last ? last.ratio.toFixed(1) + "%" : "—", d: d(last?.ratio, prev?.ratio), f: (n: number) => n.toFixed(1) + "pt", c: "#8a5cf6", ic: "Presentation" },
    { k: "宴会系計（＋飲放/食放）", v: last ? last.banqRatio.toFixed(1) + "%" : "—", d: d(last?.banqRatio, prev?.banqRatio), f: (n: number) => n.toFixed(1) + "pt", c: "#257de0", ic: "Users" },
    { k: "コース売上（実額）", v: last ? "¥" + oku(last.cSales) : "—", d: d(last?.cSales, prev?.cSales), f: (n: number) => "¥" + oku(Math.abs(n)), c: "#00b894", ic: "Landmark" },
    { k: "コース品数", v: last ? last.cCount.toLocaleString() : "—", d: d(last?.cCount, prev?.cCount), f: (n: number) => Math.round(n).toLocaleString(), c: "#f2a600", ic: "Soup", s: "点" },
  ];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>宴会・コース深掘り</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{CO_PERIOD}・宴会/コースの構成比・季節性</span>
      </div>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 220 }}>
            <option value="all">全社（合算）</option>
            {CO_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}><Icon name="Info" size={13} />{CO_NOTE}</span>
      </div>
      <div className="kpis">
        {kpis.map((k) => (
          <div className="kpi" key={k.k} style={{ borderTop: `3px solid ${k.c}` }}>
            <div className="k"><Icon name={k.ic} size={13} />{k.k}</div>
            <div className="v" style={{ color: k.c }}>{k.v}<span style={{ fontSize: 12, fontWeight: 400, color: "var(--muted,#8a93a0)" }}>{k.s ? " " + k.s : ""}</span></div>
            {!!prev && <div className="d" style={{ color: k.d >= 0 ? "var(--ok,#15803d)" : "var(--crit,#b91c1c)" }}>前月比 {k.d >= 0 ? "▲" : "▼"} {k.f(Math.abs(k.d))}</div>}
          </div>
        ))}
      </div>
      <div className="card">
        <h3><Icon name="Presentation" size={15} />コース・宴会系 構成比 月次推移（{view.nm}）</h3>
        <MonthLine labels={labels} fmt={(n) => n.toFixed(1) + "%"} series={[
          { name: "コース構成比", vals: rows.map((r) => r?.ratio ?? 0), color: "#8a5cf6" },
          { name: "宴会系計（＋飲放/食放）", vals: rows.map((r) => r?.banqRatio ?? 0), color: "#257de0" },
        ]} />
      </div>
      <div className="card">
        <h3><Icon name="Landmark" size={15} />コース売上（実額）月次推移 — 忘年会/歓送迎会の季節性</h3>
        <MonthLine labels={labels} minZero fmt={(n) => "¥" + oku(n)} series={[{ name: "コース売上", vals: rows.map((r) => r?.cSales ?? 0), color: "#00b894" }]} />
      </div>
      <div className="card">
        <h3><Icon name="TableProperties" size={15} />月次明細</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 520 }}>
            <thead><tr><th>月</th><th style={{ textAlign: "right" }}>コース比率</th><th style={{ textAlign: "right" }}>宴会系計</th><th style={{ textAlign: "right" }}>コース売上</th><th style={{ textAlign: "right" }}>コース品数</th></tr></thead>
            <tbody>
              {yms.slice().reverse().map((ym) => { const r = view.months[ym]; return (
                <tr key={ym}>
                  <td style={{ fontWeight: 600 }}>{fmtYm(ym)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "#8a5cf6" }}>{r.ratio.toFixed(1)}%</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.banqRatio.toFixed(1)}%</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>¥{oku(r.cSales)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{r.cCount.toLocaleString()}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

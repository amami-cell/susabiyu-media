"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { BM_PERIOD, BM_NOTE, BM_ROWS, BM_GROUP, BM_METRICS, type MetricKey, type BenchRow } from "@/lib/benchmark";
import { drillToStore } from "@/lib/ui";
import { InsightBar } from "@/components/InsightBar";
import ExportCsv from "@/components/ExportCsv";

export default function Benchmark() {
  const [sortKey, setSortKey] = useState<MetricKey>("getsusho");
  const [metric, setMetric] = useState<MetricKey>("ninTanka");

  const sorted = useMemo(() => {
    const m = BM_METRICS.find((x) => x.key === sortKey)!;
    return [...BM_ROWS].sort((a, b) => (b[sortKey] - a[sortKey]) * (m.lowerBetter ? -1 : 1));
  }, [sortKey]);

  const met = BM_METRICS.find((x) => x.key === metric)!;
  const ranked = useMemo(() => {
    return [...BM_ROWS].filter((r) => r[metric] > 0).sort((a, b) => (b[metric] - a[metric]) * (met.lowerBetter ? -1 : 1));
  }, [metric, met.lowerBetter]);
  const maxV = Math.max(...ranked.map((r) => r[metric]), 1);
  const gAvg = BM_GROUP[metric];

  // 列ごとの色分け（良い=緑寄り/悪い=赤寄り）: 値を順位で薄く着色
  const colOrder = useMemo(() => {
    const map: Record<MetricKey, Record<string, number>> = {} as never;
    for (const m of BM_METRICS) {
      const arr = [...BM_ROWS].filter((r) => r[m.key] > 0).sort((a, b) => (b[m.key] - a[m.key]) * (m.lowerBetter ? -1 : 1));
      map[m.key] = {}; arr.forEach((r, i) => (map[m.key][r.cd] = i / Math.max(1, arr.length - 1)));
    }
    return map;
  }, []);
  const tint = (r: BenchRow, k: MetricKey): string | undefined => {
    const p = colOrder[k][r.cd]; if (p == null) return undefined;
    if (p <= 0.25) return "rgba(0,184,148,.16)";    // 上位
    if (p >= 0.75) return "rgba(244,114,48,.14)";    // 下位
    return undefined;
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗間ベンチマーク</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{BM_PERIOD}・全{BM_ROWS.length}店をKPIで横比較</span>
      </div>

      {(() => {
        const gMet = BM_METRICS.find((x) => x.key === "getsusho");
        if (!gMet) return null;
        const top = [...BM_ROWS].sort((a, b) => b.getsusho - a.getsusho)[0];
        const avg = BM_GROUP.getsusho;
        if (!top || !avg) return null;
        return (
          <InsightBar>
            月商トップは <b>{top.nm}</b>（{gMet.fmt(top.getsusho)}）。全社平均 {gMet.fmt(avg)} の <b>{(top.getsusho / avg).toFixed(1)}倍</b>。店舗名クリックでその店の店舗カルテへ。
          </InsightBar>
        );
      })()}

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>ランキング指標</span>
        {BM_METRICS.map((m) => (
          <button key={m.key} onClick={() => setMetric(m.key)}
            style={{ fontSize: 12, padding: "6px 12px", borderRadius: 8, cursor: "pointer", fontWeight: metric === m.key ? 700 : 400,
              border: `1px solid ${metric === m.key ? m.color : "var(--line,#e3e7ee)"}`,
              background: metric === m.key ? m.color + "1f" : "var(--surface,#fff)", color: metric === m.key ? "var(--ink,#1a2230)" : "var(--muted,#8a93a0)" }}>
            {m.label}{m.lowerBetter ? " ↓良" : ""}
          </button>
        ))}
      </div>

      {/* ランキングバー */}
      <div className="card">
        <h3><Icon name="BarChart3" size={15} />{met.label} ランキング（全社平均 {met.fmt(gAvg)}）</h3>
        <div className="bars">
          {ranked.map((r, i) => (
            <div className="bar-row" key={r.cd}>
              <span style={{ width: 150, flex: "0 0 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12 }}>
                <b style={{ color: "var(--muted,#8a93a0)", marginRight: 6 }}>{i + 1}</b>
                <span className="drill-link" role="link" tabIndex={0}
                  onClick={() => drillToStore(r.cd, "storecard")}
                  onKeyDown={(e) => { if (e.key === "Enter") drillToStore(r.cd, "storecard"); }}
                  title={`${r.nm} の店舗カルテへ`}>{r.nm}</span>
              </span>
              <span className="bar-track" style={{ position: "relative" }}>
                <span className="bar-fill" style={{ width: (r[metric] / maxV * 100) + "%", background: met.color }} />
                {gAvg > 0 && <span style={{ position: "absolute", left: (gAvg / maxV * 100) + "%", top: -2, bottom: -2, width: 2, background: "var(--ink2,#5b6472)", opacity: 0.5 }} title="全社平均" />}
              </span>
              <span style={{ width: 88, textAlign: "right", flex: "0 0 auto", fontVariantNumeric: "tabular-nums", fontSize: 12, fontWeight: 700, color: met.color }}>{met.fmt(r[metric])}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 全指標テーブル */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0, flex: 1 }}><Icon name="TableProperties" size={15} />全指標テーブル（列クリックで並替。<span style={{ color: "var(--ok,#15803d)" }}>緑=上位</span>／<span style={{ color: "var(--warn,#b45309)" }}>橙=下位</span>）</h3>
          <ExportCsv
            filename="店舗間ベンチマーク"
            rows={() => [
              ["店舗コード", "店舗", ...BM_METRICS.map((m) => m.label)],
              ...sorted.map((r) => [r.cd, r.nm, ...BM_METRICS.map((m) => r[m.key])]),
            ]}
          />
        </div>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th>店舗</th>
                {BM_METRICS.map((m) => (
                  <th key={m.key} onClick={() => setSortKey(m.key)} style={{ cursor: "pointer", textAlign: "right" }}>
                    {m.label} <span className="ar">{sortKey === m.key ? "▼" : "▲▼"}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.cd}>
                  <td style={{ fontWeight: 600 }}>
                    <button
                      className="drill-link"
                      onClick={() => drillToStore(r.cd, "storecard")}
                      title={`${r.nm} の店舗カルテへ`}
                    >
                      {r.nm}<Icon name="ArrowUpRight" size={12} />
                    </button>
                  </td>
                  {BM_METRICS.map((m) => (
                    <td key={m.key} style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", background: tint(r, m.key) }}>{r[m.key] > 0 ? m.fmt(r[m.key]) : "—"}</td>
                  ))}
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid var(--line,#e3e7ee)", fontWeight: 700 }}>
                <td>全社平均</td>
                {BM_METRICS.map((m) => (
                  <td key={m.key} style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{m.key === "getsusho" ? m.fmt(BM_GROUP.getsusho) : m.fmt(BM_GROUP[m.key])}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>{BM_NOTE}</div>
      </div>
    </div>
  );
}

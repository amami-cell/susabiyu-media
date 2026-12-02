"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import MonthLine from "@/components/charts/MonthLine";
import { NM_NOTE, NM_RANGE, NM_MONTHS, NM_COUNT, NM_ITEMS, fmtYm, type NewItem } from "@/lib/newmenu";

function Spark({ series, color }: { series: number[]; color: string }) {
  const W = 120, H = 24, max = Math.max(...series, 1);
  const pts = series.map((v, i) => `${(i / (series.length - 1)) * W},${H - (v / max) * (H - 2) - 1}`).join(" ");
  return <svg width={W} height={H} style={{ display: "block" }}><polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} /></svg>;
}

type SortKey = "recent3" | "first" | "stick" | "total";

export default function NewMenu() {
  const [sort, setSort] = useState<SortKey>("recent3");
  const [sel, setSel] = useState<string | null>(null);
  const labels = NM_MONTHS.map(fmtYm);

  const rows = useMemo(() => {
    const arr = [...NM_ITEMS];
    if (sort === "first") arr.sort((a, b) => b.first.localeCompare(a.first) || b.recent3 - a.recent3);
    else if (sort === "stick") arr.sort((a, b) => b.stick - a.stick);
    else if (sort === "total") arr.sort((a, b) => b.total - a.total);
    else arr.sort((a, b) => b.recent3 - a.recent3);
    return arr;
  }, [sort]);

  const selItem = sel ? NM_ITEMS.find((x) => x.nm === sel) : rows[0];
  const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

  const SORTS: { k: SortKey; t: string }[] = [
    { k: "recent3", t: "直近3M出数" }, { k: "first", t: "初出が新しい" }, { k: "stick", t: "定着度" }, { k: "total", t: "累計出数" },
  ];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>新メニュー立ち上がり</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{NM_RANGE[0]}〜{NM_RANGE[1]}・全社・品目別月次出数</span>
      </div>

      {NM_ITEMS.length > 0 && (() => {
        const top = [...NM_ITEMS].sort((a, b) => b.recent3 - a.recent3)[0];
        return (
          <InsightBar>
            期間中に <b>{NM_COUNT.toLocaleString()}品</b> の新メニューが登場。直近3ヶ月の出数が最も多いのは <b>{top.nm}</b>（{top.recent3.toLocaleString()}点）。
            初速が出た商品は早めに定番化、伸びない商品は差し替えの判断を。
          </InsightBar>
        );
      })()}
      <div className="card" style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icon name="Info" size={13} />{NM_NOTE}
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div className="kpi" style={{ borderTop: "3px solid #00b894" }}><div className="k"><Icon name="Soup" size={13} />新メニュー数</div><div className="v" style={{ color: "#00b894" }}>{NM_COUNT.toLocaleString()}<span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted,#8a93a0)" }}> 品</span></div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>期間途中に初出</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #257de0" }}><div className="k"><Icon name="TrendingUp" size={13} />直近の注目</div><div className="v" style={{ color: "#257de0", fontSize: 16 }}>{rows[0]?.nm}</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>直近3M {rows[0]?.recent3.toLocaleString()}点</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #f2a600" }}><div className="k"><Icon name="Target" size={13} />掲載（上位）</div><div className="v" style={{ color: "#f2a600" }}>{NM_ITEMS.length}<span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted,#8a93a0)" }}> 品</span></div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>直近出数順</div></div>
      </div>

      {selItem && (
        <div className="card">
          <h3><Icon name="TrendingUp" size={15} />{selItem.nm} の立ち上がり（初出 {fmtYm(selItem.first)}・定着度 {selItem.stick}）</h3>
          <MonthLine labels={labels} minZero fmt={(n) => Math.round(n).toLocaleString() + "点"} series={[{ name: "月次出数", vals: selItem.series, color: "#00b894" }]} />
        </div>
      )}

      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>並び替え</span>
          {SORTS.map((s) => (
            <button key={s.k} onClick={() => setSort(s.k)} style={{ fontSize: 12, padding: "5px 11px", borderRadius: 8, cursor: "pointer", fontWeight: sort === s.k ? 700 : 400, border: `1px solid ${sort === s.k ? "#00b894" : "var(--line,#e3e7ee)"}`, background: sort === s.k ? "#00b89422" : "var(--surface,#fff)", color: sort === s.k ? "var(--ink,#1a2230)" : "var(--muted,#8a93a0)" }}>{s.t}</button>
          ))}
        </div>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 680 }}>
            <thead><tr><th>メニュー</th><th>初出</th><th>推移</th><th style={{ textAlign: "right" }}>初速</th><th style={{ textAlign: "right" }}>直近3M</th><th style={{ textAlign: "right" }}>定着度</th><th style={{ textAlign: "right" }}>累計売上</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.nm} onClick={() => setSel(r.nm)} style={{ cursor: "pointer", background: selItem && selItem.nm === r.nm ? "rgba(0,184,148,.1)" : undefined }}>
                  <td style={{ fontWeight: 600 }}>{r.nm}</td>
                  <td style={{ fontSize: 12, color: "var(--muted,#8a93a0)" }}>{fmtYm(r.first)}</td>
                  <td><Spark series={r.series} color="#00b894" /></td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{r.launchQ.toLocaleString()}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "#00b894" }}>{r.recent3.toLocaleString()}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: r.stick >= 1 ? "var(--ok,#15803d)" : "var(--warn,#b45309)", fontWeight: 600 }}>{r.stick}×</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{yen(r.totalSales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>行クリックで立ち上がりグラフを表示。定着度1×以上＝初速を維持/伸長（追い打ち販促の好機）、1×未満＝失速（テコ入れ or 撤退検討）。</div>
      </div>
    </div>
  );
}

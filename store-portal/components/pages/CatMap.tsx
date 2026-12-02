"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { CM_PERIOD, CM_NOTE, CM_CATS, CM_LAB, CM_ROWS, CM_GSHARE, type CatRow } from "@/lib/catmap";
import { drillToStore } from "@/lib/ui";
import ExportCsv from "@/components/ExportCsv";

export default function CatMap() {
  const [sortCat, setSortCat] = useState<string>("total");
  const colMax = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of CM_CATS) m[c] = Math.max(...CM_ROWS.map((r) => r.share[c] || 0), 1);
    return m;
  }, []);
  const rows = useMemo(() => {
    return [...CM_ROWS].sort((a, b) => sortCat === "total" ? b.total - a.total : (b.share[sortCat] || 0) - (a.share[sortCat] || 0));
  }, [sortCat]);
  const cell = (r: CatRow, c: string) => {
    const v = r.share[c] || 0; const a = Math.min(1, v / colMax[c]);
    return { bg: a > 0.02 ? `rgba(37,125,224,${(a * 0.82).toFixed(3)})` : "transparent", strong: a > 0.55 };
  };
  const oku = (n: number) => n >= 1e8 ? (n / 1e8).toFixed(2) + "億" : (n / 1e4).toFixed(0) + "万";

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗 × カテゴリ ヒートマップ</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{CM_PERIOD}・各店の強みカテゴリ（売上構成比）</span>
      </div>
      <div className="card" style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icon name="Info" size={13} />{CM_NOTE} 列見出しクリックでその比率順に並替。
      </div>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <ExportCsv
            filename="店舗別カテゴリ構成比"
            rows={() => [
              ["店舗コード", "店舗", "月商", ...CM_CATS.map((c) => CM_LAB[c] || c)],
              ...rows.map((r) => [r.cd, r.nm, r.total, ...CM_CATS.map((c) => r.share[c] || 0)]),
            ]}
          />
        </div>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 680 }}>
            <thead>
              <tr>
                <th onClick={() => setSortCat("total")} style={{ cursor: "pointer" }}>店舗 <span className="ar">{sortCat === "total" ? "▼" : ""}</span></th>
                <th style={{ textAlign: "right" }}>月商</th>
                {CM_CATS.map((c) => (
                  <th key={c} onClick={() => setSortCat(c)} style={{ cursor: "pointer", textAlign: "right" }}>{CM_LAB[c]} <span className="ar">{sortCat === c ? "▼" : "▲▼"}</span></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.cd}>
                  <td style={{ fontWeight: 600 }}>
                    <button className="drill-link" onClick={() => drillToStore(r.cd, "storecard")} title={`${r.nm} の店舗カルテへ`}>
                      {r.nm}<Icon name="ArrowUpRight" size={12} />
                    </button>
                  </td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>¥{oku(r.total)}</td>
                  {CM_CATS.map((c) => { const cs = cell(r, c); return (
                    <td key={c} style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", background: cs.bg, color: cs.strong ? "#fff" : undefined, fontWeight: cs.strong ? 700 : 400 }}>
                      {(r.share[c] || 0) > 0 ? (r.share[c] || 0).toFixed(1) + "%" : "—"}
                    </td>
                  ); })}
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid var(--line,#e3e7ee)", fontWeight: 700 }}>
                <td>全社平均</td><td />
                {CM_CATS.map((c) => <td key={c} style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{(CM_GSHARE[c] || 0).toFixed(1)}%</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

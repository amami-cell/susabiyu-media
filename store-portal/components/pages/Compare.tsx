"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { BM_ROWS, BM_PERIOD, type BenchRow } from "@/lib/benchmark";
import { storeRanking } from "@/lib/budget";

const MAX = 3;
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const oku = (n: number) => "¥" + (n / 1e8).toFixed(2) + "億";

type Row = { key: string; label: string; fmt: (n: number) => string; higher: boolean; get: (cd: string) => number | null };

export default function Compare() {
  const sorted = useMemo(() => [...BM_ROWS].sort((a, b) => b.getsusho - a.getsusho), []);
  const [cds, setCds] = useState<string[]>(() => sorted.slice(0, 2).map((r) => r.cd));
  const rk = useMemo(() => storeRanking(), []);

  const add = (cd: string) => { if (cd && !cds.includes(cd) && cds.length < MAX) setCds([...cds, cd]); };
  const remove = (cd: string) => setCds(cds.filter((x) => x !== cd));

  const stores = cds.map((cd) => BM_ROWS.find((r) => r.cd === cd)).filter(Boolean) as BenchRow[];

  const rows: Row[] = [
    { key: "getsusho", label: "月商（期間・税抜）", fmt: oku, higher: true, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.getsusho ?? null },
    { key: "rate", label: "予算達成率", fmt: (n) => n.toFixed(1) + "%", higher: true, get: (cd) => rk.find((r) => r.cd === cd)?.rate ?? null },
    { key: "ninTanka", label: "客単価（人単価）", fmt: yen, higher: true, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.ninTanka ?? null },
    { key: "perItem", label: "一人当たり品数", fmt: (n) => n.toFixed(2) + " 点", higher: true, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.perItem ?? null },
    { key: "drinkRatio", label: "ドリンク比率", fmt: (n) => n.toFixed(1) + "%", higher: true, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.drinkRatio ?? null },
    { key: "aShare", label: "A品集中度", fmt: (n) => n.toFixed(1) + "%", higher: true, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.aShare ?? null },
    { key: "cost", label: "原価率（低いほど良）", fmt: (n) => n.toFixed(1) + "%", higher: false, get: (cd) => BM_ROWS.find((r) => r.cd === cd)?.cost ?? null },
  ];

  const bestCd = (row: Row): string | null => {
    let best: string | null = null, bestV: number | null = null;
    for (const cd of cds) {
      const v = row.get(cd);
      if (v == null) continue;
      if (bestV == null || (row.higher ? v > bestV : v < bestV)) { bestV = v; best = cd; }
    }
    return cds.length > 1 ? best : null;
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗比較</h2>
        <span className="sp">{BM_PERIOD} · 最大{MAX}店をKPIで横並び（各行の最良を緑で表示）</span>
      </div>

      {/* 店舗ピッカー */}
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted,#8a93a0)" }}>比較する店舗</span>
        {stores.map((s) => (
          <span key={s.cd} className="cmp-chip">
            {s.nm}
            <button onClick={() => remove(s.cd)} title="外す"><Icon name="X" size={12} /></button>
          </span>
        ))}
        {cds.length < MAX && (
          <select value="" onChange={(e) => add(e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 180 }}>
            <option value="">＋ 店舗を追加</option>
            {sorted.filter((s) => !cds.includes(s.cd)).map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        )}
      </div>

      {stores.length === 0 ? (
        <div className="card" style={{ padding: 22, textAlign: "center", color: "var(--muted,#8a93a0)" }}>比較する店舗を選んでください。</div>
      ) : (
        <div className="card">
          <div className="tbl-wrap" style={{ boxShadow: "none" }}>
            <table style={{ minWidth: 420 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>指標</th>
                  {stores.map((s) => <th key={s.cd} style={{ textAlign: "right", minWidth: 120 }}>{s.nm}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const best = bestCd(row);
                  return (
                    <tr key={row.key}>
                      <td style={{ fontWeight: 600 }}>{row.label}</td>
                      {cds.map((cd) => {
                        const v = row.get(cd);
                        const isBest = best === cd;
                        return (
                          <td key={cd} style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: isBest ? 800 : 500,
                            color: isBest ? "#0a7d55" : undefined, background: isBest ? "rgba(0,184,148,.12)" : undefined }}>
                            {v == null ? "—" : row.fmt(v)}{isBest && <Icon name="CheckCircle2" size={12} />}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

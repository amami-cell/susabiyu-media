"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import ExportCsv from "@/components/ExportCsv";
import { DS_PERIOD, DS_NOTE, DS_STORES, CAT_LAB, type DeadStore } from "@/lib/deadstock";

const THS = [1, 2, 3, 5];

export default function DeadStock() {
  const [th, setTh] = useState(1);
  const [cd, setCd] = useStoreFilter();

  const ranking = useMemo(() => [...DS_STORES].sort((a, b) => b.th[th] - a.th[th]), [th]);
  const totalDead = useMemo(() => DS_STORES.reduce((x, s) => x + s.th[th], 0), [th]);
  const store = cd === "all" ? null : DS_STORES.find((s) => s.cd === cd);
  const items = useMemo(() => store ? store.items.filter((i) => i.q <= th) : [], [store, th]);
  const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

  return (
    <div className="pg">
      <div className="page-head">
        <h2>死に筋抽出（改廃候補）</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{DS_PERIOD}・Cランク×低出数</span>
      </div>

      {ranking.length > 0 && (
        <InsightBar>
          全23店で出数 ≤{th}点/月 の改廃候補は <b>{totalDead.toLocaleString()}品</b>。最多は <b>{ranking[0].nm}</b>（{ranking[0].th[th]}品）。
          整理でメニュー数を絞ると、オペレーション負荷と食材ロスを減らせます。
        </InsightBar>
      )}

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>出数しきい値</span>
        {THS.map((t) => (
          <button key={t} onClick={() => setTh(t)} style={{ fontSize: 12, padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontWeight: th === t ? 700 : 400,
            border: `1px solid ${th === t ? "#f47230" : "var(--line,#e3e7ee)"}`, background: th === t ? "#f4723022" : "var(--surface,#fff)", color: th === t ? "var(--ink,#1a2230)" : "var(--muted,#8a93a0)" }}>≤ {t} 点</button>
        ))}
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600, marginLeft: "auto" }}>店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 200 }}>
            <option value="all">全店ランキング</option>
            {DS_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div className="kpi" style={{ borderTop: "3px solid #f47230" }}>
          <div className="k"><Icon name="TriangleAlert" size={13} />全店の死に筋（出数≤{th}）</div>
          <div className="v" style={{ color: "#f47230" }}>{totalDead.toLocaleString()}<span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted,#8a93a0)" }}> 品</span></div>
        </div>
        <div className="kpi" style={{ borderTop: "3px solid #257de0" }}>
          <div className="k"><Icon name="Store" size={13} />最多の店舗</div>
          <div className="v" style={{ color: "#257de0", fontSize: 18 }}>{ranking[0]?.nm}</div>
          <div className="d" style={{ color: "var(--muted,#8a93a0)" }}>{ranking[0]?.th[th]} 品</div>
        </div>
        <div className="kpi" style={{ borderTop: "3px solid #00b894" }}>
          <div className="k"><Icon name="ListChecks" size={13} />1店平均</div>
          <div className="v" style={{ color: "#00b894" }}>{(totalDead / DS_STORES.length).toFixed(1)}<span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted,#8a93a0)" }}> 品</span></div>
        </div>
      </div>

      {!store ? (
        <div className="card">
          <h3><Icon name="BarChart3" size={15} />店舗別 死に筋品数ランキング（出数≤{th}）</h3>
          <div className="bars">
            {ranking.map((s, i) => (
              <div className="bar-row" key={s.cd}>
                <span style={{ width: 150, flex: "0 0 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12, cursor: "pointer" }} onClick={() => setCd(s.cd)}>
                  <b style={{ color: "var(--muted,#8a93a0)", marginRight: 6 }}>{i + 1}</b>{s.nm}
                </span>
                <span className="bar-track"><span className="bar-fill" style={{ width: (s.th[th] / Math.max(1, ranking[0].th[th]) * 100) + "%", background: "#f47230" }} /></span>
                <span style={{ width: 70, textAlign: "right", flex: "0 0 auto", fontVariantNumeric: "tabular-nums", fontSize: 12, fontWeight: 700, color: "#f47230" }}>{s.th[th]} 品</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>{DS_NOTE} 店名クリックで品目一覧へ。</div>
        </div>
      ) : (
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, flex: 1 }}><Icon name="TableProperties" size={15} />{store.nm} の改廃候補（出数≤{th}・{items.length}品／全{store.total}品）</h3>
            <ExportCsv
              filename={`改廃候補_${store.nm}`}
              rows={() => [
                ["メニュー", "カテゴリ", "出数", "売上", "原価率(%)"],
                ...items.map((it) => [it.n, CAT_LAB[it.cat] || it.cat, it.q, it.s, it.c]),
              ]}
            />
          </div>
          <div className="tbl-wrap" style={{ boxShadow: "none" }}>
            <table style={{ minWidth: 560 }}>
              <thead><tr><th>メニュー</th><th>カテゴリ</th><th style={{ textAlign: "right" }}>出数</th><th style={{ textAlign: "right" }}>売上</th><th style={{ textAlign: "right" }}>原価率</th></tr></thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={it.n + i}>
                    <td style={{ fontWeight: 600 }}>{it.n}</td>
                    <td style={{ fontSize: 12, color: "var(--muted,#8a93a0)" }}>{CAT_LAB[it.cat] || it.cat}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "#f47230" }}>{it.q}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{yen(it.s)}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: it.c >= 35 ? "#f47230" : "var(--muted,#8a93a0)", fontWeight: it.c >= 35 ? 700 : 400 }}>{it.c ? it.c.toFixed(1) + "%" : "—"}</td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", padding: 24, color: "var(--muted,#8a93a0)" }}>該当なし</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>原価率35%以上は橙表示。低出数×高原価は優先的に改廃/価格見直し候補。</div>
        </div>
      )}
    </div>
  );
}

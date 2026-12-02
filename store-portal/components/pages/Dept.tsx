"use client";
import { useMemo, useState } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import {
  DP_PERIOD, DP_STORES, DP_CAT_ORDER, DP_CAT_LAB, DP_CAT_COLOR,
  getView, sortedYms, deptRanking, yen, oku, fmtYm,
  type CatKey,
} from "@/lib/dept";

export default function Dept() {
  const [cd, setCd] = useStoreFilter();
  const view = useMemo(() => getView(cd), [cd]);
  const yms = useMemo(() => sortedYms(view.months), [view]);
  const ranking = useMemo(() => cd === "all" ? [] : deptRanking(cd), [cd]);
  const [hover, setHover] = useState<number | null>(null);
  const [cats, setCats] = useState<Set<CatKey>>(new Set(DP_CAT_ORDER));

  const activeCats = DP_CAT_ORDER.filter((c) => cats.has(c));

  // 月次スタック
  const chart = useMemo(() => {
    const perM = yms.map((ym) => {
      const cc = view.months[ym].cats;
      const parts = activeCats.map((c) => ({ cat: c, v: cc[c] || 0 }));
      const tot = parts.reduce((s, p) => s + p.v, 0);
      return { ym, parts, tot };
    });
    const max = Math.max(1, ...perM.map((x) => x.tot));
    return { perM, max };
  }, [view, yms, activeCats]);

  // 構成（期間合計）
  const comp = useMemo(() => {
    const agg: Record<string, number> = {};
    for (const ym of yms) for (const c of DP_CAT_ORDER) agg[c] = (agg[c] || 0) + (view.months[ym].cats[c] || 0);
    const tot = Object.values(agg).reduce((s, v) => s + v, 0);
    return { agg, tot };
  }, [view, yms]);

  const toggleCat = (c: CatKey) => { const n = new Set(cats); if (n.has(c)) n.delete(c); else n.add(c); if (n.size) setCats(n); };

  const W = 840, H = 250, PADL = 46, PADB = 28, PADT = 12;
  const plotW = W - PADL - 10, plotH = H - PADB - PADT;
  const bw = plotW / Math.max(1, yms.length);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>部門別売上</h2>
        <span className="sp">{DP_PERIOD} · カテゴリ／部門別の月次推移 · 税抜</span>
      </div>

      {comp.tot > 0 && (() => {
        const top = DP_CAT_ORDER.map((c) => ({ c, v: comp.agg[c] || 0 })).sort((a, b) => b.v - a.v)[0];
        if (!top || !top.v) return null;
        return (
          <InsightBar>
            {cd === "all" ? "全社" : "この店舗"}で最も売上構成比が高い部門は <b>{DP_CAT_LAB[top.c]}</b>（<b>{Math.round((top.v / comp.tot) * 100)}%</b>）。
            主力部門の価格・品揃えが全体の売上を左右します。
          </InsightBar>
        );
      })()}

      <div className="card" style={{ padding: "12px 14px", marginBottom: 14, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11, color: "var(--ink2,#5b6472)" }}>
          店舗
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 240 }}>
            <option value="all">全社（合算）</option>
            {DP_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
        <div style={{ fontSize: 11, color: "var(--muted,#8a93a0)", paddingBottom: 6 }}>
          <Icon name="Info" size={13} /> FW部門別売上を予算月次でスケールし実額化
        </div>
      </div>

      {/* カテゴリ凡例 */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {DP_CAT_ORDER.filter((c) => comp.agg[c] > 0).map((c) => {
          const on = cats.has(c);
          return (
            <button key={c} onClick={() => toggleCat(c)} style={{
              display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, padding: "5px 10px", borderRadius: 999,
              border: `1px solid ${on ? DP_CAT_COLOR[c] : "var(--line,#e3e7ee)"}`,
              background: on ? DP_CAT_COLOR[c] + "1a" : "var(--surface,#fff)",
              color: on ? "var(--ink,#1a2230)" : "var(--muted,#8a93a0)", cursor: "pointer",
            }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: DP_CAT_COLOR[c], opacity: on ? 1 : 0.4 }} />
              {DP_CAT_LAB[c]} <b>{comp.tot ? ((comp.agg[c] / comp.tot) * 100).toFixed(0) : 0}%</b>
            </button>
          );
        })}
      </div>

      {/* カテゴリ別 月次推移 */}
      <div className="card" style={{ padding: "12px 14px", marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>カテゴリ別売上 月次推移（{view.nm}）</div>
        <div style={{ overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 680, display: "block" }} onMouseLeave={() => setHover(null)}>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = PADT + plotH * (1 - t);
              return <g key={t}>
                <line x1={PADL} y1={y} x2={W - 10} y2={y} stroke="var(--line,#e8ebf0)" strokeWidth={1} />
                <text x={PADL - 5} y={y + 3} textAnchor="end" fontSize={9} fill="var(--muted,#9aa3b0)">{oku(chart.max * t)}</text>
              </g>;
            })}
            {chart.perM.map((col, idx) => {
              const x = PADL + idx * bw + bw * 0.16;
              const w = bw * 0.68;
              let yCur = PADT + plotH;
              const segs: React.ReactNode[] = [];
              col.parts.forEach((p) => {
                if (!p.v) return;
                const h = (p.v / chart.max) * plotH;
                yCur -= h;
                segs.push(<rect key={p.cat} x={x} y={yCur + 0.5} width={w} height={Math.max(0, h - 0.5)} fill={DP_CAT_COLOR[p.cat]} rx={1} />);
              });
              return (
                <g key={col.ym} onMouseEnter={() => setHover(idx)}>
                  {segs}
                  <rect x={PADL + idx * bw} y={PADT} width={bw} height={plotH} fill="transparent" />
                  {idx % 2 === 0 && <text x={x + w / 2} y={H - PADB + 12} textAnchor="middle" fontSize={8.5} fill={hover === idx ? "var(--ink,#1a2230)" : "var(--muted,#9aa3b0)"}>{fmtYm(col.ym)}</text>}
                </g>
              );
            })}
          </svg>
        </div>
        {hover !== null && chart.perM[hover] && (() => {
          const col = chart.perM[hover];
          const top = [...col.parts].filter((p) => p.v).sort((a, b) => b.v - a.v);
          return (
            <div style={{ marginTop: 8, padding: "8px 10px", background: "var(--surface2,#f5f7fa)", borderRadius: 8, fontSize: 12, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <b>{fmtYm(col.ym)}</b><span style={{ color: "var(--muted,#8a93a0)" }}>計 {yen(col.tot)}</span>
              {top.map((p) => <span key={p.cat} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: DP_CAT_COLOR[p.cat] }} />{DP_CAT_LAB[p.cat]} {yen(p.v)}</span>)}
            </div>
          );
        })()}
      </div>

      {/* 部門別ランキング（店舗選択時） */}
      {cd !== "all" && ranking.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "12px 14px", fontSize: 13, fontWeight: 700 }}>部門別 売上ランキング（{view.nm}・期間合計）</div>
          <div style={{ overflowX: "auto", maxHeight: "56vh" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "var(--surface2,#f5f7fa)", position: "sticky", top: 0 }}>
                  <th style={{ textAlign: "left", padding: "8px 12px" }}>部門</th>
                  <th style={{ textAlign: "left", padding: "8px 12px" }}>カテゴリ</th>
                  <th style={{ textAlign: "right", padding: "8px 12px" }}>期間売上</th>
                  <th style={{ textAlign: "right", padding: "8px 12px" }}>出数</th>
                  <th style={{ textAlign: "left", padding: "8px 12px" }}>月次推移</th>
                </tr>
              </thead>
              <tbody>
                {ranking.slice(0, 40).map((r) => {
                  const mmax = Math.max(1, ...r.trend);
                  return (
                    <tr key={r.name} style={{ borderTop: "1px solid var(--line,#eef1f5)" }}>
                      <td style={{ padding: "6px 12px", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</td>
                      <td style={{ padding: "6px 12px" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: DP_CAT_COLOR[r.cat] }} />{DP_CAT_LAB[r.cat]}</span></td>
                      <td style={{ padding: "6px 12px", textAlign: "right", fontWeight: 700 }}>{yen(r.amount)}</td>
                      <td style={{ padding: "6px 12px", textAlign: "right", color: "var(--muted,#5b6472)" }}>{Math.round(r.count).toLocaleString()}</td>
                      <td style={{ padding: "6px 12px" }}>
                        <svg width={Math.max(60, r.trend.length * 7)} height={22} style={{ display: "block" }}>
                          {r.trend.map((v, i) => { const h = v ? Math.max(1.5, (v / mmax) * 20) : 0; return <rect key={i} x={i * 7} y={20 - h} width={5.5} height={h} rx={1} fill={DP_CAT_COLOR[r.cat]} opacity={v ? 1 : 0} />; })}
                        </svg>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "8px 14px", fontSize: 11, color: "var(--muted,#8a93a0)" }}>上位40部門 · 月次推移は{fmtYm(yms[0])}〜{fmtYm(yms[yms.length - 1])}</div>
        </div>
      )}
      {cd === "all" && (
        <div className="card" style={{ padding: "12px 14px", fontSize: 12, color: "var(--muted,#5b6472)" }}>
          部門（商品分類）単位の明細は店舗を選ぶと表示されます。全社ビューはカテゴリ合算の推移です。
        </div>
      )}
    </div>
  );
}

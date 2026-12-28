"use client";
import { useEffect, useMemo, useState } from "react";
import {
  computeScorecard, composite, strengthWeak, SC_METRICS, SC_METRIC_BY, monthlyScoreMoM, monthlyScoreSeries,
  type ScMetricKey, type ScRow, type MoMEntry,
} from "@/lib/scorecard";
import { ABC_PERIOD_LABELS } from "@/lib/abcReal";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const ALL_KEYS = SC_METRICS.map((m) => m.key);

function useAppTheme() {
  const [t, setT] = useState<"ai-dark" | "ai">("ai-dark");
  useEffect(() => {
    const el = document.querySelector(".app"); if (!el) return;
    const read = () => setT(((el.getAttribute("data-apptheme") as "ai-dark" | "ai") || "ai-dark"));
    read(); const mo = new MutationObserver(read); mo.observe(el, { attributes: true, attributeFilter: ["data-apptheme"] });
    return () => mo.disconnect();
  }, []);
  return t;
}
// 偏差値セルの発散配色（弱=暖 / 50=中立 / 強=青）。CVDセーフ（赤青）。
const DIV: Record<"ai" | "ai-dark", { weak: number[]; mid: number[]; strong: number[] }> = {
  ai: { weak: [217, 103, 78], mid: [233, 237, 242], strong: [47, 127, 209] },
  "ai-dark": { weak: [198, 86, 62], mid: [38, 43, 51], strong: [63, 138, 224] },
};
// 塗りに対しWCAG AA(≥4.5)を満たす文字色を選ぶ（白/濃紺が通ればそれを優先）。
function wcagL(x: number[]): number {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]);
}
function cellText(rgb: number[]): string {
  const bg = wcagL(rgb);
  const cr = (tl: number) => { const hi = Math.max(bg, tl), lo = Math.min(bg, tl); return (hi + 0.05) / (lo + 0.05); };
  const cw = cr(1), cn = cr(wcagL([11, 30, 51])), cb = cr(0);
  if (cw >= 4.5 && cw >= cn) return "#fff";
  if (cn >= 4.5) return "#0b1e33";
  return cw >= cb ? "#fff" : "#000";
}
function devStyle(theme: "ai" | "ai-dark", dev: number): React.CSSProperties {
  const d = DIV[theme]; const t = Math.max(-1, Math.min(1, (dev - 50) / 15));
  const to = t < 0 ? d.weak : d.strong; const k = Math.abs(t);
  const rgb = [0, 1, 2].map((i) => Math.round(d.mid[i] + (to[i] - d.mid[i]) * k));
  return { background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`, color: cellText(rgb) };
}

type SortKey = "comp" | ScMetricKey;

export default function ScoreCard() {
  const theme = useAppTheme();
  const [included, setIncluded] = useState<Set<ScMetricKey>>(new Set(ALL_KEYS));
  const [sort, setSort] = useState<SortKey>("comp");
  const [iniOnly, setIniOnly] = useState(false);
  const [sel, setSel] = useState<string | null>(null);

  const all = useMemo(() => computeScorecard(), []);
  const mom = useMemo(() => monthlyScoreMoM(), []);
  const series = useMemo(() => monthlyScoreSeries(), []);
  const keys = useMemo(() => ALL_KEYS.filter((k) => included.has(k)), [included]);
  const toggle = (k: ScMetricKey) => setIncluded((p) => { const n = new Set(p); if (n.has(k)) { if (n.size > 1) n.delete(k); } else n.add(k); return n; });

  const scored = useMemo(() => {
    const base = iniOnly ? all.filter((r) => r.ini) : all;
    return base.map((r) => ({ r, comp: composite(r, keys) }));
  }, [all, keys, iniOnly]);

  const rows = useMemo(() => {
    const a = [...scored];
    if (sort === "comp") a.sort((x, y) => y.comp - x.comp);
    else a.sort((x, y) => y.r.dev[sort] - x.r.dev[sort]);
    return a;
  }, [scored, sort]);

  const selRow = useMemo(() => {
    if (sel) { const f = all.find((r) => r.cd === sel); if (f) return f; }
    return rows[0]?.r ?? null;
  }, [sel, all, rows]);
  const selComp = selRow ? composite(selRow, keys) : 50;
  const selSW = selRow ? strengthWeak(selRow, keys) : null;

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["順位", "店名", "イニシエート", "新店", "総合偏差値", ...SC_METRICS.map((m) => m.label + "偏差値"), ...SC_METRICS.map((m) => m.label + "実数")];
    const body = rows.map((x, i) => [i + 1, nm(x.r.name), x.r.ini ? "○" : "", x.r.disc ? "★" : "", x.comp.toFixed(1),
      ...SC_METRICS.map((m) => x.r.dev[m.key].toFixed(1)),
      ...SC_METRICS.map((m) => { const v = x.r.raw[m.key]; return v == null ? "" : m.key === "sales" || m.key === "tanka" ? Math.round(v) : v.toFixed(1); })]);
    downloadCsv(`全店スコアカード_${todayTag()}`, [head, ...body]);
  };

  const scoreCls = (d: number) => (d >= 60 ? "up" : d <= 42 ? "down" : "");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全店スコアカード</h2>
        <span className="sp">稼働{all.length}店・FW実データ／5指標を偏差値化（平均50）した総合スコアと強み・弱み。前年比は継続店で標準化、新店は中立扱い。</span>
      </div>

      {/* 選択店レーダー */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>
          <label className="abc-field"><span>店舗</span>
            <select value={selRow?.cd ?? ""} onChange={(e) => setSel(e.target.value || null)}>
              {[...all].sort((a, b) => composite(b, keys) - composite(a, keys)).map((r) => <option key={r.cd} value={r.cd}>{nm(r.name)}{r.ini ? "（ｲﾆｼｴｰﾄ）" : ""}</option>)}
            </select>
          </label>
          {selRow && <button className="exp-btn" style={{ alignSelf: "flex-end" }} onClick={() => open(selRow.cd)}><Icon name="Maximize2" size={12} />360°で詳しく</button>}
        </div>
        {selRow && <div className="sc-radar-wrap">
          <Radar row={selRow} keys={keys} theme={theme} />
          <div className="sc-radar-info">
            <div className="sc-bigscore">
              <div className="k">総合偏差値{selRow.ini ? "・ｲﾆｼｴｰﾄ" : ""}{selRow.disc ? "・★新店" : ""}</div>
              <div className={`v ${scoreCls(selComp)}`}>{selComp.toFixed(1)}</div>
              {mom[selRow.cd] && <div className="sc-mom-line">月次スコア前月比 <MoMArrow e={mom[selRow.cd]} /></div>}
            </div>
            {series[selRow.cd] && <div className="sc-trend"><span className="sc-trend-k">月次スコア推移（{ABC_PERIOD_LABELS[0]}〜{ABC_PERIOD_LABELS[ABC_PERIOD_LABELS.length - 1]}）</span><Spark data={series[selRow.cd]} big /></div>}
            <div className="sc-mlist">
              {SC_METRICS.map((m) => {
                const inc = included.has(m.key); const d = selRow.dev[m.key]; const neutral = m.cont && selRow.disc;
                const rv = selRow.raw[m.key];
                return (
                  <div key={m.key} className={`sc-mrow${inc ? "" : " off"}`}>
                    <span className="sc-mlab">{m.short}<small>{m.label.replace(/（.*）/, "")}</small></span>
                    <span className="sc-mbar"><i className="sc-mbar-z" /><i style={{ ...devStyle(theme, d), width: `${(d - 20) / 60 * 100}%` }} className="sc-mbar-f" /></span>
                    <span className="sc-mdev" style={{ color: neutral ? "var(--faint)" : undefined }}>{neutral ? "—" : d.toFixed(0)}</span>
                    <span className="sc-mraw">{rv == null ? "—" : m.fmt(rv)}</span>
                  </div>
                );
              })}
            </div>
            {selSW && <div className="sc-sw">
              <span className="sc-sw-i up">強み <b>{SC_METRIC_BY[selSW.best].short}</b>（{selRow.dev[selSW.best].toFixed(0)}）</span>
              <span className="sc-sw-i down">弱み <b>{SC_METRIC_BY[selSW.worst].short}</b>（{selRow.dev[selSW.worst].toFixed(0)}）</span>
            </div>}
          </div>
        </div>}
      </div>

      {/* ランキング表 */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <label className="abc-field"><span>並び替え</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="comp">総合偏差値</option>
              {SC_METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
          </label>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="sc-inc">総合に含める：{SC_METRICS.map((m) => (
            <label key={m.key} className={`sc-inc-chip${included.has(m.key) ? " on" : ""}`}><input type="checkbox" checked={included.has(m.key)} onChange={() => toggle(m.key)} />{m.short}</label>
          ))}</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
        </div>

        <div className="sc-table">
          <div className="sc-head">
            <span>#</span><span className="sc-h-nm">店舗</span><span className="sc-h-comp">総合</span><span className="sc-h-spark">月次推移</span>
            {SC_METRICS.map((m) => <span key={m.key} className={`sc-h-m${included.has(m.key) ? "" : " off"}`} title={m.label}>{m.short}</span>)}
            <span />
          </div>
          {rows.map((x, i) => (
            <button key={x.r.cd} className={`sc-row${selRow?.cd === x.r.cd ? " on" : ""}`} onClick={() => setSel(x.r.cd)}>
              <span className="sc-rank">{i + 1}</span>
              <span className="sc-nm">{x.r.ini ? "◆ " : ""}{nm(x.r.name)}{x.r.disc ? <em className="sc-new">★新</em> : null}</span>
              <span className={`sc-comp ${scoreCls(x.comp)}`}>{x.comp.toFixed(1)}<MoMArrow e={mom[x.r.cd]} /></span>
              <Spark data={series[x.r.cd]} />
              {SC_METRICS.map((m) => {
                const neutral = m.cont && x.r.disc;
                return <span key={m.key} className={`sc-cell${included.has(m.key) ? "" : " off"}`} style={neutral ? undefined : devStyle(theme, x.r.dev[m.key])} title={`${m.label}: ${neutral ? "新店のため中立" : x.r.dev[m.key].toFixed(1)}${x.r.raw[m.key] != null ? "（" + m.fmt(x.r.raw[m.key]!) + "）" : ""}`}>{neutral ? "—" : x.r.dev[m.key].toFixed(0)}</span>;
              })}
              <span className="sc-go" aria-hidden="true" onClick={(e) => { e.stopPropagation(); open(x.r.cd); }} title="360°ドロワー"><Icon name="Maximize2" size={13} /></span>
            </button>
          ))}
        </div>
        <div className="tr-note">※ 偏差値＝各指標を平均50・標準偏差10に標準化（20〜80にクランプ）。原価率は低いほど高評価（逆向き）。<b>前年比（成長・集客）は継続店で標準化</b>し、前年比が取得不能/160%超の<b>★新店・再開店は中立50扱い</b>（強み/弱み判定からも除外）。総合は選択中の指標の平均。青＝平均超、赤＝平均未満。クリックで上のレーダーに反映、360°アイコンでドロワー。<b>総合偏差値横の▲▼＝月次スコア前月比</b>（売上・収益性・単価の3指標をABC実データで月次偏差値化した11月vs10月差／イニシエート{Object.keys(mom).length}店のみ。前年比を含む5指標総合とは別物）。</div>
      </div>
    </div>
  );
}

function MoMArrow({ e }: { e?: MoMEntry }) {
  if (!e) return null;
  const up = e.delta >= 0.05, down = e.delta <= -0.05;
  const cls = up ? "up" : down ? "down" : "flat";
  const sym = up ? "▲" : down ? "▼" : "→";
  return <em className={`sc-mom ${cls}`} title={`月次スコア前月比：11月 ${e.cur.toFixed(1)} vs 10月 ${e.prev.toFixed(1)}`}>{sym}{Math.abs(e.delta).toFixed(1)}</em>;
}

function Spark({ data, big }: { data?: (number | null)[]; big?: boolean }) {
  if (!data) return <span className="sc-spark-empty">—</span>;
  const pts = data.map((v, i) => ({ i, v })).filter((p): p is { i: number; v: number } => p.v != null);
  if (pts.length < 2) return <span className="sc-spark-empty">—</span>;
  const W = 58, H = 20, P = 2.5;
  // 系列の最小〜最大に自動スケールして形を強調（50が範囲内なら基準線を表示）
  const vals = pts.map((p) => p.v);
  const dmin = Math.min(...vals), dmax = Math.max(...vals);
  const pad = (dmax - dmin) * 0.3 || 2;
  const lo = dmin - pad, hi = dmax + pad;
  const xs = (i: number) => P + (i / (data.length - 1)) * (W - 2 * P);
  const ys = (v: number) => P + (1 - (v - lo) / (hi - lo)) * (H - 2 * P);
  const d = pts.map((p, j) => `${j ? "L" : "M"}${xs(p.i).toFixed(1)} ${ys(p.v).toFixed(1)}`).join(" ");
  const first = pts[0], last = pts[pts.length - 1];
  const cls = last.v - first.v >= 0.3 ? "up" : last.v - first.v <= -0.3 ? "down" : "flat";
  const show50 = lo <= 50 && 50 <= hi;
  return (
    <svg className={`sc-spark${big ? " sc-spark-lg" : ""}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="月次スコア推移">
      {show50 && <line x1={P} y1={ys(50)} x2={W - P} y2={ys(50)} className="sc-spark-base" />}
      <path d={d} className={`sc-spark-l ${cls}`} fill="none" />
      <circle cx={xs(last.i)} cy={ys(last.v)} r={big ? 2.4 : 1.9} className={`sc-spark-dot ${cls}`} />
    </svg>
  );
}

function Radar({ row, keys, theme }: { row: ScRow; keys: ScMetricKey[]; theme: "ai" | "ai-dark" }) {
  const S = 260, cx = S / 2, cy = S / 2 + 6, R = 92;
  const mets = SC_METRICS;
  const n = mets.length;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const rOf = (dev: number) => ((Math.max(20, Math.min(80, dev)) - 20) / 60) * R;
  const pt = (i: number, r: number) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
  const rings = [20, 35, 50, 65, 80];
  const poly = (dev: (i: number) => number) => mets.map((_, i) => pt(i, rOf(dev(i))).map((v) => v.toFixed(1)).join(",")).join(" ");
  const grid = (r: number) => mets.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="sc-radar" role="img" aria-label={`${nm(row.name)}の偏差値レーダー`}>
      {rings.map((rv) => <polygon key={rv} points={grid(rOf(rv))} className={`sc-ring${rv === 50 ? " base" : ""}`} />)}
      {mets.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="sc-axis" />; })}
      <polygon points={poly((i) => row.dev[mets[i].key])} className="sc-area" />
      {mets.map((m, i) => {
        const neutral = m.cont && row.disc; const d = row.dev[m.key];
        const [x, y] = pt(i, rOf(d)); const [lx, ly] = pt(i, R + 16);
        return <g key={m.key}>
          {!neutral && <circle cx={x} cy={y} r={3.2} className="sc-dot" />}
          <text x={lx} y={ly} className="sc-axlab" textAnchor={Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end"} dominantBaseline="middle">{m.short}</text>
        </g>;
      })}
    </svg>
  );
}

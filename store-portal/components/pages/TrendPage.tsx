"use client";
import { useEffect, useMemo, useState } from "react";
import { ABC_REAL, ABC_STORES, ABC_PERIOD_LABELS } from "@/lib/abcReal";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import PREV2025 from "@/lib/abcReal2025.json";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + Math.round(n).toLocaleString();
const NM = ABC_PERIOD_LABELS.length; // 11

function useMobile() {
  const [m, setM] = useState(false);
  useEffect(() => { const mq = window.matchMedia("(max-width: 700px)"); const on = () => setM(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  return m;
}
function niceNum(range: number, round: boolean) { const exp = Math.floor(Math.log10(range || 1)); const f = range / 10 ** exp; const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10); return nf * 10 ** exp; }
function ticksOf(lo: number, hi: number, n = 5) { const step = niceNum(niceNum(hi - lo, false) / (n - 1), true); const out: number[] = []; for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(6)); return out; }

type MRow = { m: number; sales: number; kyaku: number; cost: number | null; tanka: number | null };
type CatYear = Record<string, { month: number; uriage: number; kyakusu: number; genkaritsu: number }[]>;
// カテゴリ横断の月次集計（1店分）
function monthlyFrom(sy: CatYear | undefined): MRow[] {
  const rows: MRow[] = [];
  for (let m = 1; m <= NM; m++) {
    let u = 0, k = 0, cost = 0;
    if (sy) for (const key of Object.keys(sy)) {
      const r = sy[key].find((x) => x.month === m);
      if (r && r.uriage > 0) { u += r.uriage; k += r.kyakusu; cost += r.uriage * (r.genkaritsu / 100); }
    }
    rows.push({ m, sales: u, kyaku: k, cost: u > 0 ? (cost / u) * 100 : null, tanka: k > 0 ? u / k : null });
  }
  return rows;
}
// 当年（2026）
const SERIES: Record<string, MRow[]> = {};
for (const name of ABC_STORES) SERIES[name] = monthlyFrom(ABC_REAL[name] as unknown as CatYear);
// 前年（2025・部門別/丼込み）。店名→cat配列。
const normNm = (s: string) => s.replace(/[\s　]/g, "");
const PREV_STORES = (PREV2025 as { stores: Record<string, CatYear> }).stores;
const PREV_BY_NORM: Record<string, CatYear> = Object.fromEntries(Object.entries(PREV_STORES).map(([k, v]) => [normNm(k), v]));
const PREV_SERIES: Record<string, MRow[]> = {};
for (const name of ABC_STORES) PREV_SERIES[name] = monthlyFrom(PREV_BY_NORM[normNm(name)]);
const prevHasData = (name: string) => PREV_SERIES[name]?.some((r) => r.sales > 0);

type MetricKey = "sales" | "kyaku" | "cost" | "tanka";
const METS: { key: MetricKey; label: string; get: (d: MRow) => number | null; fmt: (v: number) => string; tick: (v: number) => string; better: "high" | "low" }[] = [
  { key: "sales", label: "売上（税抜）", get: (d) => d.sales, fmt: man, tick: (v) => Math.round(v / 1e4).toLocaleString() + "万", better: "high" },
  { key: "kyaku", label: "客数", get: (d) => d.kyaku, fmt: (v) => v.toLocaleString() + "人", tick: (v) => Math.round(v / 1e3).toLocaleString() + "千", better: "high" },
  { key: "cost", label: "原価率", get: (d) => d.cost, fmt: (v) => v.toFixed(1) + "%", tick: (v) => v.toFixed(0) + "%", better: "low" },
  { key: "tanka", label: "客単価", get: (d) => d.tanka, fmt: yen, tick: (v) => "¥" + Math.round(v).toLocaleString(), better: "high" },
];
const MET = Object.fromEntries(METS.map((m) => [m.key, m])) as Record<MetricKey, (typeof METS)[number]>;

const avg = (a: (number | null)[]) => { const v = a.filter((x): x is number => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

const MAX_SERIES = 6;

export default function TrendPage() {
  const mobile = useMobile();
  const [stores, setStores] = useState<string[]>([ABC_STORES[0]]);
  const [metric, setMetric] = useState<MetricKey>("sales");
  const [hover, setHover] = useState<number | null>(null);
  const [showPrev, setShowPrev] = useState(true);
  const multi = stores.length > 1;
  const addStore = (s: string) => setStores((p) => (p.includes(s) || p.length >= MAX_SERIES ? p : [...p, s]));
  const removeStore = (s: string) => setStores((p) => (p.length <= 1 ? p : p.filter((x) => x !== s)));

  // 悪化検知：直近3ヶ月(9-11月) vs 前3ヶ月(6-8月)
  const worsened = useMemo(() => {
    type W = { store: string; key: MetricKey; label: string; deltaText: string; sev: number; tier: "crit" | "warn" };
    const out: W[] = [];
    for (const name of ABC_STORES) {
      const s = SERIES[name]; if (!s) continue;
      const recent = (f: (d: MRow) => number | null) => avg(s.slice(8, 11).map(f));
      const base = (f: (d: MRow) => number | null) => avg(s.slice(5, 8).map(f));
      // 売上・客数（下落＝悪化）
      for (const key of ["sales", "kyaku", "tanka"] as MetricKey[]) {
        const g = MET[key].get; const r = recent(g), b = base(g);
        if (r != null && b != null && b > 0) { const chg = ((r - b) / b) * 100; if (chg <= -3) out.push({ store: name, key, label: MET[key].label, deltaText: `${chg.toFixed(1)}%`, sev: -chg, tier: chg <= -8 ? "crit" : "warn" }); }
      }
      // 原価率（上昇＝悪化・ポイント差）
      const rc = recent((d) => d.cost), bc = base((d) => d.cost);
      if (rc != null && bc != null) { const diff = rc - bc; if (diff >= 0.8) out.push({ store: name, key: "cost", label: "原価率", deltaText: `+${diff.toFixed(1)}pt`, sev: diff * 3, tier: diff >= 2 ? "crit" : "warn" }); }
    }
    return out.sort((a, b) => b.sev - a.sev).slice(0, 10);
  }, []);

  const mdef = MET[metric];
  const good = (chg: number) => mdef.better === "high" ? chg >= 0 : chg <= 0;
  const series = stores.map((name, idx) => ({ name, idx, data: SERIES[name] ?? [], vals: (SERIES[name] ?? []).map((d) => mdef.get(d)) }));

  // 前年（2025）重ね表示は単店時のみ
  const prevShown = !multi && showPrev && prevHasData(stores[0]);
  const prevData0 = prevShown ? (PREV_SERIES[stores[0]] ?? []) : [];
  const prevVals0 = prevData0.map((d) => mdef.get(d));

  // 単店サマリー（1店選択時のみ表示）
  const vals0 = series[0]?.vals ?? [];
  const latest = vals0[NM - 1], prev = vals0[NM - 2];
  // 前年比（最新月 11月 vs 前年11月）
  const prevLatest = prevVals0[NM - 1];
  const yoyText = latest != null && prevLatest != null && prevLatest !== 0
    ? (metric === "cost" ? `${(latest - prevLatest >= 0 ? "+" : "") + (latest - prevLatest).toFixed(1)}pt` : `${((latest / prevLatest) * 100).toFixed(0)}%`)
    : "—";
  const yoyGood = latest != null && prevLatest != null ? good(metric === "cost" ? latest - prevLatest : latest - prevLatest) : true;
  const periodAvg = avg(vals0);
  const recent3 = avg(vals0.slice(8, 11)), base3 = avg(vals0.slice(5, 8));
  const momText = latest != null && prev != null && prev !== 0 ? `${((latest - prev) / prev * 100).toFixed(1)}%` : "—";
  const trendText = recent3 != null && base3 != null && base3 !== 0 ? (metric === "cost" ? `${(recent3 - base3 >= 0 ? "+" : "") + (recent3 - base3).toFixed(1)}pt` : `${((recent3 - base3) / base3 * 100).toFixed(1)}%`) : "—";
  const momGood = latest != null && prev != null ? good(latest - prev) : true;

  // SVG
  const W = mobile ? 480 : 920, H = mobile ? 360 : 340, M = mobile ? { t: 18, r: 18, b: 40, l: 54 } : { t: 20, r: 24, b: 40, l: 64 };
  const PW = W - M.l - M.r, PH = H - M.t - M.b;
  const allNums = [...series.flatMap((s) => s.vals), ...(prevShown ? prevVals0 : [])].filter((v): v is number => v != null);
  const dmin = allNums.length ? Math.min(...allNums) : 0, dmax = allNums.length ? Math.max(...allNums) : 1;
  const pad = (dmax - dmin) * 0.12 || 1;
  let lo = dmin - pad; const hi = dmax + pad; if (dmin >= 0) lo = Math.max(0, lo);
  const tk = ticksOf(lo, hi, mobile ? 4 : 5);
  const domLo = Math.min(tk[0], lo), domHi = Math.max(tk[tk.length - 1], hi);
  const x = (i: number) => M.l + (NM === 1 ? 0.5 : i / (NM - 1)) * PW;
  const y = (v: number) => M.t + (1 - (v - domLo) / (domHi - domLo)) * PH;
  const sPaths = series.map((s) => { const p = s.data.map((d, i) => ({ i, v: mdef.get(d) })).filter((q): q is { i: number; v: number } => q.v != null); return { ...s, pts: p, path: p.map((q, j) => `${j ? "L" : "M"}${x(q.i).toFixed(1)} ${y(q.v).toFixed(1)}`).join(" ") }; });
  const prevPts = prevShown ? prevData0.map((d, i) => ({ i, v: mdef.get(d) })).filter((q): q is { i: number; v: number } => q.v != null) : [];
  const prevPath = prevPts.map((q, j) => `${j ? "L" : "M"}${x(q.i).toFixed(1)} ${y(q.v).toFixed(1)}`).join(" ");
  const avgY = !multi && periodAvg != null ? y(periodAvg) : null;

  const exportCsv = () => {
    const incPrev = !multi && prevHasData(stores[0]);
    const head = ["月", ...stores.map((s) => `${s.replace(/[\s　]/g, " ")}（${mdef.label}）`), ...(incPrev ? [`${stores[0].replace(/[\s　]/g, " ")}（前年${ABC_PREV_YEAR}・${mdef.label}）`] : [])];
    const body = ABC_PERIOD_LABELS.map((lab, i) => [lab, ...series.map((s) => { const v = mdef.get(s.data[i]); return v == null ? "" : metric === "cost" ? v.toFixed(1) : Math.round(v); }),
      ...(incPrev ? [(() => { const v = mdef.get((PREV_SERIES[stores[0]] ?? [])[i]); return v == null ? "" : metric === "cost" ? v.toFixed(1) : Math.round(v); })()] : [])]);
    downloadCsv(`店舗トレンド_${mdef.label}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗トレンド</h2>
        <span className="sp">イニシエート全{ABC_STORES.length}店の月次推移（1〜11月・FW実データ・税抜）と悪化検知</span>
      </div>

      {/* 悪化検知 */}
      <div className="card tr-alert">
        <div className="tr-alert-h">⚠️ 直近で悪化した店・指標（9〜11月 vs 6〜8月）</div>
        {worsened.length ? (
          <div className="tr-alert-grid">
            {worsened.map((w, i) => (
              <button key={i} className={`tr-alert-item tr-${w.tier}`} onClick={() => { setStores([w.store]); setMetric(w.key); }}>
                <span className="tr-ai-dot" />
                <span className="tr-ai-l">{w.store.replace(/[\s　]/g, " ")}<small>{w.label}</small></span>
                <span className="tr-ai-v">{w.deltaText}</span>
              </button>
            ))}
          </div>
        ) : <div className="muted" style={{ fontSize: 12 }}>直近で明確に悪化した指標はありません。</div>}
      </div>

      {/* 推移チャート */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>
          <label className="abc-field"><span>指標</span>
            <select value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>{METS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
          </label>
          <div className="abc-field" style={{ flex: 1, minWidth: 220 }}><span>店舗（最大{MAX_SERIES}店まで重ね表示）</span>
            <div className="tr-pick">
              {stores.map((s, i) => (
                <span key={s} className={`tr-chip tr-s${i}`}><i className="tr-chip-dot" />{s.replace(/[\s　]/g, " ")}{stores.length > 1 && <button onClick={() => removeStore(s)} aria-label="外す">×</button>}</span>
              ))}
              {stores.length < MAX_SERIES && (
                <select className="tr-add" aria-label="店舗を追加" value="" onChange={(e) => { if (e.target.value) addStore(e.target.value); }}>
                  <option value="">＋店舗を追加</option>
                  {ABC_STORES.filter((s) => !stores.includes(s)).map((s) => <option key={s} value={s}>{s.replace(/[\s　]/g, " ")}</option>)}
                </select>
              )}
            </div>
          </div>
          <span className="exp-bar" style={{ marginLeft: "auto", alignSelf: "flex-end", gap: 10, display: "flex", alignItems: "center" }}>
            {!multi && prevHasData(stores[0]) && <label className="yb-toggle" style={{ fontSize: 12 }}><input type="checkbox" checked={showPrev} onChange={(e) => setShowPrev(e.target.checked)} />前年({ABC_PREV_YEAR})を重ねる</label>}
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          </span>
        </div>

        {!multi ? (
          <div className="tr-stats">
            <div className="tr-stat"><div className="k">最新（11月）</div><div className="v">{latest != null ? mdef.fmt(latest) : "—"}</div></div>
            <div className="tr-stat"><div className="k">前月比</div><div className="v" style={{ color: latest != null && prev != null ? (momGood ? "var(--ok)" : "var(--crit)") : undefined }}>{momText}</div></div>
            <div className="tr-stat"><div className="k">期間平均</div><div className="v">{periodAvg != null ? mdef.fmt(periodAvg) : "—"}</div></div>
            <div className="tr-stat"><div className="k">直近3ヶ月 vs 前3ヶ月</div><div className="v" style={{ color: recent3 != null && base3 != null ? (good(recent3 - base3) ? "var(--ok)" : "var(--crit)") : undefined }}>{trendText}</div></div>
            <div className="tr-stat"><div className="k">前年比（11月・{ABC_PREV_YEAR}年）</div><div className="v" style={{ color: prevLatest != null && latest != null ? (yoyGood ? "var(--ok)" : "var(--crit)") : undefined }}>{prevLatest != null ? yoyText : "前年—"}</div></div>
          </div>
        ) : (
          <div className="tr-legend">
            {sPaths.map((s) => <span key={s.name} className={`tr-leg tr-s${s.idx}`}><i className="tr-chip-dot" />{s.name.replace(/[\s　]/g, " ")}{s.pts.length ? `：${mdef.fmt(s.pts[s.pts.length - 1].v)}` : ""}</span>)}
          </div>
        )}

        <div className="tr-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} className={`tr-svg${mobile ? " tr-m" : ""}`} role="img" aria-label={`${mdef.label}の月次推移（${stores.length}店）`}>
            {tk.filter((t) => y(t) >= M.t - 1 && y(t) <= M.t + PH + 1).map((t) => <line key={"g" + t} x1={M.l} y1={y(t)} x2={M.l + PW} y2={y(t)} className="tr-grid" />)}
            {tk.filter((t) => y(t) >= M.t - 1 && y(t) <= M.t + PH + 1).map((t) => <text key={"t" + t} x={M.l - 8} y={y(t) + 4} className="tr-tick" textAnchor="end">{mdef.tick(t)}</text>)}
            {ABC_PERIOD_LABELS.map((lab, i) => (i % (mobile ? 2 : 1) === 0 ? <text key={"x" + i} x={x(i)} y={M.t + PH + 20} className="tr-tick" textAnchor="middle">{lab}</text> : null))}
            {avgY != null && <><line x1={M.l} y1={avgY} x2={M.l + PW} y2={avgY} className="tr-avg" /><text x={M.l + PW} y={avgY - 4} className="tr-avg-l" textAnchor="end">平均</text></>}
            {hover != null && <line x1={x(hover)} y1={M.t} x2={x(hover)} y2={M.t + PH} className="tr-cross" />}
            {prevShown && prevPts.length > 0 && <>
              <path d={prevPath} className="tr-line-prev" fill="none" />
              {prevPts.map((p) => <circle key={"pv" + p.i} cx={x(p.i)} cy={y(p.v)} r={hover === p.i ? 3.5 : 2.4} className="tr-pt-prev" />)}
              {(() => { const last = prevPts[prevPts.length - 1]; return <text x={x(last.i)} y={y(last.v) + 14} className="tr-prev-lbl" textAnchor="end">{ABC_PREV_YEAR}年</text>; })()}
            </>}
            {sPaths.map((s) => <path key={"p" + s.name} d={s.path} className={`tr-line tr-s${s.idx}`} fill="none" />)}
            {sPaths.map((s) => s.pts.map((p) => <circle key={s.name + p.i} cx={x(p.i)} cy={y(p.v)} r={hover === p.i ? 4.5 : 3} className={`tr-pt tr-s${s.idx}`} />))}
            {!multi && sPaths[0]?.pts.length > 0 && (() => { const last = sPaths[0].pts[sPaths[0].pts.length - 1]; return <text x={x(last.i)} y={y(last.v) - 9} className="tr-lastlabel" textAnchor="end">{mdef.fmt(last.v)}</text>; })()}
            {ABC_PERIOD_LABELS.map((_, i) => <rect key={"h" + i} x={x(i) - PW / (NM - 1) / 2} y={M.t} width={PW / (NM - 1)} height={PH} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />)}
          </svg>
          {hover != null && (
            <div className="tr-tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${M.t / H * 100}%` }}>
              <div className="tr-tip-h">{ABC_PERIOD_LABELS[hover]}</div>
              {sPaths.map((s) => { const v = mdef.get(s.data[hover]); return <div key={s.name} className="tr-tip-row"><i className={`tr-chip-dot tr-s${s.idx}`} />{multi && <span className="tr-tip-nm">{s.name.replace(/[\s　]/g, " ")}</span>}<b>{v != null ? mdef.fmt(v) : "—"}</b></div>; })}
              {prevShown && (() => { const pv = mdef.get(prevData0[hover]); const cv = mdef.get(prevData0[hover]) != null ? vals0[hover] : null; const yo = cv != null && pv != null && pv !== 0 ? (metric === "cost" ? `${(cv - pv >= 0 ? "+" : "") + (cv - pv).toFixed(1)}pt` : ` ${((cv / pv) * 100).toFixed(0)}%`) : ""; return <div className="tr-tip-row tr-tip-prev"><i className="tr-chip-dot tr-prev-dot" /><span className="tr-tip-nm">{ABC_PREV_YEAR}年</span><b>{pv != null ? mdef.fmt(pv) : "—"}{yo && <span className="tr-tip-yoy">（前年比{yo}）</span>}</b></div>; })()}
            </div>
          )}
        </div>
        <div className="tr-note">※ ABC実データ（税抜・部門別／丼込み）を店単位に月次集計。原価率は売上加重平均。12月は未到来のため対象外。複数店は同一指標で重ね比較。<b>前年（{ABC_PREV_YEAR}年）</b>は単店選択時に破線で重ね、前年比を最新月サマリーとホバーで表示（{ABC_PREV_YEAR}年実績のない店は非表示）。</div>
      </div>
    </div>
  );
}

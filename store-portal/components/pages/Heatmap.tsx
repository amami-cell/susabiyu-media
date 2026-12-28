"use client";
import { useEffect, useMemo, useState } from "react";
import {
  WD, WJ, DOW_STORES, DOW_METRICS, type DowMetric, groupDowSummary, DOW_PERIOD, DOW_PREV_PERIOD, hasDowPrev, dowYoy,
  BAND_STORES, BAND_KEYS, BAND_LAB, BAND_PERIOD, buildSuggestions,
} from "@/lib/dowHeat";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const yoyTxt = (p: number | null) => (p == null ? "—" : `${p.toFixed(0)}%`);

// テーマ検知（.app[data-apptheme]）
function useAppTheme() {
  const [t, setT] = useState<"ai-dark" | "ai">("ai-dark");
  useEffect(() => {
    const el = document.querySelector(".app");
    if (!el) return;
    const read = () => setT(((el.getAttribute("data-apptheme") as "ai-dark" | "ai") || "ai-dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, { attributes: true, attributeFilter: ["data-apptheme"] });
    return () => mo.disconnect();
  }, []);
  return t;
}
// 青シーケンシャル端点（テーマ別）。p=0→近ゼロ（サーフェスに退く）, p=1→最大。
const RAMP: Record<"ai" | "ai-dark", { lo: number[]; hi: number[] }> = {
  ai: { lo: [233, 242, 254], hi: [21, 87, 159] },        // #e9f2fe → #15579f
  "ai-dark": { lo: [34, 44, 60], hi: [122, 179, 244] },  // #222c3c → #7ab3f4
};
function cellStyle(theme: "ai" | "ai-dark", p: number): React.CSSProperties {
  const r = RAMP[theme];
  const cl = Math.max(0, Math.min(1, p));
  const rgb = [0, 1, 2].map((i) => Math.round(r.lo[i] + (r.hi[i] - r.lo[i]) * cl));
  return { background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`, color: cellText(rgb) };
}
// セル塗りに対しWCAG AA(≥4.5)を満たす文字色を選ぶ。白/濃紺が通ればそれを優先し、
// どちらも届かない中間色のみ白/黒の高い方にフォールバック（必ず≥4.5）。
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

type DowMode = "index" | "real";
type Tip = { x: number; y: number; html: string } | null;

export default function Heatmap() {
  const theme = useAppTheme();
  const [metric, setMetric] = useState<DowMetric>("sales");
  const [mode, setMode] = useState<DowMode>("index");
  const [iniOnly, setIniOnly] = useState(false);
  const [tip, setTip] = useState<Tip>(null);

  const mdef = DOW_METRICS.find((m) => m.key === metric)!;
  const stores = useMemo(() => (iniOnly ? DOW_STORES.filter((s) => s.ini) : DOW_STORES), [iniOnly]);
  const bandStores = useMemo(() => (iniOnly ? BAND_STORES.filter((s) => s.ini) : BAND_STORES), [iniOnly]);
  const grp = useMemo(() => groupDowSummary(), []);
  const sugg = useMemo(() => buildSuggestions().filter((s) => (iniOnly ? s.ini : true) && s.ratio <= 0.85).slice(0, 12), [iniOnly]);

  const getVal = (st: (typeof DOW_STORES)[number], w: string) => st.byDow[w][metric];
  const globalExtent = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (const st of stores) for (const w of WD) { const v = getVal(st, w); if (v < lo) lo = v; if (v > hi) hi = v; }
    return [lo, hi] as const;
  }, [stores, metric]);

  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const pForDow = (st: (typeof DOW_STORES)[number], w: string) => {
    const v = getVal(st, w);
    if (mode === "real") { const [lo, hi] = globalExtent; return hi > lo ? (v - lo) / (hi - lo) : 0.5; }
    const vals = WD.map((d) => getVal(st, d)); const lo = Math.min(...vals), hi = Math.max(...vals);
    return hi > lo ? (v - lo) / (hi - lo) : 0.5;
  };

  const exportDow = () => {
    const head = ["店名", "イニシエート", "指標", ...WD.map((w) => WJ[w]), ...WD.map((w) => WJ[w] + "前年比%"), "最弱", "最強", "期間"];
    const body = stores.map((st) => [nm(st.nm), st.ini ? "○" : "", mdef.label, ...WD.map((w) => Math.round(getVal(st, w))),
      ...WD.map((w) => { const yv = st.byDowPrev ? dowYoy(getVal(st, w), st.byDowPrev[w][metric]) : null; return yv != null ? yv.toFixed(0) : ""; }), WJ[st.worst], WJ[st.best], DOW_PERIOD]);
    downloadCsv(`稼働ヒートマップ_曜日_${mdef.label}_${todayTag()}`, [head, ...body]);
  };
  const exportBand = () => {
    const head = ["店名", "イニシエート", ...BAND_KEYS.map((b) => BAND_LAB[b] + "客数"), ...BAND_KEYS.map((b) => BAND_LAB[b] + "シェア%"), ...BAND_KEYS.map((b) => BAND_LAB[b] + "前年差pt")];
    const body = bandStores.map((s) => [nm(s.nm), s.ini ? "○" : "", ...BAND_KEYS.map((b) => s.count[b]), ...BAND_KEYS.map((b) => s.share[b].toFixed(1)),
      ...BAND_KEYS.map((b) => s.sharePrev ? (s.share[b] - s.sharePrev[b]).toFixed(1) : "")]);
    downloadCsv(`稼働ヒートマップ_時間帯_${todayTag()}`, [head, ...body]);
  };

  const gmax = Math.max(...grp.bars.map((b) => b.sales));

  return (
    <div className="pg" onScroll={() => tip && setTip(null)}>
      <div className="page-head">
        <h2>稼働ヒートマップ（時間帯・曜日）</h2>
        <span className="sp">イニシエート全{DOW_STORES.length}店・FW実データ／曜日別の売上パターンと時間帯別の出数構成から「弱い曜日・薄い時間帯」を発見</span>
      </div>

      {/* 全社サマリー */}
      <div className="card hm-sum">
        <div className="hm-sum-h">🗓️ 全社の曜日プロファイル（1日平均売上）</div>
        <div className="hm-sum-grid">
          <div className="hm-sum-bars">
            {grp.bars.map((b) => (
              <div key={b.w} className={`hm-gbar${b.w === grp.weakest.w ? " weak" : ""}${b.w === grp.strongest.w ? " strong" : ""}`} title={b.yoy != null ? `${b.jp}曜 1日平均売上 前年比 ${yoyTxt(b.yoy)}（${DOW_PREV_PERIOD}）` : undefined}>
                <div className="hm-gbar-track"><i style={{ height: `${(b.sales / gmax) * 100}%` }} /></div>
                <span className="hm-gbar-x">{b.jp}</span>
                {b.yoy != null && <span className={`hm-gbar-yoy ${b.yoy >= 103 ? "fc-up" : b.yoy <= 97 ? "fc-down" : ""}`}>{b.yoy.toFixed(0)}%</span>}
              </div>
            ))}
          </div>
          <div className="hm-sum-read">
            <div className="hm-sum-kv"><span>最弱</span><b className="down">{grp.weakest.jp}曜</b>{yen(grp.weakest.sales)}/日</div>
            <div className="hm-sum-kv"><span>最強</span><b className="up">{grp.strongest.jp}曜</b>{yen(grp.strongest.sales)}/日</div>
            <p>全社では<b>{grp.weakest.jp}曜が最弱</b>（{grp.strongest.jp}曜比 {Math.round(grp.weakest.sales / grp.strongest.sales * 100)}%）。平日の落ち込みが大きい店は<b>曜日限定クーポン・予約導線</b>が打ち所。下のヒートマップで店別の弱い曜日を特定できます。</p>
          </div>
        </div>
      </div>

      {/* 店舗×曜日 ヒートマップ */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <label className="abc-field"><span>指標</span>
            <select value={metric} onChange={(e) => setMetric(e.target.value as DowMetric)}>{DOW_METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
          </label>
          <div className="hm-seg">
            <button className={mode === "index" ? "on" : ""} onClick={() => setMode("index")}>店内指数</button>
            <button className={mode === "real" ? "on" : ""} onClick={() => setMode("real")}>実額</button>
          </div>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />主要店のみ</label>
          <span className="hm-scale"><i>低</i><span className="hm-scale-bar" data-theme={theme} /><i>高</i></span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportDow}><Icon name="Download" size={12} />CSV</button></span>
        </div>

        <div className="hm-scroll">
          <div className="hm-grid" style={{ ["--cols" as string]: WD.length }}>
            <div className="hm-corner" />
            {WD.map((w) => <div key={w} className="hm-colh">{WJ[w]}</div>)}
            {stores.map((st) => {
              const vals = WD.map((w) => getVal(st, w));
              const minI = vals.indexOf(Math.min(...vals));
              return (
                <HmRow key={st.cd} name={nm(st.nm)} ini={st.ini} onName={() => open(st.cd)}>
                  {WD.map((w, i) => {
                    const v = getVal(st, w);
                    return (
                      <div key={w} className={`hm-cell${i === minI ? " weak" : ""}`} style={cellStyle(theme, pForDow(st, w))}
                        onMouseEnter={(e) => { const pv = st.byDowPrev ? st.byDowPrev[w][metric] : null; const yv = dowYoy(v, pv); setTip({ x: e.clientX, y: e.clientY, html: `${nm(st.nm)}｜${WJ[w]}曜\n${mdef.label}: ${mdef.fmt(v)}\n売上 ${yen(st.byDow[w].sales)}・客数 ${Math.round(st.byDow[w].kyaku)}人・客単価 ${yen(st.byDow[w].tanka)}${yv != null ? `\n前年比: ${yoyTxt(yv)}（${DOW_PREV_PERIOD}）` : ""}` }); }}
                        onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))}
                        onMouseLeave={() => setTip(null)}
                        onClick={() => open(st.cd)}>
                        {mdef.cell(v)}
                      </div>
                    );
                  })}
                </HmRow>
              );
            })}
          </div>
        </div>
        <div className="tr-note">※ 曜日別「1日当たり平均」（{DOW_PERIOD}・fn27実測を暦日数で割った1日平均）。<b>店内指数</b>＝各店の最弱曜日=低・最強曜日=高で正規化（規模差を除いて強弱を比較）。白枠セル＝その店の最弱曜日。セルのホバーに<b>前年比</b>（{DOW_PREV_PERIOD}比）を表示。</div>
      </div>

      {/* 店舗×時間帯 ヒートマップ */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap" }}>
          <div style={{ fontWeight: 700, fontSize: 13 }}>⏰ 時間帯別の出数構成（シェア）</div>
          <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportBand}><Icon name="Download" size={12} />CSV</button></span>
        </div>
        <div className="hm-scroll">
          <div className="hm-grid" style={{ ["--cols" as string]: BAND_KEYS.length }}>
            <div className="hm-corner" />
            {BAND_KEYS.map((b) => <div key={b} className="hm-colh">{BAND_LAB[b]}</div>)}
            {bandStores.map((s) => {
              const shares = BAND_KEYS.map((b) => s.share[b]);
              const rmax = Math.max(...shares, 1);
              return (
                <HmRow key={s.cd} name={nm(s.nm)} ini={s.ini} onName={() => open(s.cd)}>
                  {BAND_KEYS.map((b) => (
                    <div key={b} className="hm-cell" style={cellStyle(theme, s.share[b] / rmax)}
                      onMouseEnter={(e) => { const pd = s.sharePrev ? s.share[b] - s.sharePrev[b] : null; setTip({ x: e.clientX, y: e.clientY, html: `${nm(s.nm)}｜${BAND_LAB[b]}\n客数シェア ${s.share[b].toFixed(1)}%\n客数 ${s.count[b].toLocaleString()}人${pd != null ? `\n前年差 ${pd >= 0 ? "+" : ""}${pd.toFixed(1)}pt（${DOW_PREV_PERIOD}）` : ""}` }); }}
                      onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))}
                      onMouseLeave={() => setTip(null)}
                      onClick={() => open(s.cd)}>
                      {s.share[b] >= 0.5 ? s.share[b].toFixed(0) + "%" : "—"}
                    </div>
                  ))}
                </HmRow>
              );
            })}
          </div>
        </div>
        <div className="tr-note">※ 時間帯別の<b>客数</b>構成（{BAND_PERIOD}）。各店の最多帯=濃、薄い帯=淡で正規化。ランチ11-16時／ディナー17-22時／深夜23-10時。深夜0%＝その帯は非営業の可能性。セルのホバーに<b>前年差（pt）</b>（{DOW_PREV_PERIOD}比）を表示。</div>
      </div>

      {/* 打ち所サジェスト */}
      <div className="card">
        <div className="hm-sum-h" style={{ marginBottom: 10 }}>🎯 打ち所サジェスト（弱い曜日が顕著な店）</div>
        {sugg.length ? (
          <div className="hm-sugg">
            {sugg.map((s) => (
              <button key={s.cd} className="hm-sugg-item" onClick={() => open(s.cd)}>
                <span className="hm-sugg-nm">{s.ini ? "◆ " : ""}{nm(s.nm)}</span>
                <span className="hm-sugg-body">
                  <b className="down">{s.worstJp}曜が弱い</b>（店平均比 {Math.round(s.ratio * 100)}%・{yen(s.worstSales)}/日）→ <b>{s.worstJp}曜限定クーポン／予約導線</b>
                  {s.thinBand && <em>｜{BAND_LAB[s.thinBand]}が薄い（{s.thinShare.toFixed(0)}%）→ 同帯の販促余地</em>}
                </span>
                <Icon name="Maximize2" size={13} />
              </button>
            ))}
          </div>
        ) : <div className="muted" style={{ fontSize: 12 }}>店平均比85%以下の明確な弱い曜日はありません。</div>}
        <div className="tr-note">※ 「弱い曜日」＝その店の曜日別1日平均売上が店平均を大きく下回る曜日（店平均比85%以下を表示）。クリックで店舗360°ドロワー。時間帯×曜日のクロス実数は現状データに無いため、曜日（売上）と時間帯（出数）を別軸で提示しています。</div>
      </div>

      {tip && <div className="hm-tip" style={{ left: tip.x + 14, top: tip.y + 14 }}>{tip.html.split("\n").map((l, i) => <div key={i} className={i === 0 ? "hm-tip-h" : ""}>{l}</div>)}</div>}
    </div>
  );
}

function HmRow({ name, ini, onName, children }: { name: string; ini: boolean; onName: () => void; children: React.ReactNode }) {
  return (
    <>
      <button className="hm-rowh" onClick={onName} title="360°ドロワーを開く">{ini && <i className="hm-ini" />}<span>{name}</span></button>
      {children}
    </>
  );
}

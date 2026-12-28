"use client";
import { useEffect, useMemo, useState } from "react";
import {
  DT_STORES, DT_YEARS, WEEKS, activeHours, cell, weekTotal, hourTotal,
  metricVal, weakSlots, prevYearOf, HLABEL, type Metric, type Cell,
  hasPrevDt, prevWeekTotal, prevGrand, dtYoy, DT_PREV_PERIOD,
} from "@/lib/dowtime";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

function useAppTheme() {
  const [t, setT] = useState<"ai" | "ai-dark">("ai-dark");
  useEffect(() => {
    const read = () => { const v = document.querySelector(".app")?.getAttribute("data-apptheme"); setT(v === "ai" ? "ai" : "ai-dark"); };
    read();
    const mo = new MutationObserver(read);
    const app = document.querySelector(".app");
    if (app) mo.observe(app, { attributes: true, attributeFilter: ["data-apptheme"] });
    return () => mo.disconnect();
  }, []);
  return t;
}

const RAMP: Record<"ai" | "ai-dark", { lo: number[]; hi: number[] }> = {
  ai: { lo: [233, 242, 254], hi: [21, 87, 159] },
  "ai-dark": { lo: [34, 44, 60], hi: [122, 179, 244] },
};
function wcagL(x: number[]): number {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]);
}
function textOn(rgb: number[]): string {
  const bg = wcagL(rgb);
  const cr = (tl: number) => { const hi = Math.max(bg, tl), lo = Math.min(bg, tl); return (hi + 0.05) / (lo + 0.05); };
  const cw = cr(1), cn = cr(wcagL([11, 30, 51])), cb = cr(0);
  if (cw >= 4.5 && cw >= cn) return "#fff";
  if (cn >= 4.5) return "#0b1e33";
  return cw >= cb ? "#fff" : "#000";
}
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const METRICS: { key: Metric; label: string }[] = [
  { key: "net", label: "売上(税抜)" }, { key: "kyaku", label: "客数" }, { key: "tanka", label: "客単価(税込)" },
];
const fmtMetric = (v: number, m: Metric) => m === "kyaku" ? Math.round(v).toLocaleString() + "人" : yen(v);
const fmtCompact = (v: number, m: Metric) => {
  if (m === "kyaku") return Math.round(v).toLocaleString();
  if (m === "tanka") return "¥" + Math.round(v).toLocaleString();
  return v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.round(v / 1000) + "k";
};

export default function DowTime() {
  const theme = useAppTheme();
  const [cd, setCd] = useState(DT_STORES[0]?.cd ?? "");
  const [year, setYear] = useState(DT_YEARS[0] ?? "2026");
  const [metric, setMetric] = useState<Metric>("net");

  const hours = useMemo(() => activeHours(cd, year), [cd, year]);
  const py = prevYearOf(year);
  const showYoy = year === "2026" && hasPrevDt(cd); // 2026表示時に前年同期(2025 1〜11月)比
  const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");

  // 全セルの値（最大値算出・色付け用）
  const grid = useMemo(() => {
    const g: Record<string, Record<number, Cell>> = {};
    let max = 1;
    for (const w of WEEKS) { g[w.cd] = {}; for (const h of hours) { const c = cell(cd, year, w.cd, h); g[w.cd][h] = c; const v = metricVal(c, metric); if (v > max) max = v; } }
    return { g, max };
  }, [cd, year, hours, metric]);

  const storeName = DT_STORES.find((s) => s.cd === cd)?.name ?? cd;
  const weak = useMemo(() => weakSlots(cd, year, 8), [cd, year]);
  const ramp = RAMP[theme];
  const colorFor = (v: number) => {
    const t = Math.max(0, Math.min(1, v / grid.max));
    const rgb = [0, 1, 2].map((i) => Math.round(ramp.lo[i] + (ramp.hi[i] - ramp.lo[i]) * t));
    return { background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`, color: textOn(rgb) };
  };

  const noData = !hours.length;

  const exportCsv = () => {
    const head = ["曜日", ...hours.map(HLABEL), "曜日計"];
    const body = WEEKS.map((w) => {
      const row: (string | number)[] = [w.label];
      for (const h of hours) row.push(Math.round(metricVal(grid.g[w.cd][h], metric)));
      row.push(Math.round(metricVal(weekTotal(cd, year, w.cd), metric)));
      return row;
    });
    downloadCsv(`曜日時間帯_${storeName}_${year}_${METRICS.find((m) => m.key === metric)!.label}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>曜日×時間帯</h2>
        <span className="sp">FW実測（fn27×曜日）。曜日と時間帯をかけ合わせ、弱い枠＝販促の打ち所を特定。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: noData ? 0 : 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {DT_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.name.replace(/[\s　]/g, " ")}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
          <label className="abc-field"><span>年</span>
            <select value={year} onChange={(e) => setYear(e.target.value)}>{DT_YEARS.map((y) => <option key={y} value={y}>{y}年</option>)}</select>
          </label>
          <span className="hm-seg" role="group" aria-label="指標">
            {METRICS.map((m) => <button key={m.key} className={metric === m.key ? "on" : ""} onClick={() => setMetric(m.key)}>{m.label}</button>)}
          </span>
          {!noData && <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>}
        </div>

        {noData ? (
          <div className="placeholder">この店舗・年の実測データがまだありません（収集中の可能性があります）。</div>
        ) : (
          <>
            <div className="dt-head">{storeName.replace(/[\s　]/g, " ")}｜{year}年・{METRICS.find((m) => m.key === metric)!.label}（曜日×時間帯）</div>
            <div className="tbl-wrap" tabIndex={0} role="group" aria-label="曜日×時間帯ヒートマップ（横スクロール可）">
              <div className="dt-grid" style={{ gridTemplateColumns: `42px repeat(${hours.length}, minmax(34px, 1fr)) 64px` }}>
                {/* ヘッダ行 */}
                <div className="dt-cell dt-corner" />
                {hours.map((h) => <div key={h} className="dt-cell dt-hhead">{h}</div>)}
                <div className="dt-cell dt-hhead">計</div>
                {/* 曜日行 */}
                {WEEKS.map((w) => {
                  const wt = weekTotal(cd, year, w.cd);
                  return (
                    <div key={w.cd} style={{ display: "contents" }}>
                      <div className={`dt-cell dt-whead${w.cd === "7" || w.cd === "1" ? " wknd" : ""}`}>{w.label}</div>
                      {hours.map((h) => {
                        const c = grid.g[w.cd][h]; const v = metricVal(c, metric);
                        const sty = v > 0 ? colorFor(v) : { background: "var(--surface2)", color: "var(--faint)" };
                        return (
                          <div key={h} className="dt-cell dt-v" style={sty}
                            title={`${w.label}曜 ${HLABEL(h)}：売上(税抜)${yen(c.net)}・客数${c.kyaku}・客単価(税込)${c.kyaku ? yen(c.gross / c.kyaku) : "—"}`}>
                            {v > 0 ? fmtCompact(v, metric) : ""}
                          </div>
                        );
                      })}
                      {(() => { const cur = metricVal(wt, metric); const yoyv = showYoy ? dtYoy(cur, metricVal(prevWeekTotal(cd, w.cd), metric)) : null;
                        return <div className="dt-cell dt-wtot">{fmtCompact(cur, metric)}{yoyv != null && <span className={`dt-yoy ${yoyCls(yoyv)}`} title={`前年同期比（${DT_PREV_PERIOD}）`}>{yoyv.toFixed(0)}%</span>}</div>; })()}
                    </div>
                  );
                })}
                {/* 時刻計 行 */}
                <div className="dt-cell dt-whead">計</div>
                {hours.map((h) => <div key={h} className="dt-cell dt-htot">{fmtCompact(metricVal(hourTotal(cd, year, h), metric), metric)}</div>)}
                {(() => { const grand = WEEKS.reduce((s, w) => s + metricVal(weekTotal(cd, year, w.cd), metric), 0); const yoyv = showYoy ? dtYoy(grand, metricVal(prevGrand(cd), metric)) : null;
                  return <div className="dt-cell dt-htot dt-grand">{fmtCompact(grand, metric)}{yoyv != null && <span className={`dt-yoy ${yoyCls(yoyv)}`} title={`前年同期比（${DT_PREV_PERIOD}）`}>{yoyv.toFixed(0)}%</span>}</div>; })()}
              </div>
            </div>
            <div className="abc-note">※ 色の濃さ＝{METRICS.find((m) => m.key === metric)!.label}の大小（店内の相対）。横軸＝時刻（営業日順 11時〜）、縦軸＝曜日。空欄＝営業なし。ホバーで詳細。{showYoy ? <><b>曜日計・総計の下の％＝前年同期比</b>（{DT_PREV_PERIOD}比・緑=増/赤=減）。</> : year === "2026" ? "（この店は前年データなし）" : "（前年比は2026年表示時のみ）"}</div>
          </>
        )}
      </div>

      {!noData && weak.length > 0 && (
        <div className="card">
          <h3><span className="emoji">🎯</span>弱い枠（販促の打ち所）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>稼ぎ時の中で同時刻平均より弱い曜日×枠・回復余地の大きい順</span></h3>
          <div className="dt-weak">
            {weak.map((w, i) => (
              <div key={w.weekCd + w.hour} className="dt-weak-item">
                <span className="dt-weak-rank">{i + 1}</span>
                <span className="dt-weak-slot"><b>{w.weekLabel}曜 {HLABEL(w.hour)}</b></span>
                <span className="dt-weak-bar"><i style={{ width: `${Math.min(100, w.ratio * 100)}%` }} /></span>
                <span className="dt-weak-v">同時刻平均比 <b className="down">{Math.round(w.ratio * 100)}%</b>・回復余地 <b style={{ color: "var(--ok)" }}>+{yen(w.gap)}</b>（売上{yen(w.net)}／同時刻平均{yen(w.hourAvg)}・{w.kyaku}人）</span>
              </div>
            ))}
          </div>
          <div className="abc-note">※ 「稼ぎ時（同時刻の全曜日平均がピーク比25%以上）」の中で、その曜日だけ同時刻平均を下回る枠を抽出。回復余地＝同時刻平均との売上差。この枠に曜日・時間帯限定の販促（クーポン／コース／予約特典）を当てると底上げ余地が大きい。</div>
        </div>
      )}
    </div>
  );
}

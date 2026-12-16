"use client";
import { useMemo, useState } from "react";
import {
  FC_STORES, FC_MONTH, FC_PREV_MONTH, FC_MONTH_DAYS, FC_AS_OF_DAY, FC_YEAR, FC_MON,
  forecastStore, groupForecast, cumulative, type Forecast,
} from "@/lib/forecast";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (n / 10000).toLocaleString(undefined, { maximumFractionDigits: 0 }) + "万";
const num = (n: number) => Math.round(n).toLocaleString();
const pctTxt = (p: number | null, d = 1) => (p == null ? "—" : p.toFixed(d) + "%");

function YoyBadge({ p }: { p: number | null }) {
  if (p == null) return <span className="tb-yoy muted">前年 —</span>;
  const up = p >= 100;
  return <span className={`tb-yoy ${up ? "up" : "down"}`}>前年比 {up ? "▲" : "▼"}{p.toFixed(1)}%</span>;
}

// 日別累積チャート（当月 vs 前年 + 着地予測ライン）
function CumChart({ cd, fc }: { cd: string; fc: Forecast }) {
  const data = useMemo(() => cumulative(cd), [cd]);
  if (!data.length) return null;
  const W = 760, H = 250, PL = 58, PR = 16, PT = 14, PB = 26;
  const iw = W - PL - PR, ih = H - PT - PB;
  const maxY = Math.max(1, fc.prevFullNet, fc.fcNet ?? 0, ...data.map((p) => Math.max(p.prev, p.cur ?? 0)));
  const x = (d: number) => PL + ((d - 1) / (FC_MONTH_DAYS - 1)) * iw;
  const y = (v: number) => PT + ih - (v / maxY) * ih;
  const prevPts = data.map((p) => `${x(p.day)},${y(p.prev)}`).join(" ");
  const curData = data.filter((p) => p.cur != null) as { day: number; cur: number; prev: number }[];
  const curPts = curData.map((p) => `${x(p.day)},${y(p.cur)}`).join(" ");
  const lastCur = curData[curData.length - 1];
  // 着地予測の点線（最終実績点 → 月末着地見込み）
  const projEnd = fc.fcNet != null ? { x: x(FC_MONTH_DAYS), y: y(fc.fcNet) } : null;
  // Yグリッド 4分割
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: maxY * f, yy: y(maxY * f) }));
  const xticks = [1, 5, 10, 15, 20, 25, FC_MONTH_DAYS];
  return (
    <div className="fc-chartwrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="fc-chart" role="img"
        aria-label={`${fc.name} 当月累積売上と前年累積の推移。着地見込み ${yen(fc.fcNet ?? 0)}`}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={PL} y1={t.yy} x2={W - PR} y2={t.yy} className="fc-grid" />
            <text x={PL - 8} y={t.yy + 3} className="fc-ylab" textAnchor="end">{Math.round(t.v / 10000).toLocaleString()}万</text>
          </g>
        ))}
        {xticks.map((d) => (
          <text key={d} x={x(d)} y={H - 8} className="fc-xlab" textAnchor="middle">{d}</text>
        ))}
        {/* 前年累積 */}
        <polyline points={prevPts} className="fc-prev" fill="none" />
        {/* 着地予測 点線 */}
        {projEnd && lastCur && (
          <line x1={x(lastCur.day)} y1={y(lastCur.cur)} x2={projEnd.x} y2={projEnd.y} className="fc-proj" />
        )}
        {/* 当月累積（実績） */}
        <polyline points={curPts} className="fc-cur" fill="none" />
        {lastCur && <circle cx={x(lastCur.day)} cy={y(lastCur.cur)} r={3.5} className="fc-dot-cur" />}
        {projEnd && <circle cx={projEnd.x} cy={projEnd.y} r={4} className="fc-dot-fc" />}
        {/* 前年同月末 点 */}
        <circle cx={x(FC_MONTH_DAYS)} cy={y(fc.prevFullNet)} r={3} className="fc-dot-prev" />
      </svg>
      <div className="fc-legend">
        <span className="fc-lg cur"><i />当月累積（〜{fc.lastDay}日 実績）</span>
        <span className="fc-lg proj"><i />着地見込み（点線）</span>
        <span className="fc-lg prev"><i />前年同月 累積</span>
      </div>
    </div>
  );
}

type SortKey = "fc" | "yoy" | "prev" | "progress";

export default function Forecast() {
  const [cd, setCd] = useState<string>(FC_STORES[0]?.cd ?? "");
  const [sort, setSort] = useState<SortKey>("fc");
  const g = useMemo(() => groupForecast(), []);
  const fc = useMemo(() => forecastStore(cd), [cd]);

  const monthLabel = `${FC_YEAR}年${FC_MON}月`;
  const prevLabel = `${FC_YEAR - 1}年${FC_MON}月`;

  const rows = useMemo(() => {
    const arr = [...FC_STORES];
    arr.sort((a, b) => {
      if (sort === "yoy") return (b.yoyPct ?? -1) - (a.yoyPct ?? -1);
      if (sort === "prev") return b.prevFullNet - a.prevFullNet;
      if (sort === "progress") return (b.progressRate ?? 0) - (a.progressRate ?? 0);
      return (b.fcNet ?? 0) - (a.fcNet ?? 0);
    });
    return arr;
  }, [sort]);

  const exportCsv = () => {
    const head = ["店舗", `当月累計(〜${FC_AS_OF_DAY}日,税抜)`, "経過日数", "進捗率%", "着地見込み(税抜)", `${prevLabel}実績`, "前年比%", "日割り着地(参考)"];
    const body = rows.map((f) => [
      f.name, Math.round(f.curNet), f.lastDay, f.progressRate != null ? (f.progressRate * 100).toFixed(1) : "",
      f.fcNet != null ? Math.round(f.fcNet) : "", Math.round(f.prevFullNet),
      f.yoyPct != null ? f.yoyPct.toFixed(1) : "", f.dayPaceNet != null ? Math.round(f.dayPaceNet) : "",
    ]);
    downloadCsv(`着地予測_${FC_MONTH}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>着地予測</h2>
        <span className="sp">FW実測（fn27・日別）。前年同期間の進捗率から{monthLabel}の月末着地を予測。日割り法も併記。</span>
      </div>

      {/* 全社サマリー */}
      <div className="card">
        <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span><span className="emoji">🎯</span>全社 着地見込み｜{monthLabel}</span>
          <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: "auto" }}>{FC_MON}/{FC_AS_OF_DAY} 時点の実績ベース</span>
        </h3>
        <div className="kpis">
          <div className="kpi">
            <div className="k"><Icon name="Ticket" size={14} />当月累計（税抜）</div>
            <div className="v">{yen(g.curNet)}</div>
            <div className="d muted">{FC_MON}/1〜{FC_MON}/{g.asOf}</div>
          </div>
          <div className="kpi">
            <div className="k"><Icon name="TrendingUp" size={14} />着地見込み（進捗率法）</div>
            <div className="v" style={{ color: "var(--blue)" }}>{yen(g.fcNet)}</div>
            <div className="d"><YoyBadge p={g.yoyPct} /></div>
          </div>
          <div className="kpi">
            <div className="k"><Icon name="Calendar" size={14} />{prevLabel} 実績</div>
            <div className="v">{yen(g.prevFullNet)}</div>
            <div className="d muted">着地見込みとの差 {g.fcNet - g.prevFullNet >= 0 ? "+" : ""}{man(g.fcNet - g.prevFullNet)}</div>
          </div>
          <div className="kpi">
            <div className="k"><Icon name="Gauge" size={14} />日割り法 着地（参考）</div>
            <div className="v">{yen(g.dayPaceNet)}</div>
            <div className="d muted">当月累計 ÷ 経過日数 × {FC_MONTH_DAYS}日</div>
          </div>
        </div>
        <div className="abc-note">※ 着地見込み＝当月累計 ÷（前年同期間の累計 ÷ 前年同月合計）。前年の月内ペース（週末・月初月末の山）を反映。日割り法は単純平均のため参考値。</div>
      </div>

      {/* 店舗詳細 */}
      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {FC_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.name.replace(/[\s　]/g, " ")}</option>)}
            </select>
          </label>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        {fc && (
          <>
            <h3 style={{ marginTop: 2 }}><span className="emoji">🏪</span>{fc.name.replace(/[\s　]/g, " ")}｜{monthLabel} 着地予測</h3>
            <div className="kpis">
              <div className="kpi">
                <div className="k"><Icon name="Ticket" size={14} />当月累計（税抜）</div>
                <div className="v">{yen(fc.curNet)}</div>
                <div className="d muted">税込 {yen(fc.curGross)}・{fc.lastDay}日経過</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="TrendingUp" size={14} />着地見込み（税抜）</div>
                <div className="v" style={{ color: "var(--blue)" }}>{fc.fcNet != null ? yen(fc.fcNet) : "—"}</div>
                <div className="d"><YoyBadge p={fc.yoyPct} /></div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Gauge" size={14} />進捗率</div>
                <div className="v">{pctTxt(fc.progressRate != null ? fc.progressRate * 100 : null)}</div>
                <div className="d muted">前年同期間 {man(fc.prevSameNet)} / 前年月計 {man(fc.prevFullNet)}</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Calendar" size={14} />{prevLabel} 実績</div>
                <div className="v">{yen(fc.prevFullNet)}</div>
                <div className="d muted">着地差 {fc.fcNet != null ? ((fc.fcNet - fc.prevFullNet >= 0 ? "+" : "") + man(fc.fcNet - fc.prevFullNet)) : "—"}</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Target" size={14} />着地客数（見込み）</div>
                <div className="v">{fc.fcKyaku != null ? num(fc.fcKyaku) : "—"}<span className="muted" style={{ fontSize: 13 }}> 人</span></div>
                <div className="d muted">当月累計 {num(fc.curKyaku)}人</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Gauge" size={14} />日割り法 着地（参考）</div>
                <div className="v">{fc.dayPaceNet != null ? yen(fc.dayPaceNet) : "—"}</div>
                <div className="d muted">単純平均ペース</div>
              </div>
            </div>
            {!fc.hasPrev && <div className="abc-note" style={{ color: "var(--warn)" }}>※ この店舗は前年同月の実績がないため、進捗率法は算出できません（日割り法のみ）。</div>}
            <h4 className="fc-sub"><span className="emoji">📈</span>日別の累積推移（当月 vs 前年）</h4>
            <CumChart cd={cd} fc={fc} />
          </>
        )}
      </div>

      {/* 全店テーブル */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}><span className="emoji">📋</span>全店 着地見込み一覧</h3>
          <label className="abc-field" style={{ marginLeft: "auto" }}><span>並び替え</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="fc">着地見込み(大)</option>
              <option value="yoy">前年比(高)</option>
              <option value="prev">前年規模(大)</option>
              <option value="progress">進捗率(高)</option>
            </select>
          </label>
        </div>
        <div className="fc-tablewrap" tabIndex={0} role="group" aria-label="全店 着地見込み一覧（横スクロール可）">
          <table className="fc-table">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>店舗</th>
                <th>当月累計<em>〜{FC_AS_OF_DAY}日</em></th>
                <th>進捗率</th>
                <th>着地見込み</th>
                <th>{prevLabel}</th>
                <th>前年比</th>
                <th>日割り着地<em>参考</em></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.cd} className={cd === f.cd ? "on" : ""} onClick={() => setCd(f.cd)}>
                  <td style={{ textAlign: "left" }}>{f.name.replace(/[\s　]/g, " ")}</td>
                  <td>{man(f.curNet)}</td>
                  <td>{pctTxt(f.progressRate != null ? f.progressRate * 100 : null, 0)}</td>
                  <td style={{ fontWeight: 700 }}>{f.fcNet != null ? man(f.fcNet) : "—"}</td>
                  <td>{man(f.prevFullNet)}</td>
                  <td>{f.yoyPct == null ? <span className="muted">—</span> : <span className={f.yoyPct >= 100 ? "fc-up" : "fc-down"}>{f.yoyPct >= 100 ? "▲" : "▼"}{f.yoyPct.toFixed(1)}%</span>}</td>
                  <td className="muted">{f.dayPaceNet != null ? man(f.dayPaceNet) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="abc-note">※ 金額は税抜（万円表示）。行クリックで上の詳細に反映。前年比＝着地見込み÷前年同月。</div>
      </div>
    </div>
  );
}

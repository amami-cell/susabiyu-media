"use client";
import { useMemo, useState } from "react";
import {
  FC_STORES, FC_MONTH, FC_MONTH_DAYS, FC_AS_OF_DAY, FC_YEAR, FC_MON,
  forecastStore, groupForecast, cumulative, fcMain, weekdayBreakdown, forecastAlerts,
  type Forecast,
} from "@/lib/forecast";
import { bandForecast, hasBandData } from "@/lib/forecastBand";
import { promoForecast, groupPromo } from "@/lib/forecastPromo";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useStore } from "@/lib/store";
import { useCreate } from "@/lib/useMutate";
import type { Task } from "@/lib/types";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

const nmx = (s: string) => s.replace(/[\s　]/g, " ");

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
  const landing = fcMain(fc);
  const W = 760, H = 250, PL = 58, PR = 16, PT = 14, PB = 26;
  const iw = W - PL - PR, ih = H - PT - PB;
  const maxY = Math.max(1, fc.prevFullNet, landing ?? 0, ...data.map((p) => Math.max(p.prev, p.cur ?? 0)));
  const x = (d: number) => PL + ((d - 1) / (FC_MONTH_DAYS - 1)) * iw;
  const y = (v: number) => PT + ih - (v / maxY) * ih;
  const prevPts = data.map((p) => `${x(p.day)},${y(p.prev)}`).join(" ");
  const curData = data.filter((p) => p.cur != null) as { day: number; cur: number; prev: number }[];
  const curPts = curData.map((p) => `${x(p.day)},${y(p.cur)}`).join(" ");
  const lastCur = curData[curData.length - 1];
  const projEnd = landing != null ? { x: x(FC_MONTH_DAYS), y: y(landing) } : null;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: maxY * f, yy: y(maxY * f) }));
  const xticks = [1, 5, 10, 15, 20, 25, FC_MONTH_DAYS];
  return (
    <div className="fc-chartwrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="fc-chart" role="img"
        aria-label={`${fc.name} 当月累積売上と前年累積の推移。着地見込み ${yen(landing ?? 0)}`}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={PL} y1={t.yy} x2={W - PR} y2={t.yy} className="fc-grid" />
            <text x={PL - 8} y={t.yy + 3} className="fc-ylab" textAnchor="end">{Math.round(t.v / 10000).toLocaleString()}万</text>
          </g>
        ))}
        {xticks.map((d) => <text key={d} x={x(d)} y={H - 8} className="fc-xlab" textAnchor="middle">{d}</text>)}
        <polyline points={prevPts} className="fc-prev" fill="none" />
        {projEnd && lastCur && <line x1={x(lastCur.day)} y1={y(lastCur.cur)} x2={projEnd.x} y2={projEnd.y} className="fc-proj" />}
        <polyline points={curPts} className="fc-cur" fill="none" />
        {lastCur && <circle cx={x(lastCur.day)} cy={y(lastCur.cur)} r={3.5} className="fc-dot-cur" />}
        {projEnd && <circle cx={projEnd.x} cy={projEnd.y} r={4} className="fc-dot-fc" />}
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
  const alerts = useMemo(() => forecastAlerts(), []);
  const wd = useMemo(() => weekdayBreakdown(cd), [cd]);
  const bands = useMemo(() => (hasBandData(cd) ? bandForecast(cd) : []), [cd]);
  const promo = useMemo(() => promoForecast(cd), [cd]);
  const gPromo = useMemo(() => groupPromo(), []);
  const create = useCreate();
  const tasks = (useStore((s) => s.collections.tasks) ?? []) as Task[];
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  // アラート店の優先タスク化（要対策＝最弱の「時間帯」と「曜日」の2軸を併記）。
  // 時間帯：ディナー不振は全店共通＝既知（全体の着地前年比に反映済み）のため、
  // ディナーが致命的（85%未満）な店だけディナーを残し、それ以外は各店特有の
  // 弱い別帯（アイドル/昼/深夜・構成比8%以上）を要対策として表示する。
  const atid = (cd: string) => `task-fcalert-${cd}`;
  const weakestLever = (cd: string): string => {
    const parts: string[] = [];
    if (hasBandData(cd)) {
      const cand = bandForecast(cd).filter((b) => b.yoyPct != null && (b.yoyPct as number) < 100 && b.share >= 0.08).sort((a, b) => (a.yoyPct as number) - (b.yoyPct as number));
      let pick = cand[0];
      if (pick && pick.key === "dinner" && (pick.yoyPct as number) >= 85) { const nd = cand.find((b) => b.key !== "dinner"); if (nd) pick = nd; }
      if (pick) parts.push(`${pick.label}帯${(pick.yoyPct as number).toFixed(0)}%`);
    }
    const wd = weekdayBreakdown(cd).filter((d) => d.days >= 2 && d.yoyPct != null && (d.yoyPct as number) < 100).sort((a, b) => (a.yoyPct as number) - (b.yoyPct as number));
    if (wd[0]) parts.push(`${wd[0].label}曜${(wd[0].yoyPct as number).toFixed(0)}%`);
    return parts.join("・");
  };
  const makeAlertTask = (a: ReturnType<typeof forecastAlerts>[number]) => {
    const id = atid(a.cd);
    if (taskIds.has(id)) return;
    const lever = weakestLever(a.cd);
    const title = `【${nmx(a.name)}】着地 前年比${a.yoyPct.toFixed(0)}%・前年まであと${man(a.prevFull - a.fcNet)}（優先挽回）${lever ? ` 要対策(前年比):${lever}` : ""}`;
    create("tasks", { id, title, assignee: "本部販促", due: "", status: "未着手", priority: "高" } as Task);
  };
  const pendingAlerts = useMemo(() => alerts.filter((a) => !taskIds.has(atid(a.cd))), [alerts, taskIds]);
  const makeAllAlertTasks = () => pendingAlerts.forEach(makeAlertTask);
  const wdMax = Math.max(1, ...wd.map((x) => x.fcNet ?? x.curNet));
  const bandMax = Math.max(1, ...bands.map((x) => x.fcNet));

  const monthLabel = `${FC_YEAR}年${FC_MON}月`;
  const prevLabel = `${FC_YEAR - 1}年${FC_MON}月`;
  const fcShow = fc ? fcMain(fc) : null;

  const rows = useMemo(() => {
    const arr = [...FC_STORES];
    arr.sort((a, b) => {
      if (sort === "yoy") return (b.yoyPct ?? -1) - (a.yoyPct ?? -1);
      if (sort === "prev") return b.prevFullNet - a.prevFullNet;
      if (sort === "progress") return (b.progressRate ?? 0) - (a.progressRate ?? 0);
      return (fcMain(b) ?? 0) - (fcMain(a) ?? 0);
    });
    return arr;
  }, [sort]);

  const exportCsv = () => {
    const head = ["店舗", `当月累計(〜${FC_AS_OF_DAY}日,税抜)`, "経過日数", "進捗率%", "着地(曜日補正)", "着地(日付ベース)", `${prevLabel}実績`, "前年比%", "日割り着地"];
    const body = rows.map((f) => [
      f.name, Math.round(f.curNet), f.lastDay, f.progressRate != null ? (f.progressRate * 100).toFixed(1) : "",
      f.fcNetWd != null ? Math.round(f.fcNetWd) : "", f.fcNet != null ? Math.round(f.fcNet) : "", Math.round(f.prevFullNet),
      f.yoyPct != null ? f.yoyPct.toFixed(1) : "", f.dayPaceNet != null ? Math.round(f.dayPaceNet) : "",
    ]);
    downloadCsv(`着地予測_${FC_MONTH}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>着地予測</h2>
        <span className="sp">FW実測（fn27・日別）。前年同期間の進捗率＋曜日補正で{monthLabel}の月末着地を予測。アラート・曜日/時間帯内訳つき。</span>
      </div>

      {/* 着地アラート */}
      {alerts.length > 0 && (
        <div className="card fc-alert-card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span><span className="emoji">⚠️</span>着地アラート<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>前年割れ見込み {alerts.length}店（{FC_MON}/{FC_AS_OF_DAY} 時点）</span></span>
            <button className="na-btn fc-al-bulk" style={{ marginLeft: "auto" }} disabled={!pendingAlerts.length} onClick={makeAllAlertTasks}>
              {pendingAlerts.length ? `＋ 全アラート店を優先タスク化（${pendingAlerts.length}店）` : "✓ 全アラート店 タスク化済"}
            </button>
          </h3>
          <div className="fc-alerts">
            {alerts.map((a) => {
              const done = taskIds.has(atid(a.cd));
              return (
              <div key={a.cd} className={`fc-alert ${a.sev}`}>
                <span className="fc-al-sev">{a.sev === "crit" ? "重大" : "注意"}</span>
                <button className="fc-al-name" onClick={() => setCd(a.cd)}>{a.name.replace(/[\s　]/g, " ")}</button>
                <span className="fc-al-yoy">前年比 {a.yoyPct.toFixed(1)}%</span>
                <span className="fc-al-fc">着地 {man(a.fcNet)}<em>／前年 {man(a.prevFull)}</em></span>
                <span className="fc-al-need">前年まで あと{man(a.prevFull - a.fcNet)}</span>
                <button className={`na-btn fc-al-task${done ? " done" : ""}`} disabled={done} onClick={() => makeAlertTask(a)}>{done ? "✓ タスク化済" : "＋ 優先タスク化"}</button>
              </div>
            );})}
          </div>
          <div className="abc-note">※ 着地見込みが前年同月を下回る見込みの店舗（前年比97%未満）。重大＝90%未満。店名クリックで下の詳細に反映。「優先タスク化」で<b>タスク一覧</b>に優先度「高」で登録（不足額・要対策の時間帯/曜日つき）。</div>
        </div>
      )}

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
            <div className="k"><Icon name="TrendingUp" size={14} />着地見込み（曜日補正）</div>
            <div className="v" style={{ color: "var(--blue)" }}>{yen(g.fcNetWd)}</div>
            <div className="d"><YoyBadge p={g.yoyPct} /></div>
          </div>
          <div className="kpi">
            <div className="k"><Icon name="Calendar" size={14} />{prevLabel} 実績</div>
            <div className="v">{yen(g.prevFullNet)}</div>
            <div className="d muted">着地差 {g.fcNetWd - g.prevFullNet >= 0 ? "+" : ""}{man(g.fcNetWd - g.prevFullNet)}</div>
          </div>
          <div className="kpi">
            <div className="k"><Icon name="Gauge" size={14} />参考：他手法</div>
            <div className="v" style={{ fontSize: 20 }}>{yen(g.fcNet)}</div>
            <div className="d muted">日付ベース進捗率法／日割り {man(g.dayPaceNet)}</div>
          </div>
        </div>
        <div className="abc-note">※ 主軸＝曜日補正進捗率法（残り日数を前年の曜日別日販で加重）。前年の週末・年末の山と、当月に残る曜日構成を反映。日付ベース・日割り法は参考。</div>
        {gPromo.prevTotal > 0 && (
          <div className="fc-gpromo">
            <span className="emoji">🎟️</span>販促（値引・クーポン原資）着地：<b>{man(gPromo.landTotal)}</b>
            <span className="muted">（前年 {man(gPromo.prevTotal)}{gPromo.yoyTotal != null && <> ・<em className={gPromo.yoyTotal >= 100 ? "fc-up" : "fc-down"}>前年比{gPromo.yoyTotal.toFixed(0)}%</em></>}）</span>
            ／うち媒体系 <b style={{ color: "var(--purple)" }}>{man(gPromo.landMedia)}</b>
            {gPromo.yoyMedia != null && <span className="muted">（<em className={gPromo.yoyMedia >= 100 ? "fc-up" : "fc-down"}>前年比{gPromo.yoyMedia.toFixed(0)}%</em>）</span>}
          </div>
        )}
      </div>

      {/* 店舗詳細 */}
      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {FC_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.name.replace(/[\s　]/g, " ")}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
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
                <div className="k"><Icon name="TrendingUp" size={14} />着地見込み（曜日補正）</div>
                <div className="v" style={{ color: "var(--blue)" }}>{fcShow != null ? yen(fcShow) : "—"}</div>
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
                <div className="d muted">着地差 {fcShow != null ? ((fcShow - fc.prevFullNet >= 0 ? "+" : "") + man(fcShow - fc.prevFullNet)) : "—"}</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Target" size={14} />着地客数（見込み）</div>
                <div className="v">{fc.fcKyaku != null ? num(fc.fcKyaku) : "—"}<span className="muted" style={{ fontSize: 13 }}> 人</span></div>
                <div className="d muted">当月累計 {num(fc.curKyaku)}人</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Gauge" size={14} />参考：他手法 着地</div>
                <div className="v" style={{ fontSize: 20 }}>{fc.fcNet != null ? yen(fc.fcNet) : "—"}</div>
                <div className="d muted">日付ベース／日割り {fc.dayPaceNet != null ? man(fc.dayPaceNet) : "—"}</div>
              </div>
            </div>
            {!fc.hasPrev && <div className="abc-note" style={{ color: "var(--warn)" }}>※ この店舗は前年同月の実績がないため、進捗率法・曜日補正法は算出できません（日割り法のみ）。</div>}

            <h4 className="fc-sub"><span className="emoji">📈</span>日別の累積推移（当月 vs 前年）</h4>
            <CumChart cd={cd} fc={fc} />

            {/* 曜日別 着地内訳 */}
            {fc.hasPrev && (
              <>
                <h4 className="fc-sub"><span className="emoji">📅</span>曜日別の着地内訳</h4>
                <div className="fc-break">
                  {wd.map((d) => (
                    <div key={d.w} className="fc-brk-row">
                      <span className="fc-brk-lab">{d.label}<em>{d.days}日</em></span>
                      <span className="fc-brk-bar"><i style={{ width: `${((d.fcNet ?? d.curNet) / wdMax) * 100}%` }} /></span>
                      <span className="fc-brk-v">{d.fcNet != null ? man(d.fcNet) : man(d.curNet)}</span>
                      <span className="fc-brk-yoy">{d.yoyPct == null ? <span className="muted">—</span> : <span className={d.yoyPct >= 100 ? "fc-up" : "fc-down"}>{d.yoyPct >= 100 ? "▲" : "▼"}{d.yoyPct.toFixed(0)}%</span>}</span>
                    </div>
                  ))}
                </div>
                <div className="abc-note">※ 各曜日の当月実績を同曜日の前年進捗で着地換算。前年比＝曜日着地÷前年同曜日合計。どの曜日が伸び悩むか把握用。</div>
              </>
            )}

            {/* 時間帯別 着地内訳 */}
            {bands.length > 0 && (
              <>
                <h4 className="fc-sub"><span className="emoji">🕒</span>時間帯別の着地内訳</h4>
                <div className="fc-break">
                  {bands.map((b) => (
                    <div key={b.key} className="fc-brk-row">
                      <span className="fc-brk-lab"><i className={`tb-dot ${b.cls}`} />{b.label}<em>{b.range}</em></span>
                      <span className="fc-brk-bar"><i className={b.cls} style={{ width: `${(b.fcNet / bandMax) * 100}%` }} /></span>
                      <span className="fc-brk-v">{man(b.fcNet)}<em>{(b.share * 100).toFixed(0)}%</em></span>
                      <span className="fc-brk-yoy">{b.yoyPct == null ? <span className="muted">—</span> : <span className={b.yoyPct >= 100 ? "fc-up" : "fc-down"}>{b.yoyPct >= 100 ? "▲" : "▼"}{b.yoyPct.toFixed(0)}%</span>}</span>
                    </div>
                  ))}
                </div>
                <div className="abc-note">※ 着地見込み（曜日補正）を当月の時間帯構成比で按分。前年比＝時間帯着地÷前年同月の同帯。残り期間の注力時間帯の判断用。</div>
              </>
            )}

            {/* 販促反映の着地 */}
            {promo && promo.hasData && (
              <>
                <h4 className="fc-sub"><span className="emoji">🎟️</span>販促反映の着地（値引・クーポン原資）</h4>
                <div className="fc-promo">
                  <div className="fc-pm">
                    <span className="fc-pm-k">値引・クーポン総額 着地</span>
                    <span className="fc-pm-v">{man(promo.landTotal)}</span>
                    <span className="fc-pm-d">当月 {man(promo.curTotal)}{promo.yoyTotal != null && <> ／<em className={promo.yoyTotal >= 100 ? "fc-up" : "fc-down"}>前年比{promo.yoyTotal.toFixed(0)}%</em></>}</span>
                  </div>
                  <div className="fc-pm">
                    <span className="fc-pm-k">うち媒体系クーポン 着地</span>
                    <span className="fc-pm-v" style={{ color: "var(--purple)" }}>{man(promo.landMedia)}</span>
                    <span className="fc-pm-d">{promo.yoyMedia != null ? <em className={promo.yoyMedia >= 100 ? "fc-up" : "fc-down"}>前年比{promo.yoyMedia.toFixed(0)}%</em> : <span className="muted">前年媒体実績なし</span>}</span>
                  </div>
                  <div className="fc-pm">
                    <span className="fc-pm-k">販促費率（対売上着地）</span>
                    <span className="fc-pm-v">{promo.promoRateLand != null ? promo.promoRateLand.toFixed(2) + "%" : "—"}</span>
                    <span className="fc-pm-d muted">前年 {promo.promoRatePrev != null ? promo.promoRatePrev.toFixed(2) + "%" : "—"}</span>
                  </div>
                </div>
                {promo.mediaTypesLand.length > 0 && (
                  <div className="fc-promo-types"><span className="muted">主な媒体クーポン（着地換算）：</span>{promo.mediaTypesLand.map((t, i) => <span key={i} className="fc-mt">{t.name} {man(t.land)}</span>)}</div>
                )}
                <div className="abc-note">※ POS記録の値引・クーポン原資を売上着地率（{promo.scale.toFixed(2)}倍）で着地換算。媒体系＝食べログ/HP/ぐるなび/クーポン等、社内系（スタッフ割引・直接入力）は媒体から除外。原資ベースのため販促費の全体ではありません。</div>
              </>
            )}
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
                <th>着地見込み<em>曜日補正</em></th>
                <th>{prevLabel}</th>
                <th>前年比</th>
                <th>日割り着地<em>参考</em></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => {
                const landing = fcMain(f);
                return (
                  <tr key={f.cd} className={cd === f.cd ? "on" : ""} onClick={() => setCd(f.cd)}>
                    <td style={{ textAlign: "left" }}>{f.name.replace(/[\s　]/g, " ")}</td>
                    <td>{man(f.curNet)}</td>
                    <td>{pctTxt(f.progressRate != null ? f.progressRate * 100 : null, 0)}</td>
                    <td style={{ fontWeight: 700 }}>{landing != null ? man(landing) : "—"}</td>
                    <td>{man(f.prevFullNet)}</td>
                    <td>{f.yoyPct == null ? <span className="muted">—</span> : <span className={f.yoyPct >= 100 ? "fc-up" : "fc-down"}>{f.yoyPct >= 100 ? "▲" : "▼"}{f.yoyPct.toFixed(1)}%</span>}</td>
                    <td className="muted">{f.dayPaceNet != null ? man(f.dayPaceNet) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="abc-note">※ 金額は税抜（万円表示）。着地見込み＝曜日補正進捗率法。行クリックで上の詳細に反映。前年比＝着地÷前年同月。</div>
      </div>
    </div>
  );
}

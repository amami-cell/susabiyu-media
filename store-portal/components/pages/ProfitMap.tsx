"use client";
import { useMemo, useState } from "react";
import { buildProfitMap, pmCounts, PM_INFO, PM_ORDER, type PmQuad, type PmPoint } from "@/lib/profitMap";
import { storeYoy } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const yen = (v: number) => "¥" + Math.round(v).toLocaleString();
const PM_FILL: Record<PmQuad, string> = { good: "var(--ok)", cost: "var(--warn)", spend: "var(--blue)", loss: "var(--crit)" };

function Scatter({ pts, medCost, medTanka, onPick, yoy }: { pts: PmPoint[]; medCost: number; medTanka: number; onPick: (cd: string) => void; yoy: Record<string, { salesYoY: number | null; partial: boolean }> }) {
  const W = 760, H = 460, PL = 60, PR = 18, PT = 30, PB = 42;
  const iw = W - PL - PR, ih = H - PT - PB;
  const cs = pts.map((p) => p.costRate), ts = pts.map((p) => p.tanka);
  const xLo = clamp(Math.floor((Math.min(...cs) - 2) / 2) * 2, 10, 24);
  const xHi = clamp(Math.ceil((Math.max(...cs) + 2) / 2) * 2, 30, 46);
  const yLo = clamp(Math.floor((Math.min(...ts) - 200) / 500) * 500, 0, 2000);
  const yHi = clamp(Math.ceil((Math.max(...ts) + 200) / 500) * 500, 3000, 20000);
  const x = (v: number) => PL + ((clamp(v, xLo, xHi) - xLo) / (xHi - xLo)) * iw;
  const y = (v: number) => PT + ih - ((clamp(v, yLo, yHi) - yLo) / (yHi - yLo)) * ih;
  const xMed = x(medCost), yMed = y(medTanka);
  const maxSales = Math.max(1, ...pts.map((p) => p.sales));
  const r = (s: number) => 4 + Math.sqrt(s / maxSales) * 7;
  // ラベルは売上上位。重なり緩和のため上下交互に配置
  const labelIdx = new Map(pts.slice(0, 12).map((p, i) => [p.cd, i]));
  const xticks: number[] = [], yticks: number[] = [];
  for (let v = xLo; v <= xHi; v += 4) xticks.push(v);
  for (let v = yLo; v <= yHi; v += Math.max(500, Math.round((yHi - yLo) / 6 / 500) * 500)) yticks.push(v);

  return (
    <div className="ym-chartwrap" tabIndex={0} role="group" aria-label="利益ポジショニング散布図（横スクロール可）">
      <svg viewBox={`0 0 ${W} ${H}`} className="ym-chart" role="img" aria-label="原価率×客単価の散布図。各店を4象限に配置">
        {/* 象限背景（左=低原価=良、上=高単価=良） */}
        <rect x={PL} y={PT} width={xMed - PL} height={yMed - PT} className="ym-q pm-q-good" />
        <rect x={xMed} y={PT} width={PL + iw - xMed} height={yMed - PT} className="ym-q pm-q-cost" />
        <rect x={PL} y={yMed} width={xMed - PL} height={PT + ih - yMed} className="ym-q pm-q-spend" />
        <rect x={xMed} y={yMed} width={PL + iw - xMed} height={PT + ih - yMed} className="ym-q pm-q-loss" />
        {/* 中央値線 */}
        <line x1={xMed} y1={PT} x2={xMed} y2={PT + ih} className="ym-base" />
        <line x1={PL} y1={yMed} x2={PL + iw} y2={yMed} className="ym-base" />
        {/* 象限ラベル */}
        <text x={PL + 4} y={PT + 13} className="ym-qlab">← 優良（低原価・高単価）</text>
        <text x={PL + iw - 4} y={PT + 13} className="ym-qlab" textAnchor="end">原価課題（高原価・高単価）→</text>
        <text x={PL + 4} y={PT + ih - 5} className="ym-qlab">単価課題（低原価・低単価）</text>
        <text x={PL + iw - 4} y={PT + ih - 5} className="ym-qlab" textAnchor="end">不採算（高原価・低単価）</text>
        {/* 目盛 */}
        {xticks.map((v) => <text key={"x" + v} x={x(v)} y={H - 22} className="ym-tick" textAnchor="middle">{v}%</text>)}
        {yticks.map((v) => <text key={"y" + v} x={PL - 8} y={y(v) + 3} className="ym-tick" textAnchor="end">{(v / 1000).toFixed(0)}k</text>)}
        <text x={PL + iw / 2} y={H - 6} className="ym-axlab" textAnchor="middle">原価率(%)　←低いほど良</text>
        <text x={16} y={PT + ih / 2} className="ym-axlab" textAnchor="middle" transform={`rotate(-90 16 ${PT + ih / 2})`}>客単価(¥)　高いほど良↑</text>
        {/* ドット */}
        {pts.map((p) => (
          <g key={p.cd} className="ym-pt" onClick={() => onPick(p.cd)}>
            <circle cx={x(p.costRate)} cy={y(p.tanka)} r={r(p.sales)} fill={PM_FILL[p.quad]} fillOpacity={0.55} stroke={PM_FILL[p.quad]} strokeWidth={1.5}>
              <title>{`${nm(p.name)}｜原価率${p.costRate.toFixed(1)}% / 客単価${yen(p.tanka)} / 粗利${yen(p.gpPerCust)}/客${yoy[p.cd]?.salesYoY != null ? ` / 売上前年比${yoy[p.cd].salesYoY!.toFixed(0)}%${yoy[p.cd].partial ? "*" : ""}` : ""}`}</title>
            </circle>
            {labelIdx.has(p.cd) && (() => {
              const rad = r(p.sales), below = (labelIdx.get(p.cd)! % 2) === 1;
              return <text x={x(p.costRate)} y={y(p.tanka) + (below ? rad + 12 : -rad - 4)} className="ym-ptlab" textAnchor="middle">{nm(p.name)}</text>;
            })()}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function ProfitMap() {
  const [iniOnly, setIniOnly] = useState(true);
  const { points, medCost, medTanka } = useMemo(() => buildProfitMap(iniOnly), [iniOnly]);
  const counts = useMemo(() => pmCounts(points), [points]);
  const yoy = useMemo(() => Object.fromEntries(points.map((p) => [p.cd, storeYoy(p.name)])), [points]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "象限", "原価率%", "客単価", "粗利/客", "売上規模", `売上前年比%(${ABC_PREV_YEAR})`];
    const body = PM_ORDER.flatMap((q) => points.filter((p) => p.quad === q).map((p) => [nm(p.name), PM_INFO[q].label, p.costRate.toFixed(1), Math.round(p.tanka), Math.round(p.gpPerCust), Math.round(p.sales), yoy[p.cd]?.salesYoY != null ? yoy[p.cd]!.salesYoY!.toFixed(0) : ""]));
    downloadCsv(`利益ポジショニング_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>利益ポジショニングマップ</h2>
        <span className="sp">FW実測。<b>原価率 × 客単価</b>で全店を4象限に配置し、採算の構造を診断。優良店の勝ち筋を横展開に。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {points.length}店・区切りは中央値（原価率{medCost.toFixed(1)}%／客単価{yen(medTanka)}）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="ym-counts">
          {PM_ORDER.map((q) => (
            <div key={q} className={`ym-cnt ${PM_INFO[q].cls}`}>
              <span className="ym-cnt-dot" /><span className="ym-cnt-lab">{PM_INFO[q].label}</span><span className="ym-cnt-n">{counts[q]}<em>店</em></span>
            </div>
          ))}
        </div>
        <Scatter pts={points} medCost={medCost} medTanka={medTanka} onPick={open} yoy={yoy} />
        <div className="abc-note">※ ドットの大きさ＝売上規模。ラベルは売上上位12店。区切り線は全店中央値。粗利/客＝客単価(税抜)×(1−原価率)。各店の<b>売上前年比</b>（{ABC_PREV_YEAR}年比・部門別ABC／丼込み、イニシエート店）はドットのホバーと下部の象限リストに表示（*＝期中開業等で共通月比較）。業態で自然な原価率・客単価は異なるため参考値。ドットクリックで店舗360°。</div>
      </div>

      {PM_ORDER.map((q) => {
        const list = points.filter((p) => p.quad === q);
        if (!list.length) return null;
        return (
          <div key={q} className={`card ym-sec ${PM_INFO[q].cls}`}>
            <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="ym-cnt-dot" />{PM_INFO[q].label}<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{PM_INFO[q].angle}・{list.length}店</span>
            </h3>
            <div className="ym-action"><span className="ym-action-k">打ち手</span>{PM_INFO[q].action}</div>
            <div className="ym-list">
              {list.map((p) => (
                <button key={p.cd} className="ym-item" onClick={() => open(p.cd)}>
                  <span className="ym-it-nm">{nm(p.name)}</span>
                  <span className="ym-it-v">原価<b>{p.costRate.toFixed(1)}%</b></span>
                  <span className="ym-it-v">粗利/客<b>{yen(p.gpPerCust)}</b></span>
                  {yoy[p.cd]?.salesYoY != null
                    ? <span className="ym-it-v" title={`売上 前年同期比（${ABC_PREV_YEAR}年比）${yoy[p.cd]!.partial ? "・共通月で比較" : ""}`}>前年<b className={yoyCls(yoy[p.cd]!.salesYoY!)}>{yoy[p.cd]!.salesYoY!.toFixed(0)}%{yoy[p.cd]!.partial ? "*" : ""}</b></span>
                    : <span className="ym-it-v muted">前年—</span>}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

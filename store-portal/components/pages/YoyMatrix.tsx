"use client";
import { useMemo, useState } from "react";
import { buildYoyMatrix, quadCounts, QUAD_INFO, QUAD_ORDER, type Quad, type YmPoint } from "@/lib/yoyMatrix";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// 象限の色（WCAGはテキストをink、ドットに色）
const QUAD_FILL: Record<Quad, string> = { both: "var(--ok)", traffic: "var(--warn)", spend: "var(--blue)", dual: "var(--crit)" };

function Scatter({ pts, onPick }: { pts: YmPoint[]; onPick: (cd: string) => void }) {
  const W = 760, H = 440, PL = 52, PR = 18, PT = 30, PB = 40;
  const iw = W - PL - PR, ih = H - PT - PB;
  // 軸レンジ（データに合わせクランプ）
  const ks = pts.map((p) => p.kyakuYoy), ts = pts.map((p) => p.tankaYoy);
  const xLo = clamp(Math.floor((Math.min(100, ...ks) - 5) / 5) * 5, 50, 95);
  const xHi = clamp(Math.ceil((Math.max(100, ...ks) + 5) / 5) * 5, 105, 170);
  const yLo = clamp(Math.floor((Math.min(100, ...ts) - 3) / 2) * 2, 70, 98);
  const yHi = clamp(Math.ceil((Math.max(100, ...ts) + 3) / 2) * 2, 102, 130);
  const x = (v: number) => PL + ((clamp(v, xLo, xHi) - xLo) / (xHi - xLo)) * iw;
  const y = (v: number) => PT + ih - ((clamp(v, yLo, yHi) - yLo) / (yHi - yLo)) * ih;
  const x100 = x(100), y100 = y(100);
  const maxSales = Math.max(1, ...pts.map((p) => p.sales));
  const r = (s: number) => 4 + Math.sqrt(s / maxSales) * 7;
  // ラベルは売上上位12店のみ（混雑回避）
  const labeled = new Set(pts.slice(0, 12).map((p) => p.cd));
  const xticks = [], yticks = [];
  for (let v = xLo; v <= xHi; v += Math.round((xHi - xLo) / 6 / 5) * 5 || 10) xticks.push(v);
  for (let v = yLo; v <= yHi; v += Math.round((yHi - yLo) / 5 / 2) * 2 || 4) yticks.push(v);

  return (
    <div className="ym-chartwrap" tabIndex={0} role="group" aria-label="前年比マトリックス散布図（横スクロール可）">
      <svg viewBox={`0 0 ${W} ${H}`} className="ym-chart" role="img" aria-label="客数前年比×客単価前年比の散布図。各店を4象限に配置">
        {/* 象限の淡い背景 */}
        <rect x={PL} y={PT} width={x100 - PL} height={y100 - PT} className="ym-q ym-q-traffic" />
        <rect x={x100} y={PT} width={PL + iw - x100} height={y100 - PT} className="ym-q ym-q-both" />
        <rect x={PL} y={y100} width={x100 - PL} height={PT + ih - y100} className="ym-q ym-q-dual" />
        <rect x={x100} y={y100} width={PL + iw - x100} height={PT + ih - y100} className="ym-q ym-q-spend" />
        {/* 100%基準線 */}
        <line x1={x100} y1={PT} x2={x100} y2={PT + ih} className="ym-base" />
        <line x1={PL} y1={y100} x2={PL + iw} y2={y100} className="ym-base" />
        {/* 象限ラベル */}
        <text x={x100 + 6} y={PT + 13} className="ym-qlab">両輪好調 →</text>
        <text x={PL + 4} y={PT + 13} className="ym-qlab">↑単価・客数減＝集客課題</text>
        <text x={PL + 4} y={PT + ih - 5} className="ym-qlab">両面不振</text>
        <text x={x100 + 6} y={PT + ih - 5} className="ym-qlab">単価課題（客数増・単価減）</text>
        {/* 目盛 */}
        {xticks.map((v) => <text key={"x" + v} x={x(v)} y={H - 20} className="ym-tick" textAnchor="middle">{v}</text>)}
        {yticks.map((v) => <text key={"y" + v} x={PL - 8} y={y(v) + 3} className="ym-tick" textAnchor="end">{v}</text>)}
        <text x={PL + iw / 2} y={H - 4} className="ym-axlab" textAnchor="middle">客数 前年比(%)</text>
        <text x={14} y={PT + ih / 2} className="ym-axlab" textAnchor="middle" transform={`rotate(-90 14 ${PT + ih / 2})`}>客単価 前年比(%)</text>
        {/* ドット */}
        {pts.map((p) => (
          <g key={p.cd} className="ym-pt" onClick={() => onPick(p.cd)}>
            <circle cx={x(p.kyakuYoy)} cy={y(p.tankaYoy)} r={r(p.sales)} fill={QUAD_FILL[p.quad]} fillOpacity={0.55} stroke={QUAD_FILL[p.quad]} strokeWidth={1.5}>
              <title>{`${nm(p.name)}｜客数${p.kyakuYoy.toFixed(0)}% / 客単価${p.tankaYoy.toFixed(0)}% / 売上前年比${p.salesYoy.toFixed(0)}%`}</title>
            </circle>
            {labeled.has(p.cd) && <text x={x(p.kyakuYoy)} y={y(p.tankaYoy) - r(p.sales) - 3} className="ym-ptlab" textAnchor="middle">{nm(p.name)}</text>}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function YoyMatrix() {
  const [iniOnly, setIniOnly] = useState(true);
  const all = useMemo(() => buildYoyMatrix(), []);
  const pts = useMemo(() => (iniOnly ? all.filter((p) => p.ini) : all), [all, iniOnly]);
  const counts = useMemo(() => quadCounts(pts), [pts]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店舗", "象限", "客数前年比%", "客単価前年比%", "売上前年比%", "推奨販促"];
    const body = QUAD_ORDER.flatMap((q) => pts.filter((p) => p.quad === q).map((p) => [nm(p.name), QUAD_INFO[q].label, p.kyakuYoy.toFixed(1), p.tankaYoy.toFixed(1), p.salesYoy.toFixed(1), QUAD_INFO[q].action]));
    downloadCsv(`前年比マトリックス_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>前年比マトリックス</h2>
        <span className="sp">FW実測。<b>客数前年比 × 客単価前年比</b>で全店を4象限に配置し、不振が「集客」か「単価」かを診断。打ち手の方向付けに。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {pts.length}店（前年比が不連続な新店・再開店は除外）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="ym-counts">
          {QUAD_ORDER.map((q) => (
            <div key={q} className={`ym-cnt ${QUAD_INFO[q].cls}`}>
              <span className="ym-cnt-dot" /><span className="ym-cnt-lab">{QUAD_INFO[q].label}</span><span className="ym-cnt-n">{counts[q]}<em>店</em></span>
            </div>
          ))}
        </div>
        <Scatter pts={pts} onPick={open} />
        <div className="abc-note">※ 客単価前年比＝売上前年比÷客数前年比。ドットの大きさ＝売上規模。ラベルは売上上位12店。基準線は前年比100%。ドットクリックで店舗360°。</div>
      </div>

      {/* 象限別の打ち手 */}
      {QUAD_ORDER.map((q) => {
        const list = pts.filter((p) => p.quad === q);
        if (!list.length) return null;
        return (
          <div key={q} className={`card ym-sec ${QUAD_INFO[q].cls}`}>
            <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="ym-cnt-dot" />{QUAD_INFO[q].label}<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{QUAD_INFO[q].angle}・{list.length}店</span>
            </h3>
            <div className="ym-action"><span className="ym-action-k">推奨販促</span>{QUAD_INFO[q].action}</div>
            <div className="ym-list">
              {list.map((p) => (
                <button key={p.cd} className="ym-item" onClick={() => open(p.cd)}>
                  <span className="ym-it-nm">{nm(p.name)}</span>
                  <span className="ym-it-v">客数<b className={p.kyakuYoy >= 100 ? "fc-up" : "fc-down"}>{p.kyakuYoy.toFixed(0)}%</b></span>
                  <span className="ym-it-v">客単価<b className={p.tankaYoy >= 100 ? "fc-up" : "fc-down"}>{p.tankaYoy.toFixed(0)}%</b></span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

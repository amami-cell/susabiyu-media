"use client";
import { useMemo, useState } from "react";
import { buildKpiTree, type FactorBranch } from "@/lib/kpiTree";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const jp = (n: number) => Math.abs(Math.round(n)).toLocaleString();
const sgnYen = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + "¥" + jp(n);
const yen = (n: number) => "¥" + jp(n);
const oku = (n: number) => { const a = Math.abs(n); return a >= 1e8 ? (n / 1e8).toFixed(2) + "億" : a >= 1e4 ? Math.round(n / 1e4).toLocaleString() + "万" : Math.round(n).toLocaleString(); };
const pctCls = (p: number) => (p >= 100.5 ? "fc-up" : p <= 99.5 ? "fc-down" : "");

export default function KpiTree() {
  const [activeOnly, setActiveOnly] = useState(true);
  const [iniOnly, setIniOnly] = useState(false);
  const t = useMemo(() => buildKpiTree({ activeOnly, iniOnly }), [activeOnly, iniOnly]);
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));
  const { S0, S1, kFactor, tFactor, dS } = t.totals;

  // ウォーターフォール座標（前年＝基準0 とした「変化」スケール。要因差が総額に対し極小のため）
  const W = 760, H = 300, mL = 8, mR = 8, mT = 30, mB = 56;
  const plotW = W - mL - mR, plotH = H - mT - mB;
  const cum1 = kFactor, cum2 = dS; // 前年基準からの累積
  const pts = [0, cum1, cum2];
  const hiV = Math.max(...pts), loV = Math.min(...pts);
  const pad = (hiV - loV) * 0.16 || 1;
  const vHi = hiV + pad, vLo = loV - pad;
  const y = (v: number) => mT + plotH * (1 - (v - vLo) / (vHi - vLo));
  const zeroY = y(0);
  const colW = plotW / 4 * 0.52, gap = plotW / 4;
  const cx = (i: number) => mL + gap * i + (gap - colW) / 2;
  const steps = [
    { lab: "前年売上", val: oku(S0), botsub: `${ABC_PREV_YEAR}年（基準）`, base: 0, top: 0, kind: "ref" as const },
    { lab: "客数要因", val: sgnYen(kFactor), botsub: "要因", base: 0, top: cum1, kind: kFactor >= 0 ? "up" as const : "down" as const },
    { lab: "客単価要因", val: sgnYen(tFactor), botsub: "要因", base: cum1, top: cum2, kind: tFactor >= 0 ? "up" as const : "down" as const },
    { lab: "今年売上", val: sgnYen(dS), botsub: oku(S1) + " (2026)", base: 0, top: cum2, kind: "net" as const },
  ];
  const connY = [0, cum1, cum2];

  const exportCsv = () => {
    const head = ["区分", "金額", "説明"];
    const body = [
      ["前年売上", String(Math.round(S0)), `${ABC_PREV_YEAR}年・${t.n}店`],
      ["客数要因", String(Math.round(kFactor)), "前年単価のまま客数が動いた分"],
      ["客単価要因", String(Math.round(tFactor)), "今年客数のもとで単価が動いた分"],
      ["今年売上", String(Math.round(S1)), "2026年"],
      ["売上前年差", String(Math.round(dS)), "客数要因＋客単価要因"],
    ];
    downloadCsv(`KPI分解_${todayTag()}`, [head, ...body]);
  };

  const Branch = ({ b, label, hue }: { b: FactorBranch; label: string; hue: "k" | "t" }) => {
    const mag = Math.max(1, Math.abs(b.posSum), Math.abs(b.negSum));
    const Chip = ({ s }: { s: FactorBranch["posStores"][0] }) => (
      <button className="kt-chip" onClick={() => open(s.cd)} aria-label={`${nm(s.name)} の店舗360°を開く`}>
        <span className="kt-chip-nm">{s.ini ? "◆ " : ""}{nm(s.name)}</span>
        <span className={`kt-chip-v ${s.v >= 0 ? "pos" : "neg"}`}>{sgnYen(s.v)}</span>
      </button>
    );
    return (
      <div className={`card kt-branch ${hue}`}>
        <div className="kt-branch-h">
          <span className="kt-branch-lab">{label}</span>
          <span className={`kt-branch-tot ${b.total >= 0 ? "fc-up" : "fc-down"}`}>{sgnYen(b.total)}</span>
        </div>
        <div className="kt-split" aria-hidden="true">
          <span className="kt-split-neg" style={{ flex: Math.abs(b.negSum) / mag || 0.001 }} title={`マイナス寄与 ${sgnYen(b.negSum)}`} />
          <span className="kt-split-pos" style={{ flex: Math.abs(b.posSum) / mag || 0.001 }} title={`プラス寄与 ${sgnYen(b.posSum)}`} />
        </div>
        <div className="kt-sub">
          <div className="kt-sub-col">
            <div className="kt-sub-h pos">プラス寄与 <b>{sgnYen(b.posSum)}</b></div>
            <div className="kt-chips">{b.posStores.slice(0, 5).map((s) => <Chip key={s.cd} s={s} />)}{!b.posStores.length && <span className="muted" style={{ fontSize: 12 }}>該当なし</span>}</div>
          </div>
          <div className="kt-sub-col">
            <div className="kt-sub-h neg">マイナス寄与 <b>{sgnYen(b.negSum)}</b></div>
            <div className="kt-chips">{b.negStores.slice(0, 5).map((s) => <Chip key={s.cd} s={s} />)}{!b.negStores.length && <span className="muted" style={{ fontSize: 12 }}>該当なし</span>}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>KPI分解ツリー</h2>
        <span className="sp">売上＝<b>客数 × 客単価</b>。売上の前年差を「客数要因」と「客単価要因」へ厳密分解（残差ゼロ）し、各要因をプラス/マイナス寄与店へ枝分かれ。FW実測スナップショット。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          <span className="hm-seg" role="group" aria-label="対象">
            <button className={!iniOnly ? "on" : ""} onClick={() => setIniOnly(false)}>全社</button>
            <button className={iniOnly ? "on" : ""} onClick={() => setIniOnly(true)}>イニシエートのみ</button>
          </span>
          <label className="kt-check"><input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />稼働店のみ（税込売上3千万円以上）</label>
          <span className="muted" style={{ fontSize: 12, marginLeft: "auto" }}>対象{t.n}店</span>
        </div>

        {/* 全社ブリッジ（ウォーターフォール） */}
        <div className="kt-bridge-head">
          売上前年差 <b className={dS >= 0 ? "fc-up" : "fc-down"}>{sgnYen(dS)}</b>
          <span className="kt-yoy">売上 <b className={pctCls(t.yoySalesPct)}>{t.yoySalesPct.toFixed(1)}%</b></span>
          <span className="kt-yoy">客数 <b className={pctCls(t.yoyKyakuPct)}>{t.yoyKyakuPct.toFixed(1)}%</b></span>
          <span className="kt-yoy">客単価 <b className={pctCls(t.yoyTankaPct)}>{t.yoyTankaPct.toFixed(1)}%</b></span>
        </div>
        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="売上前年差ブリッジ（前年→客数要因→客単価要因→今年）">
          <svg className="kt-wf" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`前年売上${oku(S0)}円を基準に、客数要因${sgnYen(kFactor)}、客単価要因${sgnYen(tFactor)}、合計で売上前年差${sgnYen(dS)}（今年${oku(S1)}円）`}>
            {/* 前年水準（ゼロ基準線） */}
            <line x1={mL} y1={zeroY} x2={W - mR} y2={zeroY} className="kt-wf-zero" />
            {connY.map((v, i) => (
              <line key={i} x1={cx(i) + colW} y1={y(v)} x2={cx(i + 1)} y2={y(v)} className="kt-wf-conn" />
            ))}
            {steps.map((s, i) => {
              const yTop = y(s.top), yBase = y(s.base);
              const top = Math.min(yTop, yBase), h = Math.max(2, Math.abs(yBase - yTop));
              const isRef = s.kind === "ref";
              const barY = isRef ? zeroY - 2 : top;
              const barH = isRef ? 4 : h;
              const labelY = (isRef ? zeroY : top) - 7;
              return (
                <g key={i}>
                  <rect x={cx(i)} y={barY} width={colW} height={barH} rx={isRef ? 2 : 3} className={`kt-wf-bar ${s.kind}`} />
                  <text x={cx(i) + colW / 2} y={labelY} className="kt-wf-val" textAnchor="middle">{s.val}</text>
                  <text x={cx(i) + colW / 2} y={H - mB + 22} className="kt-wf-lab" textAnchor="middle">{s.lab}</text>
                  <text x={cx(i) + colW / 2} y={H - mB + 39} className="kt-wf-sub" textAnchor="middle">{s.botsub}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="pp-legend" style={{ marginTop: 4 }}>
          <span><i className="pp-lg" style={{ background: "var(--muted)" }} />前年水準（基準）</span>
          <span><i className="pp-lg" style={{ background: "var(--ok)" }} />増加要因</span>
          <span><i className="pp-lg" style={{ background: "var(--crit)" }} />減少要因</span>
          <span><i className="pp-lg" style={{ background: "var(--blue)" }} />売上前年差（合計）</span>
        </div>
      </div>

      <div className="kt-tree">
        <Branch b={t.kyaku} label="客数要因" hue="k" />
        <Branch b={t.tanka} label="客単価要因" hue="t" />
      </div>

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 客数要因＝(今年客数−前年客数)×前年客単価。客単価要因＝(今年客単価−前年客単価)×今年客数。両者の和は売上前年差に一致（残差ゼロ）。前年比は対象店合算の加重値。各要因は店舗ごとの寄与に分解でき、プラス/マイナスの主因店が一目でわかる。クリックで店舗360°。</div>
      </div>
    </div>
  );
}

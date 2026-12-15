"use client";
import { useEffect, useMemo, useState } from "react";
import { computeYoyRows, yoyTotals, yoyType, YOY_TYPE_LABEL, type YoyRow } from "@/lib/yoyBreak";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
// 金額の日本語表記（億/万）
const jp = (n: number) => {
  const a = Math.abs(Math.round(n));
  return a >= 1e8 ? (a / 1e8).toFixed(2).replace(/\.?0+$/, "") + "億" : Math.round(a / 1e4).toLocaleString() + "万";
};
const sgnYen = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + "¥" + jp(n);
const yen = (n: number) => "¥" + jp(n);

function useMobile() {
  const [m, setM] = useState(false);
  useEffect(() => { const mq = window.matchMedia("(max-width: 700px)"); const on = () => setM(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  return m;
}
function niceNum(range: number, round: boolean) { const exp = Math.floor(Math.log10(range || 1)); const f = range / 10 ** exp; const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10); return nf * 10 ** exp; }
function ticksOf(lo: number, hi: number, n = 5) { const step = niceNum(niceNum(hi - lo, false) / (n - 1), true); const out: number[] = []; for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(6)); return out; }

type SortKey = "ds-desc" | "ds-asc" | "abs";

export default function YoyBreakdown() {
  const mobile = useMobile();
  const [activeOnly, setActiveOnly] = useState(true);
  const [iniOnly, setIniOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("ds-desc");
  const [sel, setSel] = useState<string | null>(null);

  const rowsAll = useMemo(() => computeYoyRows({ activeOnly }), [activeOnly]);
  const totals = useMemo(() => yoyTotals(rowsAll), [rowsAll]);

  const rows = useMemo(() => {
    let r = iniOnly ? rowsAll.filter((x) => x.ini) : rowsAll;
    r = [...r];
    if (sort === "ds-desc") r.sort((a, b) => b.dS - a.dS);
    else if (sort === "ds-asc") r.sort((a, b) => a.dS - b.dS);
    else r.sort((a, b) => Math.abs(b.dS) - Math.abs(a.dS));
    return r;
  }, [rowsAll, iniOnly, sort]);

  // 選択店（ウォーターフォール用）：既定は最もΔSが大きく動いた店
  const selRow = useMemo(() => {
    if (sel) { const f = rowsAll.find((r) => r.cd === sel); if (f) return f; }
    return [...rowsAll].sort((a, b) => Math.abs(b.dS) - Math.abs(a.dS))[0] ?? null;
  }, [sel, rowsAll]);

  const maxAbs = useMemo(() => Math.max(1, ...rows.map((r) => Math.max(Math.abs(r.kFactor), Math.abs(r.tFactor)))), [rows]);

  const openDrawer = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["店名", "イニシエート", "今年売上(税込)", "前年売上", "売上前年差", "客数要因", "客単価要因", "前年比売上%", "前年比客数%", "今年客数", "前年客数", "今年客単価", "前年客単価", "型"];
    const body = rows.map((r) => [nm(r.name), r.ini ? "○" : "", Math.round(r.S1), Math.round(r.S0), Math.round(r.dS), Math.round(r.kFactor), Math.round(r.tFactor), r.yoySales.toFixed(1), r.yoyKyaku.toFixed(1), Math.round(r.K1), Math.round(r.K0), Math.round(r.T1), Math.round(r.T0), YOY_TYPE_LABEL[yoyType(r)]]);
    downloadCsv(`売上前年差分解_${todayTag()}`, [head, ...body]);
  };

  // 全社サマリーの横バー（客数要因/客単価要因）
  const sumMax = Math.max(Math.abs(totals.kFactor), Math.abs(totals.tFactor), 1);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>売上前年差の要因分解</h2>
        <span className="sp">稼働{totals.n}店・FW実データ（{rowsAll[0] ? "期間 " + (FW_SNAPSHOTS[rowsAll[0].cd]?.period ?? "") : ""}・税込）／売上の前年差を「客数要因 × 客単価要因」に分解</span>
      </div>

      {/* 全社サマリー */}
      <div className="card yb-sum">
        <div className="yb-sum-h">🏢 全社サマリー（{totals.n}店合計）</div>
        <div className="yb-sum-grid">
          <div className="yb-sum-net">
            <div className="k">売上 前年差</div>
            <div className={`v ${totals.dS >= 0 ? "up" : "down"}`}>{totals.dS >= 0 ? "▲" : "▼"}{sgnYen(totals.dS)}</div>
            <div className="s">前年 {yen(totals.S0)} → 今年 {yen(totals.S1)}</div>
          </div>
          <div className="yb-sum-bars">
            <div className="yb-sum-row">
              <span className="yb-lab"><i className="yb-dot yb-k" />客数要因</span>
              <span className="yb-mini"><i className="yb-mini-z" /><i className={`yb-mini-b yb-k ${totals.kFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${Math.abs(totals.kFactor) / sumMax * 50}%` }} /></span>
              <span className={`yb-val ${totals.kFactor >= 0 ? "up" : "down"}`}>{sgnYen(totals.kFactor)}</span>
            </div>
            <div className="yb-sum-row">
              <span className="yb-lab"><i className="yb-dot yb-t" />客単価要因</span>
              <span className="yb-mini"><i className="yb-mini-z" /><i className={`yb-mini-b yb-t ${totals.tFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${Math.abs(totals.tFactor) / sumMax * 50}%` }} /></span>
              <span className={`yb-val ${totals.tFactor >= 0 ? "up" : "down"}`}>{sgnYen(totals.tFactor)}</span>
            </div>
          </div>
        </div>
        <div className="yb-sum-read">
          {(() => {
            const k = totals.kFactor, t = totals.tFactor;
            const name = (x: number) => (x >= 0 ? "プラス" : "マイナス");
            let msg: string;
            if (k >= 0 && t < 0) msg = `全社では客数は取れている（${name(k)}）が、客単価の低下（${name(t)}）が売上を押し下げている。打ち手は「単価向上（高単価メニュー・セット・コース誘導）」が中心。`;
            else if (k < 0 && t >= 0) msg = `全社では客単価は保てている（${name(t)}）が、客数の減少（${name(k)}）が効いている。打ち手は「集客（販促・予約導線）」が中心。`;
            else if (k < 0 && t < 0) msg = `客数・客単価ともマイナス。集客と単価の両面でテコ入れが必要。`;
            else msg = `客数・客単価とも前年を上回り、両輪で伸長。`;
            return <><b>読み取り：</b>{msg}</>;
          })()}
        </div>
      </div>

      {/* 店別ウォーターフォール */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 12, flexWrap: "wrap" }}>
          <label className="abc-field"><span>店舗（前年→今年の内訳）</span>
            <select value={selRow?.cd ?? ""} onChange={(e) => setSel(e.target.value || null)}>
              {[...rowsAll].sort((a, b) => Math.abs(b.dS) - Math.abs(a.dS)).map((r) => <option key={r.cd} value={r.cd}>{nm(r.name)}{r.ini ? "（ｲﾆｼｴｰﾄ）" : ""}</option>)}
            </select>
          </label>
          {selRow && <button className="exp-btn" style={{ alignSelf: "flex-end" }} onClick={() => openDrawer(selRow.cd)}><Icon name="Maximize2" size={12} />360°で詳しく</button>}
        </div>
        {selRow && <Waterfall r={selRow} mobile={mobile} />}
      </div>

      {/* 全店ランキング */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <label className="abc-field"><span>並び替え</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="ds-desc">売上前年差（増→減）</option>
              <option value="ds-asc">売上前年差（減→増）</option>
              <option value="abs">変動の大きい順</option>
            </select>
          </label>
          <label className="yb-toggle"><input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />稼働店のみ（税込3千万↑）</label>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエート{rowsAll.filter((r) => r.ini).length}店のみ</label>
          <span className="yb-leg">
            <span className="yb-leg-i"><i className="yb-dot yb-k" />客数要因</span>
            <span className="yb-leg-i"><i className="yb-dot yb-t" />客単価要因</span>
            <span className="yb-leg-i" style={{ color: "var(--faint)" }}>← 減 ｜ 増 →</span>
          </span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV（{rows.length}店）</button>
          </span>
        </div>

        <div className="yb-list">
          {rows.map((r, i) => {
            const t = yoyType(r);
            const kPct = Math.abs(r.kFactor) / maxAbs * 50, tPct = Math.abs(r.tFactor) / maxAbs * 50;
            return (
              <button key={r.cd} className={`yb-row${selRow?.cd === r.cd ? " on" : ""}`} onClick={() => setSel(r.cd)} title="クリックで上の内訳を切替">
                <span className="yb-rank">{i + 1}</span>
                <span className="yb-nm">{nm(r.name)}<small>{r.ini ? "◆ " : ""}{YOY_TYPE_LABEL[t]}</small></span>
                <span className="yb-bars" aria-hidden>
                  <i className="yb-zero" />
                  <i className={`yb-bar yb-k ${r.kFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${kPct}%` }} title={`客数要因 ${sgnYen(r.kFactor)}`} />
                  <i className={`yb-bar yb-t ${r.tFactor >= 0 ? "pos" : "neg"}`} style={{ width: `${tPct}%` }} title={`客単価要因 ${sgnYen(r.tFactor)}`} />
                </span>
                <span className="yb-metrics">
                  <span className={`yb-net ${r.dS >= 0 ? "up" : "down"}`}>{r.dS >= 0 ? "▲" : "▼"}{sgnYen(r.dS)}</span>
                  <span className="yb-split"><em className="yb-k">客数{sgnYen(r.kFactor)}</em><em className="yb-t">単価{sgnYen(r.tFactor)}</em></span>
                </span>
                <span className="yb-go" role="button" tabIndex={-1} onClick={(e) => { e.stopPropagation(); openDrawer(r.cd); }} title="360°ドロワーを開く"><Icon name="Maximize2" size={13} /></span>
              </button>
            );
          })}
        </div>
        <div className="tr-note">※ 売上＝客数×客単価。客数要因＝(今年客数−前年客数)×前年客単価、客単価要因＝(今年客単価−前年客単価)×今年客数。両要因の和は売上前年差に一致（残差ゼロ）。FW期間集計・税込。前年比が取得できない店は対象外。</div>
      </div>
    </div>
  );
}

function Waterfall({ r, mobile }: { r: YoyRow; mobile: boolean }) {
  const steps = [
    { key: "s0", label: "前年売上", kind: "total" as const, base: 0, val: r.S0 },
    { key: "k", label: "客数要因", kind: "delta" as const, base: r.S0, val: r.kFactor },
    { key: "t", label: "客単価要因", kind: "delta" as const, base: r.S0 + r.kFactor, val: r.tFactor },
    { key: "s1", label: "今年売上", kind: "total" as const, base: 0, val: r.S1 },
  ];
  const cum = [r.S0, r.S0 + r.kFactor, r.S1];
  const peak = Math.max(r.S0, r.S1, ...cum);
  const W = mobile ? 480 : 760, H = mobile ? 300 : 320, M = { t: 24, r: 16, b: 46, l: mobile ? 52 : 64 };
  const PW = W - M.l - M.r, PH = H - M.t - M.b;
  const hi = peak * 1.08, lo = 0;
  const tk = ticksOf(lo, hi, 5);
  const domHi = Math.max(tk[tk.length - 1], hi);
  const y = (v: number) => M.t + (1 - v / domHi) * PH;
  const n = steps.length;
  const bw = PW / n * 0.56;
  const cx = (i: number) => M.l + (i + 0.5) * (PW / n);

  return (
    <div className="yb-wf-wrap">
      <div className="yb-wf-head">
        <b>{nm(r.name)}</b>
        <span className={`yb-wf-net ${r.dS >= 0 ? "up" : "down"}`}>売上前年差 {r.dS >= 0 ? "▲" : "▼"}{sgnYen(r.dS)}（前年比{r.yoySales.toFixed(1)}%）</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`yb-wf${mobile ? " yb-wf-m" : ""}`} role="img" aria-label={`${nm(r.name)}の売上前年差ウォーターフォール`}>
        {tk.map((t) => <line key={"g" + t} x1={M.l} y1={y(t)} x2={M.l + PW} y2={y(t)} className="tr-grid" />)}
        {tk.map((t) => <text key={"tk" + t} x={M.l - 8} y={y(t) + 4} className="tr-tick" textAnchor="end">{t === 0 ? "0" : yen(t)}</text>)}
        {/* コネクタ */}
        {[0, 1, 2].map((i) => <line key={"c" + i} x1={cx(i) + bw / 2} y1={y(cum[i])} x2={cx(i + 1) - bw / 2} y2={y(cum[i])} className="yb-wf-conn" />)}
        {steps.map((s, i) => {
          const top = s.kind === "total" ? y(s.val) : y(Math.max(s.base, s.base + s.val));
          const bot = s.kind === "total" ? y(0) : y(Math.min(s.base, s.base + s.val));
          const cls = s.kind === "total" ? "tot" : s.key === "k" ? "yb-k" : "yb-t";
          const h = Math.max(1, bot - top);
          const lblVal = s.kind === "total" ? yen(s.val) : sgnYen(s.val);
          return (
            <g key={s.key}>
              <rect x={cx(i) - bw / 2} y={top} width={bw} height={h} rx={3} className={`yb-wf-bar ${cls}${s.kind === "delta" && s.val < 0 ? " neg" : ""}`} />
              <text x={cx(i)} y={top - 7} className="yb-wf-vlabel" textAnchor="middle">{lblVal}</text>
              <text x={cx(i)} y={M.t + PH + 18} className="tr-tick" textAnchor="middle">{s.label}</text>
            </g>
          );
        })}
      </svg>
      <div className="yb-wf-sub">
        <span>客数 {Math.round(r.K0).toLocaleString()}人 → {Math.round(r.K1).toLocaleString()}人（{r.yoyKyaku.toFixed(1)}%）</span>
        <span>客単価 ¥{Math.round(r.T0).toLocaleString()} → ¥{Math.round(r.T1).toLocaleString()}（{(r.T1 / r.T0 * 100).toFixed(1)}%）</span>
      </div>
    </div>
  );
}

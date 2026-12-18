"use client";
import { useMemo, useState } from "react";
import { seriesFor, MW_STORES, MW_WEEKS, MW_STRAT, type ItemSeries } from "@/lib/menuWeekly";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const num = (n: number) => Math.round(n).toLocaleString();

function Spark({ s }: { s: ItemSeries }) {
  const W = 260, H = 70, PL = 4, PR = 4, PT = 8, PB = 14;
  const iw = W - PL - PR, ih = H - PT - PB;
  const max = Math.max(1, ...s.weekly), min = Math.min(...s.weekly);
  const x = (i: number) => PL + (s.weekly.length <= 1 ? 0 : (i / (s.weekly.length - 1)) * iw);
  const y = (v: number) => PT + ih - ((v - min) / Math.max(1, max - min)) * ih;
  const pts = s.weekly.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const last = s.weekly.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mw-spark" role="img" aria-label={`${nm(s.name)}の週次出数推移`}>
      <polyline points={pts} className="mw-line" fill="none" />
      {s.weekly.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 3 : 1.6} className={i === last ? "mw-dot-last" : "mw-dot"} />)}
      <text x={x(0)} y={H - 3} className="mw-wk" textAnchor="start">{MW_WEEKS[0]}</text>
      <text x={x(last)} y={H - 3} className="mw-wk" textAnchor="end">{MW_WEEKS[last]}</text>
    </svg>
  );
}

export default function MenuWeekly() {
  const [cd, setCd] = useState<string>("all");
  const items = useMemo(() => seriesFor(cd), [cd]);
  const scopeName = cd === "all" ? "全社" : nm(MW_STORES.find((s) => s.cd === cd)?.name ?? "");

  const exportCsv = () => {
    const head = ["戦略商品", ...MW_WEEKS, "計", "前半→後半%"];
    const body = items.map((s) => [s.name, ...s.weekly, s.total, s.trendPct != null ? s.trendPct.toFixed(0) : ""]);
    downloadCsv(`週別メニュー推移_${cd === "all" ? "全社" : cd}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>週別メニュー販売数推移</h2>
        <span className="sp">FW実測（週次）。戦略商品（看板料理）の<b>週ごとの出数推移</b>を追跡。販促した商品が実際に伸びているかを確認。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
          <label className="abc-field"><span>対象</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              <option value="all">全社</option>
              {MW_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <span className="muted" style={{ fontSize: 12 }}>{scopeName}・直近{MW_WEEKS.length}週（{MW_WEEKS[0]}〜{MW_WEEKS[MW_WEEKS.length - 1]}）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
      </div>

      <div className="mw-grid">
        {items.map((s) => {
          const up = s.trendPct != null && s.trendPct >= 100;
          return (
            <div key={s.name} className="card mw-card">
              <div className="mw-head">
                <span className="mw-name">{s.name}</span>
                {s.trendPct == null ? <span className="mw-tr muted">—</span>
                  : <span className={`mw-tr ${up ? "up" : "down"}`}>{up ? "▲" : "▼"}{Math.abs(s.trendPct - 100).toFixed(0)}%</span>}
              </div>
              <div className="mw-sub">計{num(s.total)}食<span className="muted"> ・前半→後半</span></div>
              <Spark s={s} />
            </div>
          );
        })}
      </div>

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 戦略商品＝「戦略商品の店舗比較」で抽出した多店舗共通の看板料理。推移は直近{MW_WEEKS.length}週の週次出数（月〜日）。▲▼＝前半3週平均に対する後半3週平均の変化。{scopeName}が対象。販促施策の前後でこの推移を見れば、商品の伸びを確認できます。</div>
      </div>
    </div>
  );
}

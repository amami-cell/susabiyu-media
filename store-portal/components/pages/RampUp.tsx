"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { buildRampUp } from "@/lib/rampUp";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";

export default function RampUp() {
  const r = useMemo(() => buildRampUp(), []);

  const exportCsv = () => {
    const head = ["店舗", "イニ", "開業月(2026内)", "稼働月数", "新店", "初月売上", "直近3ヶ月平均", "初月→直近%", "成熟店比%"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", `${s.openMonth}月`, s.monthsOpen, s.isNew2026 ? "○" : "", s.firstSales, s.recentAvg, s.growthPct ?? "", s.maturity ?? ""]);
    downloadCsv(`期中オープン店_成長カーブ_${todayTag()}`, [head, ...body]);
  };

  const allMonths = Array.from({ length: 11 }, (_, i) => i + 1);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>期中オープン店 成長カーブ</h2>
        <span className="sp">
          2026年に立ち上がった店・期の途中から売上が立った店を検出し、月次売上の<b>立ち上がり</b>を可視化。
          <b>成熟店の月商中央値（{man(r.matureMedianMonthly)}）</b>を基準に到達度も表示します。期中オープン{r.count}店。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {r.count === 0 ? (
        <div className="card"><div className="roi-note">期中オープン・途中稼働と判定される店はありませんでした（全店が通年稼働、または前年実績あり）。</div></div>
      ) : (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🌱</span>立ち上がりカーブ（新しい順）</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {r.rows.map((s) => {
              const mx = Math.max(1, ...s.months.map((m) => m.sales), r.matureMedianMonthly);
              return (
                <div key={s.cd} style={{ borderTop: "1px solid var(--card-bd)", paddingTop: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                    <StoreName cd={s.cd} name={s.name} ini={s.ini} />
                    {s.isNew2026 ? <span className="roi-pill" style={{ color: "var(--blue)" }}>新店(前年なし)</span> : <span className="roi-pill" style={{ color: "var(--muted)" }}>{s.openMonth}月〜</span>}
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>稼働{s.monthsOpen}ヶ月</span>
                    <span style={{ marginLeft: "auto", display: "flex", gap: 14, fontSize: 12 }}>
                      <span>初月→直近 <b style={{ color: (s.growthPct ?? 0) >= 0 ? "var(--ok)" : "var(--crit)" }}>{s.growthPct != null ? (s.growthPct >= 0 ? "+" : "") + s.growthPct + "%" : "—"}</b></span>
                      <span>成熟店比 <b style={{ color: (s.maturity ?? 0) >= 90 ? "var(--ok)" : (s.maturity ?? 0) >= 60 ? "var(--warn)" : "var(--crit)" }}>{s.maturity != null ? s.maturity + "%" : "—"}</b></span>
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 70, position: "relative" }}>
                    {/* 成熟店中央値ライン */}
                    <div style={{ position: "absolute", left: 0, right: 0, bottom: `${(r.matureMedianMonthly / mx) * 70}px`, borderTop: "1px dashed var(--muted)", opacity: 0.6 }} title={`成熟店中央値 ${man(r.matureMedianMonthly)}`} />
                    {allMonths.map((m) => {
                      const mo = s.months.find((x) => x.m === m);
                      const v = mo?.sales ?? 0;
                      return (
                        <div key={m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }} title={`${m}月 ${mo?.active ? man(v) : "稼働なし"}`}>
                          <span style={{ width: "72%", height: `${(v / mx) * 100}%`, background: mo?.active ? "var(--blue)" : "var(--surface2)", borderRadius: "2px 2px 0 0", minHeight: v > 0 ? 2 : 0 }} />
                          <span style={{ fontSize: 9, color: "var(--faint)", marginTop: 2 }}>{m}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="roi-note" style={{ marginTop: 10 }}>
            点線＝成熟店の月商中央値。立ち上がり途上の店は、成熟店比が低いうちは原価率・人件費率が高めに出やすいため、他の原価/FLページでは「期中」である点を加味して評価してください。
          </div>
        </div>
      )}
    </div>
  );
}

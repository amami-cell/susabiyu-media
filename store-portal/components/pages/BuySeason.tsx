"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildBuySeason, type BsMonth } from "@/lib/buySeason";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Store360Button } from "../Store360";

// 売上指数(青) vs 仕入指数(紫) を月ごとに重ね、ズレ(仕入−売上)を表示
function SeasonChart({ months }: { months: BsMonth[] }) {
  if (!months.length) return null;
  const mx = Math.max(100, ...months.flatMap((m) => [m.salesIdx, m.buyIdx]));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--muted)" }}>
        <span style={{ width: 30 }} />
        <span style={{ flex: 1 }}>指数（上段<span style={{ color: "var(--blue)" }}>売上</span>／下段<span style={{ color: "var(--purple)" }}>仕入</span>・各自平均=100）</span>
        <span style={{ width: 90, textAlign: "right" }}>ズレ(仕入−売上)</span>
      </div>
      {months.map((m) => (
        <div key={m.m} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 30, fontSize: 12, color: "var(--muted)", textAlign: "right" }}>{m.m}月</span>
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }} title={`${m.m}月 売上指数${m.salesIdx} / 仕入指数${m.buyIdx}`}>
            <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
              <span style={{ width: `${(m.salesIdx / mx) * 100}%`, background: "var(--blue)" }} /></span>
            <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
              <span style={{ width: `${(m.buyIdx / mx) * 100}%`, background: "var(--purple)" }} /></span>
          </span>
          <span style={{ width: 90, textAlign: "right", fontSize: 12, fontWeight: 700, color: m.divg > 10 ? "var(--crit)" : m.divg < -10 ? "var(--ok)" : "var(--muted)" }}>
            {(m.divg >= 0 ? "+" : "▲") + Math.abs(m.divg).toFixed(0) + "pt"}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function BuySeason() {
  const r = useMemo(() => buildBuySeason(), []);
  const [selCd, setSelCd] = useState<string>(r.rows[0]?.cd ?? "");
  const sel = r.rows.find((s) => s.cd === selCd) ?? r.rows[0];

  const exportCsv = () => {
    const head = ["区分", ...r.months.map((m) => `${m}月`)];
    const sRow = ["全社_売上指数", ...r.months.map((m) => r.company.find((c) => c.m === m)?.salesIdx ?? "")];
    const bRow = ["全社_仕入指数", ...r.months.map((m) => r.company.find((c) => c.m === m)?.buyIdx ?? "")];
    downloadCsv(`季節性_売上vs仕入_${todayTag()}`, [head, sRow, bRow]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>季節性プロファイル（売上 vs 実仕入）</h2>
        <span className="sp">
          月別の<b>売上指数</b>と<b>実仕入指数</b>（各自平均=100）を重ね、季節の山谷に対して仕入が<b>先行／遅行</b>しているズレを可視化。
          売上に対して仕入が突出する月＝<b>買いすぎ・在庫化</b>の候補です（既存「季節需要カーブ」は売上のみ。本ページは仕入の季節性を重ねます・{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🌀</span>全社 季節カーブ（売上指数 vs 仕入指数）</h3>
        <SeasonChart months={r.company} />
        <div className="roi-note" style={{ marginTop: 10 }}>
          <span style={{ color: "var(--crit)" }}>＋pt（仕入が売上を上回る月）</span>＝需要以上に仕入れている（在庫化・買いすぎの候補）。
          <span style={{ color: "var(--ok)" }}>▲pt</span>＝仕入を絞れている、または在庫消化の月。恒常的に＋の月は発注基準の見直し余地。
        </div>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <div className="roi-title"><Icon name="TrendingUp" size={15} /><b>店舗別 季節カーブ：{sel?.name}</b>{sel?.ini ? <span className="roi-badge" style={{ marginLeft: 6 }}>ini</span> : null}</div>
          <span className="abc-field" style={{ marginLeft: "auto", maxWidth: 240 }}>
            <select value={selCd} onChange={(e) => setSelCd(e.target.value)} aria-label="店舗を選択">
              {r.rows.map((s) => (
                <option key={s.cd} value={s.cd}>{s.name}（最大ズレ+{Math.round(s.maxOver?.divg ?? 0)}pt）</option>
              ))}
            </select>
          </span>
          <Store360Button cd={selCd} />
        </div>
        {sel && (
          <>
            <div className="roi-sum" style={{ marginTop: 4 }}>
              <div className="roi-sum-c"><div className="roi-sum-v">{sel.peakSalesM}月</div><div className="roi-sum-k">売上ピーク</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v">{sel.peakBuyM}月</div><div className="roi-sum-k">仕入ピーク</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sel.leadLag === 0 ? "var(--ok)" : "var(--warn)" }}>{sel.leadLag > 0 ? `+${sel.leadLag}ヶ月` : sel.leadLag < 0 ? `${sel.leadLag}ヶ月` : "一致"}</div><div className="roi-sum-k">仕入ピークのズレ</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: (sel.maxOver?.divg ?? 0) > 10 ? "var(--crit)" : "var(--muted)" }}>{sel.maxOver ? `${sel.maxOver.m}月 +${Math.round(sel.maxOver.divg)}` : "—"}</div><div className="roi-sum-k">最大の買いすぎ月</div></div>
            </div>
            <div style={{ marginTop: 12 }}><SeasonChart months={sel.months} /></div>
            <div className="roi-note" style={{ marginTop: 10 }}>
              仕入ピークが売上ピークより<b>後ろ（＋ヶ月）</b>なら買い遅れ・期ズレ、<b>前</b>なら先行発注の傾向。最大の買いすぎ月の発注・棚卸を点検すると効果的です。
            </div>
          </>
        )}
      </div>
    </div>
  );
}

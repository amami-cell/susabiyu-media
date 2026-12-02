"use client";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import { HL_NOTE, HL_RANGE, HL_DAYS, HL_CLASS, HL_DOW, HL_EVES, HL_ORDER, oku } from "@/lib/holiday";

const WD = ["月", "火", "水", "木", "金", "土", "日"];
const CCOL: Record<string, string> = { weekday: "#8a93a0", eve: "#f47230", sat: "#257de0", sun: "#ee7fac", hol: "#8a5cf6" };

export default function Holiday() {
  const classes = HL_ORDER.map((k) => HL_CLASS[k]).filter(Boolean);
  const maxC = Math.max(...classes.map((c) => c.avgSales), 1);
  const eve = HL_CLASS.eve, sat = HL_CLASS.sat, wd = HL_CLASS.weekday;
  const maxDow = Math.max(...WD.map((w) => HL_DOW[w]?.avgSales || 0), 1);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>連休・祝前日 効果</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{HL_RANGE[0]}〜{HL_RANGE[1]}・全社日商を日区分で集計</span>
      </div>

      {eve && sat && (
        <InsightBar>
          休前日（翌日休）の日商は平日比 <b>+{eve.upliftVsWeekday}%</b>、土曜は +{sat.upliftVsWeekday}%。
          連休前・祝前日は仕込み・シフト・予約枠を厚くすると取りこぼしを防げます。
        </InsightBar>
      )}
      <div className="card" style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icon name="Info" size={13} />{HL_NOTE}（{HL_DAYS}日分）
      </div>

      <div className="kpis">
        <div className="kpi" style={{ borderTop: "3px solid #8a93a0" }}><div className="k"><Icon name="CalendarDays" size={13} />平日 平均日商</div><div className="v">¥{wd ? oku(wd.avgSales) : "—"}</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>基準（{wd?.n}日）</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #f47230" }}><div className="k"><Icon name="CalendarClock" size={13} />休前日（翌日休）</div><div className="v" style={{ color: "#f47230" }}>+{eve?.upliftVsWeekday}%</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>¥{eve ? oku(eve.avgSales) : "—"}（{eve?.n}日）</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #257de0" }}><div className="k"><Icon name="CalendarDays" size={13} />土曜</div><div className="v" style={{ color: "#257de0" }}>+{sat?.upliftVsWeekday}%</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>¥{sat ? oku(sat.avgSales) : "—"}（{sat?.n}日）</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #8a5cf6" }}><div className="k"><Icon name="TicketPercent" size={13} />祝前日の件数</div><div className="v" style={{ color: "#8a5cf6" }}>{HL_EVES.length}<span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted,#8a93a0)" }}> 日</span></div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>翌日が祝日</div></div>
      </div>

      <div className="card">
        <h3><Icon name="BarChart3" size={15} />日区分別 平均日商（基準＝平日）</h3>
        <div className="bars">
          {classes.map((c) => (
            <div className="bar-row" key={c.lab}>
              <span style={{ width: 120, flex: "0 0 auto", fontSize: 12 }}>{c.lab}</span>
              <span className="bar-track"><span className="bar-fill" style={{ width: (c.avgSales / maxC * 100) + "%", background: CCOL[HL_ORDER.find((k) => HL_CLASS[k] === c)!] }} /></span>
              <span style={{ width: 140, textAlign: "right", flex: "0 0 auto", fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                <b>¥{oku(c.avgSales)}</b> <span style={{ color: c.upliftVsWeekday > 0 ? "var(--ok,#15803d)" : "var(--muted,#8a93a0)", fontWeight: 700 }}>{c.upliftVsWeekday > 0 ? "+" + c.upliftVsWeekday + "%" : "基準"}</span>
              </span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>休前日（翌日が土日祝の平日）は平日比 +{eve?.upliftVsWeekday}%。仕込み・人員・集客を強化する最有力日。</div>
      </div>

      <div className="card">
        <h3><Icon name="CalendarDays" size={15} />曜日別 平均日商</h3>
        <div className="bars">
          {WD.map((w) => { const d = HL_DOW[w]; if (!d) return null; return (
            <div className="bar-row" key={w}>
              <span style={{ width: 40, flex: "0 0 auto", fontSize: 13, fontWeight: 700, color: w === "土" ? "#257de0" : w === "日" ? "#ee7fac" : "var(--ink,#1a2230)" }}>{w}</span>
              <span className="bar-track"><span className="bar-fill" style={{ width: (d.avgSales / maxDow * 100) + "%", background: w === "土" || w === "日" ? "#257de0" : "#00b894" }} /></span>
              <span style={{ width: 110, textAlign: "right", flex: "0 0 auto", fontVariantNumeric: "tabular-nums", fontSize: 12, fontWeight: 700 }}>¥{oku(d.avgSales)}</span>
            </div>
          ); })}
        </div>
      </div>

      <div className="card">
        <h3><Icon name="TableProperties" size={15} />祝前日（翌日が祝日）の実績 — 集客強化の狙い目</h3>
        <div className="tbl-wrap" style={{ boxShadow: "none" }}>
          <table style={{ minWidth: 420 }}>
            <thead><tr><th>日付</th><th>曜日</th><th style={{ textAlign: "right" }}>日商</th><th style={{ textAlign: "right" }}>客数</th></tr></thead>
            <tbody>
              {HL_EVES.map((e) => (
                <tr key={e.date}>
                  <td style={{ fontWeight: 600 }}>{e.date}</td>
                  <td style={{ color: e.w === "土" ? "#257de0" : e.w === "日" ? "#ee7fac" : "var(--muted,#8a93a0)" }}>{e.w}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 700, color: "#f47230" }}>¥{oku(e.sales)}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", color: "var(--muted,#8a93a0)" }}>{e.kyaku.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

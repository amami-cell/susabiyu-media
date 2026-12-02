"use client";
import { Icon } from "@/components/Icon";
import { InsightBar } from "@/components/InsightBar";
import { WX_NOTE, WX_LOC, WX_RANGE, WX_RAIN, WX_TEMP, WX_RAIN_ORDER, WX_TEMP_ORDER, type WxClass } from "@/lib/weather";

const RCOL: Record<string, string> = { dry: "#f2a600", light: "#60a5fa", rain: "#257de0", heavy: "#1e3a8a" };
const TCOL: Record<string, string> = { cold: "#60a5fa", mild: "#00b894", warm: "#f2a600", hot: "#f47230" };

function Bars({ data, order, colors }: { data: Record<string, WxClass>; order: string[]; colors: Record<string, string> }) {
  const items = order.map((k) => ({ k, ...data[k] })).filter((x) => x.lab);
  return (
    <div className="bars">
      {items.map((c) => (
        <div className="bar-row" key={c.k}>
          <span style={{ width: 150, flex: "0 0 auto", fontSize: 12 }}>{c.lab} <span style={{ color: "var(--muted,#8a93a0)" }}>({c.n}日)</span></span>
          <span className="bar-track" style={{ position: "relative" }}>
            <span className="bar-fill" style={{ width: Math.min(100, c.idx) + "%", background: colors[c.k] }} />
            <span style={{ position: "absolute", left: "100%", top: -2, bottom: -2, width: 2, background: "var(--ink2,#5b6472)", opacity: 0.4, transform: "translateX(-100%)" }} title="曜日平均=100" />
          </span>
          <span style={{ width: 92, textAlign: "right", flex: "0 0 auto", fontVariantNumeric: "tabular-nums", fontSize: 12, fontWeight: 700, color: c.idx >= 100 ? "var(--ok,#15803d)" : "var(--crit,#b91c1c)" }}>
            指数 {c.idx}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Weather() {
  const heavy = WX_RAIN.heavy, cold = WX_TEMP.cold, best = WX_TEMP.mild;
  return (
    <div className="pg">
      <div className="page-head">
        <h2>天候 × 日商</h2>
        <span style={{ fontSize: 11.5, color: "var(--faint,#687486)" }}>{WX_RANGE[0]}〜{WX_RANGE[1]}・{WX_LOC}基準・曜日調整後</span>
      </div>

      {cold && heavy && (
        <InsightBar>
          日商が最も落ちるのは <b>寒い日（10℃未満）で ▲{(100 - cold.idx).toFixed(1)}%</b>、大雨（30mm+）の日は ▲{(100 - heavy.idx).toFixed(1)}%（曜日平均比）。
          荒天・寒波予報の日は予約／デリバリー強化や温メニュー訴求が有効です。
        </InsightBar>
      )}
      <div className="card" style={{ fontSize: 11.5, color: "var(--faint,#687486)", display: "inline-flex", alignItems: "center", gap: 5 }}>
        <Icon name="Info" size={13} />{WX_NOTE}
      </div>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div className="kpi" style={{ borderTop: "3px solid #1e3a8a" }}><div className="k"><Icon name="Info" size={13} />大雨の日（30mm+）</div><div className="v" style={{ color: heavy && heavy.idx < 100 ? "var(--crit,#b91c1c)" : "var(--ok,#15803d)" }}>{heavy ? (heavy.idx - 100).toFixed(1) : "—"}%</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>曜日平均比（{heavy?.n}日）</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #60a5fa" }}><div className="k"><Icon name="Info" size={13} />寒い日（10℃未満）</div><div className="v" style={{ color: cold && cold.idx < 100 ? "var(--crit,#b91c1c)" : "var(--ok,#15803d)" }}>{cold ? (cold.idx - 100).toFixed(1) : "—"}%</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>曜日平均比（{cold?.n}日）</div></div>
        <div className="kpi" style={{ borderTop: "3px solid #00b894" }}><div className="k"><Icon name="Info" size={13} />最も良い条件</div><div className="v" style={{ color: "#00b894", fontSize: 18 }}>{best?.lab}</div><div className="d" style={{ color: "var(--muted,#8a93a0)" }}>指数 {best?.idx}</div></div>
      </div>
      <div className="card">
        <h3><Icon name="Info" size={15} />降水量区分別 日商指数（100＝その曜日の平均並み）</h3>
        <Bars data={WX_RAIN} order={WX_RAIN_ORDER} colors={RCOL} />
        <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>大雨の日は日商が落ちやすい＝雨天限定クーポン・デリバリー強化・予約前倒しの候補。</div>
      </div>
      <div className="card">
        <h3><Icon name="Info" size={15} />気温帯別 日商指数</h3>
        <Bars data={WX_TEMP} order={WX_TEMP_ORDER} colors={TCOL} />
        <div style={{ marginTop: 8, fontSize: 11, color: "var(--faint,#687486)" }}>寒い日は落ちやすく、涼しい日が最も伸びやすい傾向。寒波日の鍋・熱燗訴求などの候補。</div>
      </div>
    </div>
  );
}

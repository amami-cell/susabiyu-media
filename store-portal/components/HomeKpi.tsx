"use client";
import { useMemo } from "react";
import { getAll, storeRanking, num } from "@/lib/budget";
import { Icon } from "./Icon";

// 全社の予実データ（予算対比ページと同一ソース）からホーム用のKPIを算出。
function jpyComp(n: number): string {
  if (n >= 1e8) return "¥" + (n / 1e8).toFixed(2) + "億";
  if (n >= 1e4) return "¥" + Math.round(n / 1e4).toLocaleString() + "万";
  return "¥" + Math.round(n).toLocaleString();
}
function ymLabel(ym: string): string {
  const [y, m] = ym.split("-");
  return `${y}年${Number(m)}月`;
}

type Delta = { text: string; dir: "up" | "down" | "flat" };

function Tile({
  color, label, value, sub, delta, onClick, icon,
}: {
  color: string; label: string; value: string; sub?: string; delta?: Delta; onClick?: () => void; icon?: string;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      className="kpi-tile"
      onClick={onClick}
      style={{ borderTop: `3px solid ${color}`, cursor: onClick ? "pointer" : "default" }}
    >
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {icon && <span className="kpi-ic" style={{ color }}><Icon name={icon} size={16} /></span>}
      </div>
      <div className="kpi-val">{value}</div>
      <div className="kpi-foot">
        {delta && (
          <span className={`kpi-delta ${delta.dir}`}>
            <Icon name={delta.dir === "up" ? "ArrowUpRight" : delta.dir === "down" ? "ArrowDownRight" : "ArrowRight"} size={13} />
            {delta.text}
          </span>
        )}
        {sub && <span className="kpi-sub">{sub}</span>}
      </div>
    </Tag>
  );
}

export default function HomeKpi() {
  const data = useMemo(() => {
    const all = getAll();
    if (!all.months.length) return null;
    const latest = all.months[all.months.length - 1];
    const ranking = storeRanking();
    const worst = ranking.length ? ranking[ranking.length - 1] : null;
    const best = ranking.length ? ranking[0] : null;
    return { all, latest, worst, best };
  }, []);

  if (!data) return null;
  const { all, latest, worst } = data;
  const preRate = num(latest.preRate);
  const rate = latest.rate;
  const cumRate = all.rate;

  const go = (h: string) => { try { location.hash = h; } catch { /* no-op */ } };

  return (
    <div className="kpi-band">
      <div className="kpi-head">
        <Icon name="Sparkles" size={14} />
        <span>今月のサマリー</span>
        <span className="kpi-asof">{ymLabel(latest.ym)}時点 · 全社</span>
      </div>
      <div className="kpi-grid">
        <Tile
          color="#257de0" icon="Landmark"
          label="最新月 売上（全社）"
          value={jpyComp(latest.sales)}
          delta={{ text: `前年比 ${preRate}%`, dir: preRate >= 100 ? "up" : "down" }}
          sub="前年同月比"
          onClick={() => go("budget")}
        />
        <Tile
          color={rate >= 100 ? "#00b894" : "#f2a600"} icon="Target"
          label="最新月 予算達成率"
          value={`${rate}%`}
          delta={{ text: `${latest.sales >= latest.budget ? "+" : ""}${jpyComp(Math.abs(latest.sales - latest.budget))}`, dir: rate >= 100 ? "up" : "down" }}
          sub={rate >= 100 ? "予算達成" : "予算未達"}
          onClick={() => go("budget")}
        />
        <Tile
          color="#8a5cf6" icon="TrendingUp"
          label="期間累計 達成率"
          value={`${cumRate}%`}
          sub={`${all.months.length}ヶ月累計`}
          onClick={() => go("budget")}
        />
        {worst && (
          <Tile
            color="#e5484d" icon="TriangleAlert"
            label="要注意店舗（達成率 最下位）"
            value={worst.nm.length > 9 ? worst.nm.slice(0, 9) + "…" : worst.nm}
            delta={{ text: `達成率 ${worst.rate}%`, dir: worst.rate >= 100 ? "up" : "down" }}
            sub="ベンチマークで確認"
            onClick={() => go("benchmark")}
          />
        )}
      </div>
    </div>
  );
}

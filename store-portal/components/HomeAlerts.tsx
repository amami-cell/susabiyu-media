"use client";
import { useMemo } from "react";
import { getAll, storeRanking, num } from "@/lib/budget";
import { WX_RAIN, WX_TEMP } from "@/lib/weather";
import { DS_STORES } from "@/lib/deadstock";
import { Icon } from "./Icon";

type Sev = "warn" | "info" | "good";
interface Alert { sev: Sev; icon: string; title: string; detail: string; href: string; cta: string }

const SEV_META: Record<Sev, { color: string; bg: string; label: string }> = {
  warn: { color: "#c62f35", bg: "#fdecec", label: "要対応" },
  info: { color: "#2563c9", bg: "#eaf1fc", label: "気づき" },
  good: { color: "#0a7d55", bg: "#e4f6ee", label: "好調" },
};

function buildAlerts(): Alert[] {
  const out: Alert[] = [];

  // 1) 予算未達店舗（予実データ）
  const ranking = storeRanking();
  const under = ranking.filter((s) => s.rate < 100);
  if (under.length) {
    const worst = ranking[ranking.length - 1];
    out.push({
      sev: under.length >= 8 ? "warn" : "info",
      icon: "Target",
      title: `予算未達が ${under.length}店`,
      detail: `最も低いのは「${worst.nm}」達成率 ${worst.rate}%。重点フォロー候補です。`,
      href: "benchmark", cta: "ベンチマークで比較",
    });
  }

  // 2) 前年割れ（最新月・全社）
  const all = getAll();
  const latest = all.months[all.months.length - 1];
  if (latest) {
    const pre = num(latest.preRate);
    if (pre < 100) {
      out.push({
        sev: "warn", icon: "TrendingDown",
        title: `最新月は前年割れ（前年比 ${pre}%）`,
        detail: `全社売上が前年同月を下回っています。部門別・店舗別で要因を確認。`,
        href: "budget", cta: "予算対比を見る",
      });
    } else if (pre >= 105) {
      out.push({
        sev: "good", icon: "TrendingUp",
        title: `最新月は前年比 ${pre}% と好調`,
        detail: `前年同月を大きく上回りました。好調要因を他店へ横展開できないか確認。`,
        href: "benchmark", cta: "店舗間で比較",
      });
    }
  }

  // 3) 天候リスク（寒い日・大雨の日の日商）。12〜2月は寒波を優先表示。
  const cold = WX_TEMP?.cold, heavy = WX_RAIN?.heavy;
  const month = new Date().getMonth() + 1;
  const winter = month === 12 || month <= 2;
  if (cold && winter && cold.idx < 99) {
    out.push({
      sev: "info", icon: "Snowflake",
      title: `寒い日（10℃未満）は日商が平均 ▲${(100 - cold.idx).toFixed(1)}%`,
      detail: `冬季は冷え込む日ほど客足が鈍る傾向。寒波予報日は鍋・温メニューやデリバリー強化が有効。`,
      href: "weather", cta: "天候×日商を見る",
    });
  } else if (heavy && heavy.idx < 99) {
    out.push({
      sev: "info", icon: "Droplets",
      title: `大雨の日は日商が平均 ▲${(100 - heavy.idx).toFixed(1)}%`,
      detail: `30mm以上の大雨日は来店が落ち込みます。荒天予報日は予約・デリバリーの前倒し告知を。`,
      href: "weather", cta: "天候×日商を見る",
    });
  }

  // 4) 死に筋（改廃候補）の割合が高い店舗。店舗規模差を避けるため比率で評価。
  if (DS_STORES?.length) {
    const top = [...DS_STORES]
      .map((s) => ({ nm: s.nm, ratio: s.total ? (s.cCount ?? 0) / s.total : 0, c: s.cCount ?? 0, t: s.total ?? 0 }))
      .filter((s) => s.t >= 50)
      .sort((a, b) => b.ratio - a.ratio)[0];
    if (top && top.ratio > 0) {
      out.push({
        sev: "info", icon: "TriangleAlert",
        title: `死に筋比率が最も高い：「${top.nm}」${Math.round(top.ratio * 100)}%`,
        detail: `取扱メニュー${top.t}品中${top.c}品がCランク×低出数。メニュー整理で回転・粗利を改善できる余地。`,
        href: "deadstock", cta: "死に筋抽出を見る",
      });
    }
  }

  return out.slice(0, 4);
}

export default function HomeAlerts() {
  const alerts = useMemo(buildAlerts, []);
  if (!alerts.length) return null;
  const go = (h: string) => { try { location.hash = h; } catch { /* no-op */ } };

  return (
    <div className="alert-feed">
      <div className="kpi-head">
        <Icon name="Bell" size={14} />
        <span>気づき・アラート</span>
        <span className="kpi-asof">データから自動抽出</span>
      </div>
      <div className="alert-list">
        {alerts.map((a, i) => {
          const m = SEV_META[a.sev];
          return (
            <button key={i} className="alert-row" onClick={() => go(a.href)} style={{ borderLeft: `3px solid ${m.color}` }}>
              <span className="alert-ic" style={{ color: m.color, background: m.bg }}><Icon name={a.icon} size={16} /></span>
              <span className="alert-body">
                <span className="alert-title">
                  <span className="alert-tag" style={{ color: m.color, background: m.bg }}>{m.label}</span>
                  {a.title}
                </span>
                <span className="alert-detail">{a.detail}</span>
              </span>
              <span className="alert-cta">{a.cta}<Icon name="ChevronsRight" size={13} /></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

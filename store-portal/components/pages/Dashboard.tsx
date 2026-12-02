"use client";
import { useStore } from "@/lib/store";
import { Icon } from "../Icon";
import GlobalSearch from "../GlobalSearch";

// 販促分析への入口タイル
const TILES: { k: string; icon: string; t: string; d: string }[] = [
  { k: "abc", icon: "BarChart3", t: "ABC分析", d: "メニュー別の売れ筋・構成" },
  { k: "menuhourly", icon: "Soup", t: "時間帯別メニュー", d: "1時間ごと・単価/粗利" },
  { k: "timeband", icon: "Clock", t: "時間帯別", d: "時間帯の売上・客数" },
  { k: "tbabc", icon: "Clock4", t: "時間帯別ABC", d: "帯別の一人当たり出数" },
  { k: "dowtime", icon: "CalendarClock", t: "曜日×時間帯", d: "来店ヒートマップ" },
  { k: "unitprice", icon: "Coins", t: "客単価トレンド", d: "人単価＝品数×単価" },
  { k: "drinkattach", icon: "Wine", t: "ドリンク比率", d: "一人当たり杯数" },
  { k: "benchmark", icon: "Trophy", t: "店舗間ベンチマーク", d: "全23店をKPI横比較" },
  { k: "course", icon: "Presentation", t: "宴会・コース", d: "宴会/コースの季節性" },
  { k: "bandmix", icon: "Clock4", t: "時間帯バンド構成", d: "昼/夜/深夜の構成" },
  { k: "catmap", icon: "LayoutGrid", t: "店舗×カテゴリ", d: "各店の強みカテゴリ" },
  { k: "positioning", icon: "Target", t: "客単価ポジショニング", d: "単価×集客の4象限" },
  { k: "deadstock", icon: "TriangleAlert", t: "死に筋抽出", d: "Cランク×低出数の改廃候補" },
  { k: "holiday", icon: "CalendarClock", t: "連休・祝前日効果", d: "休前日は平日比+52%" },
  { k: "weather", icon: "CloudRain", t: "天候×日商", d: "大雨/寒波の影響" },
  { k: "newmenu", icon: "TrendingUp", t: "新メニュー立ち上がり", d: "新商品の初速・定着" },
  { k: "budget", icon: "Landmark", t: "予算対比", d: "予算/実績/前年比" },
  { k: "dept", icon: "PieChart", t: "部門別売上", d: "カテゴリ別の月次推移" },
  { k: "promoroi", icon: "TicketPercent", t: "販促ROI", d: "値引・クーポンの効果" },
  { k: "pop", icon: "Images", t: "販促物POP", d: "POP一覧・実績" },
  { k: "stores", icon: "Store", t: "店舗一覧", d: "全23店舗" },
];

export default function Dashboard() {
  const user = useStore((s) => s.collections.user);

  return (
    <div className="pg">
      <div className="hello">
        <b>こんにちは、{user?.name?.split(" ")[0] ?? "ゲスト"}さん</b>
        <div className="s">全23店舗の販促データ（売上・時間帯・メニュー・予算・部門）を分析できます。</div>
      </div>

      <GlobalSearch />

      {/* 分析への入口 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 12 }}>
        {TILES.map((t) => (
          <a key={t.k} href={`#${t.k}`} className="card" style={{ textDecoration: "none", color: "inherit", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
            <span style={{ width: 38, height: 38, borderRadius: 10, background: "#257de01a", color: "#257de0", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon name={t.icon} size={20} />
            </span>
            <span style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{t.t}</div>
              <div style={{ fontSize: 11.5, color: "var(--muted,#8a93a0)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.d}</div>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

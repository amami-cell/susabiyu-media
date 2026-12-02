"use client";
import { useStore } from "@/lib/store";
import { useNavMem } from "@/lib/ui";
import { Icon } from "../Icon";
import GlobalSearch from "../GlobalSearch";
import HomeKpi from "../HomeKpi";
import HomeAlerts from "../HomeAlerts";
import QuickAccess from "../QuickAccess";

type Tile = { k: string; icon: string; t: string; d: string };
type Group = { sec: string; color: string; tiles: Tile[] };

// 販促分析への入口タイル（目的別に整理）
const GROUPS: Group[] = [
  {
    sec: "全社・店舗を掴む", color: "#257de0",
    tiles: [
      { k: "budget", icon: "Landmark", t: "予算対比", d: "予算/実績/達成率/前年比" },
      { k: "dept", icon: "PieChart", t: "部門別売上", d: "カテゴリ別の月次推移" },
      { k: "benchmark", icon: "Trophy", t: "店舗間ベンチマーク", d: "全23店をKPIで横比較" },
      { k: "positioning", icon: "Target", t: "客単価ポジショニング", d: "単価×集客の4象限" },
      { k: "catmap", icon: "LayoutGrid", t: "店舗×カテゴリ", d: "各店の強みカテゴリ" },
      { k: "stores", icon: "Store", t: "店舗一覧", d: "全23店舗" },
    ],
  },
  {
    sec: "メニュー・商品", color: "#00b894",
    tiles: [
      { k: "abc", icon: "BarChart3", t: "ABC分析", d: "メニュー別の売れ筋・構成" },
      { k: "menuhourly", icon: "Soup", t: "時間帯別メニュー", d: "1時間ごと・単価/粗利" },
      { k: "newmenu", icon: "TrendingUp", t: "新メニュー立ち上がり", d: "新商品の初速・定着" },
      { k: "deadstock", icon: "TriangleAlert", t: "死に筋抽出", d: "Cランク×低出数の改廃候補" },
    ],
  },
  {
    sec: "来店パターン（いつ売れる）", color: "#8a5cf6",
    tiles: [
      { k: "timeband", icon: "Clock", t: "時間帯別", d: "時間帯の売上・客数" },
      { k: "tbabc", icon: "Clock4", t: "時間帯別ABC", d: "帯別の一人当たり出数" },
      { k: "bandmix", icon: "Clock4", t: "時間帯バンド構成", d: "昼/夜/深夜の構成" },
      { k: "dowtime", icon: "CalendarClock", t: "曜日×時間帯", d: "来店ヒートマップ" },
      { k: "holiday", icon: "CalendarDays", t: "連休・祝前日効果", d: "休前日は平日比+52%" },
      { k: "weather", icon: "CloudRain", t: "天候×日商", d: "大雨/寒波の影響" },
    ],
  },
  {
    sec: "客単価・ドリンク・宴会", color: "#f2a600",
    tiles: [
      { k: "unitprice", icon: "Coins", t: "客単価トレンド", d: "人単価＝品数×単価" },
      { k: "drinkattach", icon: "Wine", t: "ドリンク比率", d: "一人当たり杯数" },
      { k: "course", icon: "Presentation", t: "宴会・コース", d: "宴会/コースの季節性" },
    ],
  },
  {
    sec: "販促施策", color: "#ee7fac",
    tiles: [
      { k: "promoroi", icon: "TicketPercent", t: "販促ROI", d: "値引・クーポンの効果" },
      { k: "pop", icon: "Images", t: "販促物POP", d: "POP一覧・実績" },
    ],
  },
];

export default function Dashboard() {
  const user = useStore((s) => s.collections.user);
  const favorites = useNavMem((s) => s.favorites);
  const toggleFav = useNavMem((s) => s.toggleFav);
  const total = GROUPS.reduce((n, g) => n + g.tiles.length, 0);

  return (
    <div className="pg">
      <div className="hello">
        <b>こんにちは、{user?.name?.split(" ")[0] ?? "ゲスト"}さん</b>
        <div className="s">全23店舗の販促データを{total}の分析ページで深掘りできます。</div>
      </div>

      <HomeKpi />

      <HomeAlerts />

      <QuickAccess />

      <GlobalSearch />

      {GROUPS.map((g) => (
        <div key={g.sec}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 2px 8px" }}>
            <span style={{ width: 4, height: 15, borderRadius: 2, background: g.color, display: "inline-block" }} />
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--fg,#1e293b)" }}>{g.sec}</span>
            <span style={{ fontSize: 11, color: "var(--muted,#8a93a0)" }}>{g.tiles.length}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 12 }}>
            {g.tiles.map((t) => {
              const fav = favorites.includes(t.k);
              return (
                <a key={t.k} href={`#${t.k}`} className="card tile-card" style={{ textDecoration: "none", color: "inherit", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", position: "relative" }}>
                  <span style={{ width: 38, height: 38, borderRadius: 10, background: g.color + "1a", color: g.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon name={t.icon} size={20} />
                  </span>
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.t}</div>
                    <div style={{ fontSize: 11.5, color: "var(--muted,#8a93a0)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.d}</div>
                  </span>
                  <button
                    className={`tile-fav${fav ? " on" : ""}`}
                    title={fav ? "お気に入りから外す" : "お気に入りに追加"}
                    aria-label="お気に入り"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(t.k); }}
                  >
                    <Icon name="Star" size={15} />
                  </button>
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

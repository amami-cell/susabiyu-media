"use client";
import { useStore } from "@/lib/store";
import { Icon } from "../Icon";
import GlobalSearch from "../GlobalSearch";

// 販促分析への入口タイル
const TILES: { k: string; icon: string; t: string; d: string }[] = [
  { k: "abc", icon: "BarChart3", t: "ABC分析", d: "メニュー別の売れ筋・構成" },
  { k: "menuhourly", icon: "Soup", t: "時間帯別メニュー", d: "1時間ごと・単価/粗利" },
  { k: "timeband", icon: "Clock", t: "時間帯別", d: "時間帯の売上・客数" },
  { k: "dowtime", icon: "CalendarClock", t: "曜日×時間帯", d: "来店ヒートマップ" },
  { k: "budget", icon: "Landmark", t: "予算対比", d: "予算/実績/前年比" },
  { k: "dept", icon: "PieChart", t: "部門別売上", d: "カテゴリ別の月次推移" },
  { k: "promoroi", icon: "TicketPercent", t: "販促ROI", d: "値引・クーポンの効果" },
  { k: "pop", icon: "Images", t: "販促物POP", d: "POP一覧・実績" },
];

export default function Dashboard() {
  const user = useStore((s) => s.collections.user);
  const minutes = useStore((s) => s.collections.minutes) ?? [];
  const notices = useStore((s) => s.collections.notices) ?? [];
  const pillClass = (tag: string) => (tag === "NEW" ? "new" : tag === "更新" ? "info" : tag === "期限" ? "warn" : "ok");

  return (
    <div className="pg">
      <div className="hello">
        <b>こんにちは、{user?.name?.split(" ")[0] ?? "ゲスト"}さん</b>
        <div className="s">全23店舗の販促データ（売上・時間帯・メニュー・予算）を分析できます。</div>
      </div>

      <GlobalSearch />

      {/* 分析への入口 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 12, marginBottom: 16 }}>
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

      <div className="grid2">
        <div className="card">
          <h3><span className="emoji">📝</span>販促会議・議事録</h3>
          <ul className="news">
            {minutes.map((m) => (
              <li key={m.id}>
                <span className="dt">{m.date}</span>
                <span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{m.title}</b><br /><span className="muted" style={{ fontSize: 12 }}>{m.summary}</span></span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3><span className="emoji">📣</span>お知らせ</h3>
          <ul className="news">
            {notices.map((n) => (
              <li key={n.id}>
                <span className="dt">{n.date}</span>
                <span style={{ flex: 1 }}>{n.text}</span>
                <span className={`pill ${pillClass(n.tag)}`}>{n.tag}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

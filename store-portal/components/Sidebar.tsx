"use client";
import { useEffect, useMemo, useState } from "react";
import { NAV, type NavEntry } from "@/lib/nav";
import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

type NavItem = Extract<NavEntry, { k: string }>;
type Group = { sec: string | null; items: NavItem[] };

// NAV（フラット）をセクション単位にまとめる。最初の sec より前（ホーム）は見出し無しグループ。
function groupNav(): Group[] {
  const groups: Group[] = [];
  let cur: Group = { sec: null, items: [] };
  for (const n of NAV) {
    if ("sec" in n) { groups.push(cur); cur = { sec: n.sec, items: [] }; }
    else if ("line" in n) { /* skip */ }
    else cur.items.push(n);
  }
  groups.push(cur);
  return groups.filter((g) => g.items.length > 0);
}

function loadCollapsedSecs(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem("nav-secs-collapsed") || "{}"); } catch { return {}; }
}

interface Props {
  page: string;
  collapsed: boolean;
  appTheme: "ai-dark" | "ai";
  onNavigate: (k: string) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSetTheme: (t: "ai-dark" | "ai") => void;
  onLogout: () => void;
  build: { commit: string; builtAt: string };
}

export default function Sidebar({
  page, collapsed, appTheme, onNavigate, onToggleCollapse, onCloseMobile, onSetTheme, onLogout, build,
}: Props) {
  const user = useStore((s) => s.collections.user);
  const pageAccess = useStore((s) => s.collections.pageAccess) ?? {};
  const alerts = useStore((s) => s.collections.alerts);

  const groups = useMemo(() => groupNav(), []);
  const [secCollapsed, setSecCollapsed] = useState<Record<string, boolean>>({});
  // クライアントマウント後に localStorage から復元
  useEffect(() => { setSecCollapsed(loadCollapsedSecs()); }, []);
  const toggleSec = (sec: string) =>
    setSecCollapsed((prev) => {
      const next = { ...prev, [sec]: !prev[sec] };
      try { localStorage.setItem("nav-secs-collapsed", JSON.stringify(next)); } catch {}
      return next;
    });

  const renderItem = (n: NavItem) => {
    if (pageAccess[n.k] === false) return null;
    const cnt = n.k === "alerts" && alerts ? alerts.length : n.cnt;
    return (
      <button
        key={n.k}
        className={`sb-item${page === n.k ? " active" : ""}`}
        title={n.t}
        onClick={() => onNavigate(n.k)}
      >
        <span className="bar" />
        <span className="ic">{n.emoji ? <span className="emj">{n.emoji}</span> : <Icon name={n.icon} />}</span>
        <span className="lbl">{n.t}</span>
        {n.g && <span className="gicon">G</span>}
        {cnt != null && cnt > 0 && <span className="cnt">{cnt}</span>}
        {n.ext && <span className="extic"><Icon name="ExternalLink" size={14} /></span>}
        {n.soon && <span className="soon">（準備中）</span>}
      </button>
    );
  };

  return (
    <aside className="sb">
      <div className="sb-brand">
        <div className="txt">
          <div className="sub">八銭グループ</div>
          <div className="ttl">販促ベース</div>
        </div>
        <div className="sb-logo">N</div>
        <button className="sb-collapse main-toggle" onClick={onToggleCollapse} aria-label={collapsed ? "メニューを開く" : "メニューを畳む"}>
          <Icon name={collapsed ? "ChevronsRight" : "ChevronsLeft"} size={16} />
        </button>
        <button className="sb-collapse mobile-close" onClick={onCloseMobile} aria-label="メニューを閉じる">
          <Icon name="X" size={16} />
        </button>
      </div>

      <div className="sb-user">
        <div className="sb-avatar">{user?.initial ?? "—"}</div>
        <div className="name">{user?.name ?? "読み込み中…"}</div>
        <div className="sb-badge">{user?.dept ?? ""}</div>
      </div>

      <nav className="sb-nav">
        {groups.map((g, gi) => {
          if (!g.sec) return <div key={gi} className="sb-grp">{g.items.map(renderItem)}</div>;
          const isCollapsed = !!secCollapsed[g.sec];
          // このセクション内に「現在表示中のページ」があるときは畳んでいても開く
          const hasActive = g.items.some((n) => n.k === page && pageAccess[n.k] !== false);
          const show = !isCollapsed || hasActive;
          return (
            <div key={gi} className="sb-grp">
              <button
                className={`sb-sec sb-sec-btn${isCollapsed ? " collapsed" : ""}`}
                onClick={() => toggleSec(g.sec!)}
                aria-expanded={show}
              >
                <span>{g.sec}</span>
                <Icon name={show ? "ChevronDown" : "ChevronRight"} size={13} />
              </button>
              {show && g.items.map(renderItem)}
            </div>
          );
        })}
      </nav>

      <div className="sb-foot">
        <button className="sb-btn"><Icon name="KeyRound" size={14} /><span className="lbl">パスワード変更</span></button>
        <button className="sb-btn" onClick={onLogout}><Icon name="LogOut" size={14} /><span className="lbl">ログアウト</span></button>
        <div className="sb-theme">
          <button className={appTheme === "ai-dark" ? "on" : ""} onClick={() => onSetTheme("ai-dark")}>ダーク</button>
          <button className={appTheme === "ai" ? "on" : ""} onClick={() => onSetTheme("ai")}>ライト</button>
        </div>
        <div className="sb-build">
          {build.builtAt && <span className="full">最終更新 {build.builtAt} · </span>}v <span className="v">{build.commit}</span>
        </div>
      </div>
    </aside>
  );
}

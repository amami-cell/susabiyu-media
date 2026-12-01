"use client";
import { NAV } from "@/lib/nav";
import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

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
        {NAV.map((n, i) => {
          if ("sec" in n) return <div key={i} className="sb-sec">{n.sec}</div>;
          if ("line" in n) return <div key={i} className="sb-line" />;
          // pageAccess（仕様書 6）で明示的に false の項目は非表示
          if (pageAccess[n.k] === false) return null;
          // 件数バッジは許可・アラートの総件数（仕様書 2-2 の例「8」）。0件なら非表示。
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

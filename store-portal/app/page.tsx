"use client";
import { useCallback, useEffect, useState } from "react";
import { useSync } from "@/lib/useSync";
import { useNavMem, useNavMemHydrate } from "@/lib/ui";
import { PAGE_TITLES, NAV } from "@/lib/nav";
import Sidebar from "@/components/Sidebar";
import Drawer from "@/components/Drawer";
import Login from "@/components/Login";
import Dashboard from "@/components/pages/Dashboard";
import Stores from "@/components/pages/Stores";
import StoreCard from "@/components/pages/StoreCard";
import Compare from "@/components/pages/Compare";
import RelatedLinks from "@/components/RelatedLinks";
import Schedule from "@/components/pages/Schedule";
import Changes from "@/components/pages/Changes";
import Tasks from "@/components/pages/Tasks";
import Alerts from "@/components/pages/Alerts";
import Vendors from "@/components/pages/Vendors";
import Equipment from "@/components/pages/Equipment";
import Vehicles from "@/components/pages/Vehicles";
import Credentials from "@/components/pages/Credentials";
import Minutes from "@/components/pages/Minutes";
import AbcAnalysis from "@/components/pages/AbcAnalysis";
import Pop from "@/components/pages/Pop";
import Timeband from "@/components/pages/Timeband";
import TimebandAbc from "@/components/pages/TimebandAbc";
import MenuHourly from "@/components/pages/MenuHourly";
import Budget from "@/components/pages/Budget";
import Dept from "@/components/pages/Dept";
import DowTime from "@/components/pages/DowTime";
import UnitPrice from "@/components/pages/UnitPrice";
import DrinkAttach from "@/components/pages/DrinkAttach";
import Benchmark from "@/components/pages/Benchmark";
import Course from "@/components/pages/Course";
import BandMix from "@/components/pages/BandMix";
import CatMap from "@/components/pages/CatMap";
import Positioning from "@/components/pages/Positioning";
import DeadStock from "@/components/pages/DeadStock";
import Holiday from "@/components/pages/Holiday";
import Weather from "@/components/pages/Weather";
import NewMenu from "@/components/pages/NewMenu";
import Promo from "@/components/pages/Promo";
import Drawings from "@/components/pages/Drawings";
import CapexPage from "@/components/pages/Capex";
import Properties from "@/components/pages/Properties";
import Ms from "@/components/pages/Ms";
import UserRequests from "@/components/pages/UserRequests";
import FeedbackPage from "@/components/pages/Feedback";
import CorpPage from "@/components/pages/Corp";
import History from "@/components/pages/History";
import Manual from "@/components/pages/Manual";
import Soon from "@/components/pages/Soon";
import Placeholder from "@/components/pages/Placeholder";
import Toast from "@/components/Toast";
import { Icon } from "@/components/Icon";
import type { Store, BuildInfo } from "@/lib/types";

const VALID = new Set(
  NAV.filter((n): n is Extract<(typeof NAV)[number], { k: string }> => "k" in n).map((n) => n.k)
);

export default function Page() {
  const [auth, setAuth] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAuth(d.authed ? "in" : "out"))
      .catch(() => setAuth("out"));
  }, []);

  if (auth === "loading") {
    return (
      <div className="login">
        <div style={{ color: "#fff", fontSize: 13, opacity: 0.8 }}>読み込み中…</div>
      </div>
    );
  }
  if (auth === "out") return <Login onDone={() => setAuth("in")} />;
  return <AppShell onLogout={() => setAuth("out")} />;
}

function AppShell({ onLogout }: { onLogout: () => void }) {
  useSync();

  const [page, setPage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [appTheme, setAppTheme] = useState<"ai-dark" | "ai">("ai-dark");
  const [drawerStore, setDrawerStore] = useState<Store | null>(null);
  const [build, setBuild] = useState<{ commit: string; builtAt: string }>({ commit: "", builtAt: "" });
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useNavMemHydrate();

  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      const valid = VALID.has(h) ? h : "dashboard";
      setPage(valid);
      useNavMem.getState().pushRecent(valid);
      window.scrollTo(0, 0);
      setMobileOpen(false);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    try {
      if (document.documentElement.hasAttribute("data-nav-collapsed")) setCollapsed(true);
    } catch {}
  }, []);

  // キーボードショートカット：「/」で検索、「h」でホーム（入力中は無効）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const tag = (t?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || t?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") {
        e.preventDefault();
        const h = location.hash.slice(1);
        if (h && h !== "dashboard") location.hash = "dashboard";
        setTimeout(() => {
          const el = document.querySelector<HTMLInputElement>(".gsearch input");
          el?.focus();
        }, 130);
      } else if (e.key === "h" || e.key === "H") {
        location.hash = "dashboard";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // テーマ記憶：前回選択したダーク/ライトを復元
  useEffect(() => {
    try {
      const t = localStorage.getItem("app-theme");
      if (t === "ai" || t === "ai-dark") setAppTheme(t);
    } catch {}
  }, []);

  // ユーザーのテーマ切替は永続化（印刷時の一時トグルは setAppTheme を直接使い永続化しない）
  const setTheme = useCallback((t: "ai-dark" | "ai") => {
    setAppTheme(t);
    try {
      localStorage.setItem("app-theme", t);
    } catch {}
  }, []);

  // ビルド情報＋新デプロイ検知（仕様書 5-4）: 起動時のコミットを基準に 60秒ごと比較
  useEffect(() => {
    let bootCommit: string | null = null;
    const poll = () =>
      fetch("/api/build", { cache: "no-store" })
        .then((r) => r.json())
        .then((b: BuildInfo) => {
          if (bootCommit === null) {
            bootCommit = b.commit;
            setBuild({ commit: b.commit, builtAt: b.builtAt });
          } else if (b.commit !== bootCommit) {
            setUpdateAvailable(true);
          }
        })
        .catch(() => {});
    poll();
    const timer = setInterval(() => {
      if (!document.hidden) poll();
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  const navigate = useCallback((k: string) => {
    // アクセスログ（仕様書 6, sendBeacon）
    try {
      navigator.sendBeacon?.("/api/access", new Blob([JSON.stringify({ page: k, at: Date.now() })], { type: "application/json" }));
    } catch {}
    useNavMem.getState().pushRecent(k);
    if (location.hash.slice(1) !== k) location.hash = k;
    else setPage(k);
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((v) => {
      const next = !v;
      try {
        localStorage.setItem("nav-collapsed", next ? "1" : "0");
        document.documentElement.toggleAttribute("data-nav-collapsed", next);
      } catch {}
      return next;
    });
  }, []);

  const doLogout = useCallback(async () => {
    try {
      await fetch("/api/logout", { method: "POST" });
    } catch {}
    onLogout();
  }, [onLogout]);

  // 会議用エクスポート：印刷ダイアログ（PDF保存可）。印刷時は視認性のため一時的にライトへ。
  const exportPrint = useCallback(() => {
    setAppTheme((prev) => {
      if (prev !== "ai") {
        setTimeout(() => {
          window.print();
          setAppTheme(prev);
        }, 300);
        return "ai";
      }
      setTimeout(() => window.print(), 100);
      return prev;
    });
  }, []);

  const renderPage = () => {
    switch (page) {
      case "dashboard": return <Dashboard />;
      case "stores": return <Stores onOpen={setDrawerStore} />;
      case "storecard": return <StoreCard />;
      case "compare": return <Compare />;
      case "schedule": return <Schedule />;
      case "change": return <Changes />;
      case "tasks": return <Tasks />;
      case "alerts": return <Alerts />;
      case "vendors": return <Vendors />;
      case "equipment": return <Equipment />;
      case "vehicles": return <Vehicles />;
      case "idpw": return <Credentials />;
      case "minutes": return <Minutes />;
      case "abc": return <AbcAnalysis />;
      case "pop": return <Pop />;
      case "timeband": return <Timeband />;
      case "tbabc": return <TimebandAbc />;
      case "menuhourly": return <MenuHourly />;
      case "budget": return <Budget />;
      case "dept": return <Dept />;
      case "dowtime": return <DowTime />;
      case "unitprice": return <UnitPrice />;
      case "drinkattach": return <DrinkAttach />;
      case "benchmark": return <Benchmark />;
      case "course": return <Course />;
      case "bandmix": return <BandMix />;
      case "catmap": return <CatMap />;
      case "positioning": return <Positioning />;
      case "deadstock": return <DeadStock />;
      case "holiday": return <Holiday />;
      case "weather": return <Weather />;
      case "newmenu": return <NewMenu />;
      case "promoroi": return <Promo />;
      case "drawings": return <Drawings />;
      case "capex": return <CapexPage />;
      case "properties": return <Properties />;
      case "ms": return <Ms />;
      case "userreq": return <UserRequests />;
      case "feedback": return <FeedbackPage />;
      case "corp": return <CorpPage />;
      case "history": return <History />;
      case "manual": return <Manual />;
      case "promo":
      case "workflow":
        return <Soon title={PAGE_TITLES[page]} />;
      default: {
        const meta = NAV.find((n) => "k" in n && n.k === page) as { icon: string } | undefined;
        return <Placeholder title={PAGE_TITLES[page] ?? "ダッシュボード"} icon={meta?.icon ?? "Square"} />;
      }
    }
  };

  return (
    <div className={`app${mobileOpen ? " mobile-open" : ""}`} data-apptheme={appTheme} {...(collapsed ? { "data-collapsed": "" } : {})}>
      {updateAvailable && (
        <div className="update-banner">
          <Icon name="TriangleAlert" size={15} />
          新しいバージョンがあります。
          <button className="btn" onClick={() => location.reload()}>更新</button>
        </div>
      )}
      <div className="mbar">
        <button onClick={() => setMobileOpen(true)} aria-label="メニューを開く"><Icon name="Menu" size={18} /></button>
        <span className="t">販促ベース</span>
        <button aria-label="通知"><Icon name="Bell" size={18} /></button>
      </div>

      <Sidebar
        page={page}
        collapsed={collapsed}
        appTheme={appTheme}
        onNavigate={navigate}
        onToggleCollapse={toggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
        onSetTheme={setTheme}
        onLogout={doLogout}
        build={build}
      />

      <main className="main">
        {renderPage()}
        {page !== "dashboard" && <RelatedLinks page={page} />}
      </main>

      {page !== "dashboard" && (
        <button className="print-fab" onClick={exportPrint} title="この画面を印刷／PDFで保存（会議用）" aria-label="印刷・PDF出力">
          <Icon name="Printer" size={16} />
          <span>PDF / 印刷</span>
        </button>
      )}

      {mobileOpen && <div className="scrim show" onClick={() => setMobileOpen(false)} style={{ zIndex: 35 }} />}

      <Drawer store={drawerStore} onClose={() => setDrawerStore(null)} />
      <Toast />
    </div>
  );
}

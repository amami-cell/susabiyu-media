"use client";
import { useCallback, useEffect, useState } from "react";
import { useSync } from "@/lib/useSync";
import { PAGE_TITLES, NAV } from "@/lib/nav";
import Sidebar from "@/components/Sidebar";
import Drawer from "@/components/Drawer";
import Login from "@/components/Login";
import Dashboard from "@/components/pages/Dashboard";
import Stores from "@/components/pages/Stores";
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
import NeighborCompare from "@/components/pages/NeighborCompare";
import PortfolioMap from "@/components/pages/PortfolioMap";
import TrendPage from "@/components/pages/TrendPage";
import YoyBreakdown from "@/components/pages/YoyBreakdown";
import Heatmap from "@/components/pages/Heatmap";
import Timeband from "@/components/pages/Timeband";
import DowTime from "@/components/pages/DowTime";
import MenuMatrix from "@/components/pages/MenuMatrix";
import MenuReform from "@/components/pages/MenuReform";
import ProfitScenario from "@/components/pages/ProfitScenario";
import MonthlyReport from "@/components/pages/MonthlyReport";
import BudgetActual from "@/components/pages/BudgetActual";
import DiscountLoss from "@/components/pages/DiscountLoss";
import Momentum from "@/components/pages/Momentum";
import Gender from "@/components/pages/Gender";
import ShiftHint from "@/components/pages/ShiftHint";
import PricePoint from "@/components/pages/PricePoint";
import PriceRollup from "@/components/pages/PriceRollup";
import MenuCrossRank from "@/components/pages/MenuCrossRank";
import LimitedMenu from "@/components/pages/LimitedMenu";
import TargetSim from "@/components/pages/TargetSim";
import TypeBench from "@/components/pages/TypeBench";
import DataQuality from "@/components/pages/DataQuality";
import SeasonCurve from "@/components/pages/SeasonCurve";
import EnkaiPotential from "@/components/pages/EnkaiPotential";
import PriceElasticity from "@/components/pages/PriceElasticity";
import BestPractice from "@/components/pages/BestPractice";
import WeekdayUplift from "@/components/pages/WeekdayUplift";
import Concentration from "@/components/pages/Concentration";
import MenuLifecycle from "@/components/pages/MenuLifecycle";
import CatCostMatrix from "@/components/pages/CatCostMatrix";
import PricingEndings from "@/components/pages/PricingEndings";
import SpendComponents from "@/components/pages/SpendComponents";
import PotentialHub from "@/components/pages/PotentialHub";
import StorePotential from "@/components/pages/StorePotential";
import KpiCockpit from "@/components/pages/KpiCockpit";
import GrossBridge from "@/components/pages/GrossBridge";
import HappyHour from "@/components/pages/HappyHour";
import DowHeatAll from "@/components/pages/DowHeatAll";
import NetReserve from "@/components/pages/NetReserve";
import RestyReserve from "@/components/pages/RestyReserve";
import ProfitLoss from "@/components/pages/ProfitLoss";
import LaborFl from "@/components/pages/LaborFl";
import BillSpend from "@/components/pages/BillSpend";
import Breakeven from "@/components/pages/Breakeven";
import TimeExpense from "@/components/pages/TimeExpense";
import ProfitDriver from "@/components/pages/ProfitDriver";
import BudgetActualFw from "@/components/pages/BudgetActualFw";
import TypeProfitBench from "@/components/pages/TypeProfitBench";
import UpsidePotential from "@/components/pages/UpsidePotential";
import ProfitLossYoy from "@/components/pages/ProfitLossYoy";
import ProfitTrend from "@/components/pages/ProfitTrend";
import DailyTrend from "@/components/pages/DailyTrend";
import ExecDashboard from "@/components/pages/ExecDashboard";
import StoreProfitCard from "@/components/pages/StoreProfitCard";
import FlDecomp from "@/components/pages/FlDecomp";
import ActionPlan from "@/components/pages/ActionPlan";
import GenderHub from "@/components/pages/GenderHub";
import MenuPareto from "@/components/pages/MenuPareto";
import OtoshiPen from "@/components/pages/OtoshiPen";
import BandTanka from "@/components/pages/BandTanka";
import KpiTree from "@/components/pages/KpiTree";
import BudgetAlloc from "@/components/pages/BudgetAlloc";
import MediaRoi from "@/components/pages/MediaRoi";
import ActionSheet from "@/components/pages/ActionSheet";
import OppSummary from "@/components/pages/OppSummary";
import BoardPack from "@/components/pages/BoardPack";
import AutoInsights from "@/components/pages/AutoInsights";
import WeekAgenda from "@/components/pages/WeekAgenda";
import StoreNotes from "@/components/pages/StoreNotes";
import PromoRegister from "@/components/pages/PromoRegister";
import CouponMatch from "@/components/pages/CouponMatch";
import StrategicItems from "@/components/pages/StrategicItems";
import MenuWeekly from "@/components/pages/MenuWeekly";
import ProfitBand from "@/components/pages/ProfitBand";
import Forecast from "@/components/pages/Forecast";
import YoyMatrix from "@/components/pages/YoyMatrix";
import SpendDriver from "@/components/pages/SpendDriver";
import HodaiContrib from "@/components/pages/HodaiContrib";
import CostBench from "@/components/pages/CostBench";
import PurchaseCost from "@/components/pages/PurchaseCost";
import CostImpact from "@/components/pages/CostImpact";
import CatBuyBench from "@/components/pages/CatBuyBench";
import BuySalesLink from "@/components/pages/BuySalesLink";
import BuySeason from "@/components/pages/BuySeason";
import ProfitRecovery from "@/components/pages/ProfitRecovery";
import RealFl from "@/components/pages/RealFl";
import EffQuad from "@/components/pages/EffQuad";
import RampUp from "@/components/pages/RampUp";
import CostAlert from "@/components/pages/CostAlert";
import BuyConcentration from "@/components/pages/BuyConcentration";
import ProfitBridge from "@/components/pages/ProfitBridge";
import StoreBridge from "@/components/pages/StoreBridge";
import SgaDiag from "@/components/pages/SgaDiag";
import GrossRecovery from "@/components/pages/GrossRecovery";
import ActionBoard from "@/components/pages/ActionBoard";
import TrendAlert from "@/components/pages/TrendAlert";
import ProfitMap from "@/components/pages/ProfitMap";
import SkuBench from "@/components/pages/SkuBench";
import UnifiedAlert from "@/components/pages/UnifiedAlert";
import HodaiDash from "@/components/pages/HodaiDash";
import GrossRank from "@/components/pages/GrossRank";
import HqSummary from "@/components/pages/HqSummary";
import CatMix from "@/components/pages/CatMix";
import ScoreCard from "@/components/pages/ScoreCard";
import PromoEffect from "@/components/pages/PromoEffect";
import NextAction from "@/components/pages/NextAction";
import PromoCalendar from "@/components/pages/PromoCalendar";
import CrossDeploy from "@/components/pages/CrossDeploy";
import StoreAlerts from "@/components/pages/StoreAlerts";
import CouponPromo from "@/components/pages/CouponPromo";
import Campaigns from "@/components/pages/Campaigns";
import StoreDossier from "@/components/pages/StoreDossier";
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
import Spotlight from "@/components/Spotlight";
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
  const [build, setBuild] = useState<{ commit: string; builtAt: string }>({ commit: "3ad5c9b", builtAt: "10/24 19:45" });
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      setPage(VALID.has(h) ? h : "dashboard");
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

  const renderPage = () => {
    switch (page) {
      case "dashboard": return <Dashboard />;
      case "stores": return <Stores onOpen={setDrawerStore} />;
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
      case "neighbor": return <NeighborCompare />;
      case "portfolio": return <PortfolioMap />;
      case "trend": return <TrendPage />;
      case "yoybreak": return <YoyBreakdown />;
      case "heatmap": return <Heatmap />;
      case "timeband": return <Timeband />;
      case "dowtime": return <DowTime />;
      case "shifthint": return <ShiftHint />;
      case "pricepoint": return <PricePoint />;
      case "pricerollup": return <PriceRollup />;
      case "menucross": return <MenuCrossRank />;
      case "limitedmenu": return <LimitedMenu />;
      case "targetsim": return <TargetSim />;
      case "typebench": return <TypeBench />;
      case "dataquality": return <DataQuality />;
      case "seasoncurve": return <SeasonCurve />;
      case "enkaipotential": return <EnkaiPotential />;
      case "priceelasticity": return <PriceElasticity />;
      case "bestpractice": return <BestPractice />;
      case "weekdayuplift": return <WeekdayUplift />;
      case "concentration": return <Concentration />;
      case "menulifecycle": return <MenuLifecycle />;
      case "catcostmatrix": return <CatCostMatrix />;
      case "pricingendings": return <PricingEndings />;
      case "spendcomponents": return <SpendComponents />;
      case "potentialhub": return <PotentialHub />;
      case "storepotential": return <StorePotential />;
      case "kpicockpit": return <KpiCockpit />;
      case "grossbridge": return <GrossBridge />;
      case "happyhour": return <HappyHour />;
      case "dowheatall": return <DowHeatAll />;
      case "netreserve": return <NetReserve />;
      case "restyreserve": return <RestyReserve />;
      case "pl": return <ProfitLoss />;
      case "labor": return <LaborFl />;
      case "billspend": return <BillSpend />;
      case "breakeven": return <Breakeven />;
      case "timeexpense": return <TimeExpense />;
      case "profitdriver": return <ProfitDriver />;
      case "budgetfw": return <BudgetActualFw />;
      case "typeprofit": return <TypeProfitBench />;
      case "upside": return <UpsidePotential />;
      case "plyoy": return <ProfitLossYoy />;
      case "pltrend": return <ProfitTrend />;
      case "dailytrend": return <DailyTrend />;
      case "execdash": return <ExecDashboard />;
      case "profitcard": return <StoreProfitCard />;
      case "fldecomp": return <FlDecomp />;
      case "actionplan": return <ActionPlan />;
      case "genderhub": return <GenderHub />;
      case "menupareto": return <MenuPareto />;
      case "otoshipen": return <OtoshiPen />;
      case "bandtanka": return <BandTanka />;
      case "kpitree": return <KpiTree />;
      case "menumatrix": return <MenuMatrix />;
      case "menureform": return <MenuReform />;
      case "strategicitems": return <StrategicItems />;
      case "menuweekly": return <MenuWeekly />;
      case "profitband": return <ProfitBand />;
      case "gender": return <Gender />;
      case "forecast": return <Forecast />;
      case "yoymatrix": return <YoyMatrix />;
      case "spenddriver": return <SpendDriver />;
      case "hodaicontrib": return <HodaiContrib />;
      case "costbench": return <CostBench />;
      case "purchasecost": return <PurchaseCost />;
      case "costimpact": return <CostImpact />;
      case "catbuybench": return <CatBuyBench />;
      case "buysaleslink": return <BuySalesLink />;
      case "buyseason": return <BuySeason />;
      case "recovery": return <ProfitRecovery />;
      case "realfl": return <RealFl />;
      case "effquad": return <EffQuad />;
      case "rampup": return <RampUp />;
      case "costalert": return <CostAlert />;
      case "buyconcentration": return <BuyConcentration />;
      case "profitbridge": return <ProfitBridge />;
      case "storebridge": return <StoreBridge />;
      case "sgadiag": return <SgaDiag />;
      case "grossrecovery": return <GrossRecovery />;
      case "actionboard": return <ActionBoard />;
      case "trendalert": return <TrendAlert />;
      case "profitmap": return <ProfitMap />;
      case "skubench": return <SkuBench />;
      case "unifiedalert": return <UnifiedAlert />;
      case "hodaidash": return <HodaiDash />;
      case "grossrank": return <GrossRank />;
      case "hqsummary": return <HqSummary />;
      case "monthlyreport": return <MonthlyReport />;
      case "budget": return <BudgetActual />;
      case "catmix": return <CatMix />;
      case "scenario": return <ProfitScenario />;
      case "scorecard": return <ScoreCard />;
      case "momentum": return <Momentum />;
      case "autoinsights": return <AutoInsights />;
      case "weekagenda": return <WeekAgenda />;
      case "oppsummary": return <OppSummary />;
      case "boardpack": return <BoardPack />;
      case "promoeffect": return <PromoEffect />;
      case "promoregister": return <PromoRegister />;
      case "nextaction": return <NextAction />;
      case "promocal": return <PromoCalendar />;
      case "crossdeploy": return <CrossDeploy />;
      case "storealert": return <StoreAlerts />;
      case "coupon": return <CouponPromo />;
      case "couponmatch": return <CouponMatch />;
      case "discountloss": return <DiscountLoss />;
      case "budgetalloc": return <BudgetAlloc />;
      case "mediaroi": return <MediaRoi />;
      case "actionsheet": return <ActionSheet />;
      case "storenotes": return <StoreNotes />;
      case "drawings": return <Drawings />;
      case "capex": return <CapexPage />;
      case "properties": return <Properties />;
      case "ms": return <Ms />;
      case "userreq": return <UserRequests />;
      case "feedback": return <FeedbackPage />;
      case "corp": return <CorpPage />;
      case "history": return <History />;
      case "manual": return <Manual />;
      case "promo": return <Campaigns />;
      case "dossier": return <StoreDossier />;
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
        <span className="t">店舗情報管理</span>
        <button onClick={() => window.dispatchEvent(new Event("spotlight:open"))} aria-label="横断検索"><Icon name="Search" size={18} /></button>
        <button aria-label="通知"><Icon name="Bell" size={18} /></button>
      </div>

      <Sidebar
        page={page}
        collapsed={collapsed}
        appTheme={appTheme}
        onNavigate={navigate}
        onToggleCollapse={toggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
        onSetTheme={setAppTheme}
        onLogout={doLogout}
        build={build}
      />

      <main className="main">{renderPage()}</main>

      {mobileOpen && <div className="scrim show" onClick={() => setMobileOpen(false)} style={{ zIndex: 35 }} />}

      <Drawer store={drawerStore} onClose={() => setDrawerStore(null)} />
      <Spotlight />
      <Toast />
    </div>
  );
}

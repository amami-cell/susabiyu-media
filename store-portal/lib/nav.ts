// サイドバーのナビ定義（仕様書 2-2 の並び）
export type NavEntry =
  | { sec: string }
  | { line: true }
  | {
      k: string;
      icon: string; // lucide-react のコンポーネント名
      t: string;
      g?: boolean; // Google 連携バッジ
      cnt?: number; // 件数バッジ
      ext?: boolean; // 外部リンク ↗
      soon?: boolean; // （準備中）
      emoji?: string; // 絵文字アイコン（仕様書 2-2 外部ツール）
    };

export const NAV: NavEntry[] = [
  { k: "dashboard", icon: "LayoutDashboard", t: "ダッシュボード" },
  { k: "schedule", icon: "CalendarDays", t: "スケジュール", g: true },
  { k: "stores", icon: "Store", t: "店舗一覧" },
  { k: "idpw", icon: "KeyRound", t: "ID・PW" },
  { k: "vendors", icon: "Briefcase", t: "取引先" },
  { k: "equipment", icon: "Package", t: "貸与備品管理" },
  { k: "vehicles", icon: "Car", t: "社用車" },
  { k: "drawings", icon: "Ruler", t: "図面・見積" },
  { k: "capex", icon: "Landmark", t: "CAPEX" },
  { k: "properties", icon: "Building2", t: "募集物件・賃料相場" },
  { sec: "マーケティング" },
  { k: "hqsummary", icon: "LayoutDashboard", t: "本部販促サマリー" },
  { k: "monthlyreport", icon: "FileBarChart", t: "月次経営レポート" },
  { k: "boardpack", icon: "Presentation", t: "経営会議パック" },
  { k: "budget", icon: "Flag", t: "予実管理" },
  { k: "dossier", icon: "ClipboardList", t: "店舗カルテ" },
  { k: "actionsheet", icon: "ClipboardCheck", t: "店舗別アクションシート" },
  { k: "promo", icon: "Target", t: "販促ハブ" },
  { k: "minutes", icon: "FileText", t: "議事録" },
  { sec: "売上・前年比" },
  { k: "forecast", icon: "TrendingUp", t: "着地予測" },
  { k: "targetsim", icon: "Target", t: "目標達成シミュレーター" },
  { k: "trendalert", icon: "Activity", t: "月次トレンド異常" },
  { k: "yoymatrix", icon: "Grid3x3", t: "前年比マトリックス" },
  { k: "spenddriver", icon: "Coins", t: "客単価ドライバー" },
  { k: "yoybreak", icon: "SplitSquareHorizontal", t: "前年差分解" },
  { k: "kpitree", icon: "Network", t: "KPI分解ツリー" },
  { k: "trend", icon: "Activity", t: "店舗トレンド" },
  { sec: "利益・原価" },
  { k: "grossrank", icon: "BarChart3", t: "粗利貢献額" },
  { k: "profitmap", icon: "ScatterChart", t: "利益ポジショニング" },
  { k: "costbench", icon: "Scale", t: "原価率ベンチマーク" },
  { k: "hodaidash", icon: "Beer", t: "放題採算" },
  { k: "hodaicontrib", icon: "Beer", t: "飲み放題・お通し" },
  { k: "catmix", icon: "PieChart", t: "カテゴリミックス" },
  { k: "scenario", icon: "SlidersHorizontal", t: "粗利シナリオ試算" },
  { sec: "メニュー・商品" },
  { k: "abc", icon: "BarChart3", t: "ABC分析" },
  { k: "menumatrix", icon: "ScatterChart", t: "メニュー分析" },
  { k: "menureform", icon: "Wand2", t: "メニュー改定シミュレーター" },
  { k: "strategicitems", icon: "Star", t: "戦略商品の店舗比較" },
  { k: "menuweekly", icon: "Activity", t: "週別メニュー推移" },
  { k: "skubench", icon: "BookOpen", t: "メニュー品目数" },
  { k: "pricepoint", icon: "Coins", t: "プライスポイント分析" },
  { k: "pricerollup", icon: "TrendingUp", t: "全社値上げロールアップ" },
  { k: "menucross", icon: "Star", t: "全社メニュー横断ランキング" },
  { k: "limitedmenu", icon: "Sparkles", t: "期間限定・フェアの全社効果" },
  { sec: "時間帯・稼働" },
  { k: "heatmap", icon: "CalendarClock", t: "稼働ヒートマップ" },
  { k: "timeband", icon: "Clock", t: "時間帯別売上" },
  { k: "dowtime", icon: "Grid3x3", t: "曜日×時間帯" },
  { k: "shifthint", icon: "UsersRound", t: "シフト最適化の示唆" },
  { k: "profitband", icon: "Scale", t: "稼ぐ時間帯" },
  { k: "gender", icon: "Users", t: "客層分析（男女）" },
  { sec: "全店・比較" },
  { k: "autoinsights", icon: "Sparkles", t: "自動インサイト" },
  { k: "oppsummary", icon: "Gem", t: "機会サマリー（全社）" },
  { k: "unifiedalert", icon: "Zap", t: "統合アラート" },
  { k: "scorecard", icon: "Gauge", t: "全店スコアカード" },
  { k: "momentum", icon: "Rocket", t: "モメンタム・ボード" },
  { k: "portfolio", icon: "Target", t: "店舗ポートフォリオ" },
  { k: "neighbor", icon: "Scale", t: "近隣比較" },
  { sec: "施策・販促" },
  { k: "coupon", icon: "Ticket", t: "媒体クーポン" },
  { k: "discountloss", icon: "Scissors", t: "値引き・ロス分析" },
  { k: "budgetalloc", icon: "Wallet", t: "販促予算配分" },
  { k: "mediaroi", icon: "Coins", t: "媒体費ROI分析" },
  { k: "promoeffect", icon: "TrendingUp", t: "施策効果測定" },
  { k: "promocal", icon: "CalendarDays", t: "販促カレンダー" },
  { k: "nextaction", icon: "Lightbulb", t: "打ち手レコメンド" },
  { k: "crossdeploy", icon: "Workflow", t: "成功施策の横展開" },
  { sec: "タスク" },
  { k: "storealert", icon: "TriangleAlert", t: "店舗アラート" },
  { k: "tasks", icon: "ListChecks", t: "タスク" },
  { k: "alerts", icon: "Bell", t: "許可・アラート", cnt: 8 },
  { k: "ms", icon: "ClipboardCheck", t: "MS・レセ・試食" },
  { k: "change", icon: "FilePenLine", t: "変更申請" },
  { k: "workflow", icon: "Workflow", t: "ワークフロー", soon: true },
  { k: "userreq", icon: "UserPlus", t: "ユーザー申請" },
  { k: "feedback", icon: "Lightbulb", t: "サイト改善要望" },
  { line: true },
  { k: "manual", icon: "BookOpen", t: "マニュアル" },
  { sec: "マスタ" },
  { k: "corp", icon: "Database", t: "法人マスタ" },
  { k: "history", icon: "History", t: "情報変更履歴" },
  { sec: "外部ツール" },
  { k: "instagram", icon: "Instagram", t: "インスタ投稿確認", ext: true, emoji: "📷" },
];

export const PAGE_TITLES: Record<string, string> = Object.fromEntries(
  NAV.filter((n): n is Extract<NavEntry, { k: string }> => "k" in n).map((n) => [n.k, n.t])
);

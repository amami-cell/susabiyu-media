import type { Collections, Versions } from "./types";

// サーバー側のモックデータ。実アプリでは DB/外部APIに差し替える。
// 店舗名は susabiyu-media グループの実店舗をデモとして使用。
export const DEPT_COLOR: Record<string, string> = {
  第一営業部: "#6d28d9",
  第二営業部: "#1d4ed8",
  第三営業部: "#15803d",
  特販部: "#b45309",
};

// ページ権限（仕様書 6: pageAccess でメニュー表示/非表示を制御）。
// 本部ロールは全画面可視。別ロールはここを false にすると自動で非表示になる。
const PAGE_ACCESS: Record<string, boolean> = {
  dashboard: true, schedule: true, stores: true, media: true, reviews: true, idpw: true,
  vendors: true, equipment: true, vehicles: true, drawings: true, capex: true, properties: true,
  promo: true, minutes: true, tasks: true, alerts: true, ms: true, change: true,
  workflow: true, userreq: true, feedback: true, manual: true, corp: true, history: true, instagram: true,
};

export const collections: Collections = {
  user: { name: "天野 修吾", dept: "本部", initial: "天", role: "本部" },
  pageAccess: PAGE_ACCESS,
  stores: [
    { id: "0001006", name: "大衆寿司酒場すさび湯", code: "0001006", dept: "—", area: "—", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001015", name: "すさび湯 歌舞伎町", code: "0001015", dept: "—", area: "東京・新宿", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001069", name: "ひよこ飯店", code: "0001069", dept: "—", area: "—", genre: "中華", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001097", name: "ARATA", code: "0001097", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001111", name: "ちゃーちゃん", code: "0001111", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001131", name: "CRAFTMAN UMAMI", code: "0001131", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001137", name: "料理と酒 たいだい", code: "0001137", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001151", name: "NagaGutsu", code: "0001151", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001154", name: "熊の鳥焼", code: "0001154", dept: "—", area: "—", genre: "焼鳥", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001160", name: "ルクアLargo", code: "0001160", dept: "—", area: "大阪・梅田", genre: "ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001162", name: "味のたぬきや", code: "0001162", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001163", name: "フレンチ酒場GOLD", code: "0001163", dept: "—", area: "—", genre: "フレンチ・ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001168", name: "GOLD京都ポルタ店", code: "0001168", dept: "—", area: "京都", genre: "フレンチ・ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001169", name: "すさび湯三宮店", code: "0001169", dept: "—", area: "兵庫・神戸", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001712", name: "すさび湯京都烏丸", code: "0001712", dept: "—", area: "京都", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001713", name: "門真Largo", code: "0001713", dept: "—", area: "大阪・門真", genre: "ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001728", name: "すさび湯 天満橋店", code: "0001728", dept: "—", area: "大阪・天満橋", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001729", name: "フレンチ酒場GOLDお初", code: "0001729", dept: "—", area: "—", genre: "フレンチ・ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001739", name: "ぎふや 天満橋店", code: "0001739", dept: "—", area: "大阪・天満橋", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001742", name: "すさび湯 京都三条店", code: "0001742", dept: "—", area: "京都", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001743", name: "すさび湯 新宿東口店", code: "0001743", dept: "—", area: "東京・新宿", genre: "鮨・和食", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0001770", name: "フレンチ酒場GOLD 横浜ジョイナス店", code: "0001770", dept: "—", area: "神奈川・横浜", genre: "フレンチ・ビストロ", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
    { id: "0002004", name: "んだんだ", code: "0002004", dept: "—", area: "—", genre: "—", status: "営業中", statusKey: "g", tel: "—", open: "—", warn: 0 },
  ],
  notices: [],
  schedule: [],
  media: [],
  reviews: [],
  changes: [
    { id: "c1", store: "ARATA", field: "電話番号", to: "06-6212-1097", applicant: "第二営業部 林", status: "申請中", date: "10/23" },
    { id: "c2", store: "すさび湯 三条店", field: "ステータス", to: "契約待ち", applicant: "第三営業部 森", status: "承認", date: "10/22" },
    { id: "c3", store: "お初天神GOLD", field: "営業時間", to: "17:00-24:00", applicant: "特販部 中村", status: "差戻し", date: "10/20" },
    { id: "c4", store: "すさび湯 烏丸店", field: "改装予定", to: "2026/11 着工", applicant: "第三営業部 森", status: "申請中", date: "10/19" },
  ],
  tasks: [
    { id: "t1", title: "三条店の賃貸契約書アップロード", assignee: "第三営業部 森", due: "10/28", status: "進行中", priority: "高" },
    { id: "t2", title: "烏丸店 改装見積の取得（3社）", assignee: "本部 天野", due: "10/31", status: "未着手", priority: "高" },
    { id: "t3", title: "媒体一覧 Google 連携の再認証", assignee: "本部 情報システム", due: "11/05", status: "未着手", priority: "中" },
    { id: "t4", title: "10月分 MS レポート集計", assignee: "本部 天野", due: "11/02", status: "進行中", priority: "中" },
    { id: "t5", title: "社用車 任意保険の更新確認", assignee: "総務", due: "10/25", status: "完了", priority: "低" },
  ],
  alerts: [
    { id: "a1", store: "すさび湯 三条店", kind: "営業許可証 未登録", due: "期限 11/10", level: "critical" },
    { id: "a2", store: "すさび湯 三条店", kind: "賃貸契約書 未登録", due: "期限 11/10", level: "critical" },
    { id: "a3", store: "すさび湯 烏丸店", kind: "深夜酒類提供届 要更新", due: "期限 11/20", level: "critical" },
    { id: "a4", store: "お初天神GOLD", kind: "未入力項目 1件", due: "—", level: "warn" },
    { id: "a5", store: "すさび湯 梅田本店", kind: "防火管理者 変更届", due: "期限 12/01", level: "warn" },
    { id: "a6", store: "ARATA", kind: "食品衛生責任者 要確認", due: "期限 12/15", level: "warn" },
    { id: "a7", store: "梅田GOLD", kind: "消防点検 日程未確定", due: "—", level: "warn" },
    { id: "a8", store: "ひよこ飯店", kind: "媒体連携エラー（ぐるなび）", due: "—", level: "warn" },
  ],
  vendors: [
    { id: "v1", name: "大阪フードサプライ", category: "食材卸", contact: "営業部 田中", tel: "06-6300-0001", stores: 9 },
    { id: "v2", name: "関西酒類販売", category: "酒類卸", contact: "西村", tel: "06-6300-0002", stores: 12 },
    { id: "v3", name: "ナニワ厨房設備", category: "厨房機器", contact: "保守課", tel: "06-6300-0003", stores: 14 },
    { id: "v4", name: "クリーンプロ関西", category: "清掃・衛生", contact: "受付", tel: "06-6300-0004", stores: 11 },
    { id: "v5", name: "ミヤコ内装", category: "内装・改装", contact: "設計 森本", tel: "075-200-0005", stores: 4 },
    { id: "v6", name: "セキュリティ大阪", category: "警備・防犯", contact: "24h受付", tel: "06-6300-0006", stores: 13 },
  ],
  equipment: [
    { id: "eq1", item: "iPad（POS）", store: "すさび湯 梅田本店", qty: 4, status: "貸与中", assignedTo: "店長 加藤" },
    { id: "eq2", item: "モバイルプリンタ", store: "すさび湯 三宮店", qty: 3, status: "貸与中", assignedTo: "店長 佐藤" },
    { id: "eq3", item: "券売機", store: "ひよこ飯店", qty: 1, status: "修理", assignedTo: "—" },
    { id: "eq4", item: "制服（冬）", store: "本部倉庫", qty: 60, status: "在庫", assignedTo: "—" },
    { id: "eq5", item: "ハンディ端末", store: "ARATA", qty: 5, status: "貸与中", assignedTo: "店長 林" },
    { id: "eq6", item: "ビールサーバー", store: "たいだい", qty: 2, status: "廃棄", assignedTo: "—" },
  ],
  vehicles: [
    { id: "ve1", name: "ハイエース", plate: "大阪 800 あ 12-34", store: "本部", inspection: "2027/03", insurance: "2026/11" },
    { id: "ve2", name: "軽バン（配送）", plate: "なにわ 480 さ 56-78", store: "第一営業部", inspection: "2026/12", insurance: "2027/02" },
    { id: "ve3", name: "営業車 プリウス", plate: "京都 300 た 90-12", store: "第三営業部", inspection: "2027/06", insurance: "2027/01" },
    { id: "ve4", name: "冷蔵トラック", plate: "神戸 100 か 34-56", store: "本部", inspection: "2026/11", insurance: "2026/12" },
  ],
  credentials: [
    { id: "cr1", service: "食べログ 管理画面", store: "すさび湯 梅田本店", loginId: "umeda_honten", password: "demo-pass-0001", url: "https://owner.tabelog.com" },
    { id: "cr2", service: "Google ビジネス", store: "すさび湯 梅田本店", loginId: "susabiyu.umeda@example.com", password: "demo-pass-0002", url: "https://business.google.com" },
    { id: "cr3", service: "ぐるなび 加盟店", store: "ひよこ飯店", loginId: "hiyoko1069", password: "demo-pass-0003", url: "https://pro.gnavi.co.jp" },
    { id: "cr4", service: "Instagram", store: "梅田GOLD", loginId: "umeda_gold_official", password: "demo-pass-0004", url: "https://instagram.com" },
  ],
  minutes: [],
  drawings: [
    { id: "d1", store: "すさび湯 烏丸店", kind: "見積", title: "客席改装 A工事", amount: 8650000, date: "10/23", status: "確認待ち" },
    { id: "d2", store: "すさび湯 烏丸店", kind: "図面", title: "1F レイアウト図 rev.3", amount: null, date: "10/22", status: "作成中" },
    { id: "d3", store: "お初天神GOLD", kind: "見積", title: "厨房排気ダクト更新", amount: 1240000, date: "10/18", status: "確定" },
    { id: "d4", store: "ARATA", kind: "図面", title: "看板デザイン提案", amount: null, date: "10/15", status: "確定" },
    { id: "d5", store: "すさび湯 三条店", kind: "見積", title: "新規内装 一式", amount: 23800000, date: "10/12", status: "確認待ち" },
  ],
  capex: [
    { id: "cx1", store: "すさび湯 烏丸店", title: "客席改装", category: "改装", amount: 8650000, applicant: "第三営業部 森", status: "一次承認" },
    { id: "cx2", store: "お初天神GOLD", title: "厨房ダクト更新", category: "設備", amount: 1240000, applicant: "特販部 中村", status: "決裁済" },
    { id: "cx3", store: "すさび湯 三条店", title: "新規出店 内装", category: "出店", amount: 23800000, applicant: "第三営業部 森", status: "申請中" },
    { id: "cx4", store: "熊の鳥焼", title: "空調更新", category: "設備", amount: 980000, applicant: "第一営業部 高橋", status: "却下" },
  ],
  properties: [
    { id: "p1", area: "大阪キタ", name: "梅田スカイフロント 2F", size: 42, rent: 1260000, unit: 30000, status: "商談中" },
    { id: "p2", area: "難波", name: "なんば南ビル 1F", size: 28, rent: 980000, unit: 35000, status: "募集中" },
    { id: "p3", area: "神戸", name: "三宮センター街 B1", size: 35, rent: 770000, unit: 22000, status: "募集中" },
    { id: "p4", area: "京都", name: "四条烏丸 角地", size: 24, rent: 840000, unit: 35000, status: "成約" },
  ],
  ms: [
    { id: "ms1", store: "すさび湯 梅田本店", kind: "MS", date: "10/20", score: "88点", staff: "外部調査" },
    { id: "ms2", store: "ARATA", kind: "試食", date: "10/19", score: "新メニュー3品 承認", staff: "本部 天野" },
    { id: "ms3", store: "ひよこ飯店", kind: "レセプト", date: "10/16", score: "指摘2件", staff: "第二営業部 林" },
    { id: "ms4", store: "熊の鳥焼", kind: "MS", date: "10/12", score: "92点", staff: "外部調査" },
  ],
  userreq: [
    { id: "u1", name: "山田 太郎", dept: "第一営業部", type: "新規登録", status: "申請中", date: "10/24" },
    { id: "u2", name: "鈴木 花子", dept: "本部", type: "権限変更", status: "承認", date: "10/22" },
    { id: "u3", name: "佐々木 健", dept: "第二営業部", type: "退職", status: "承認", date: "10/20" },
    { id: "u4", name: "田口 実", dept: "特販部", type: "新規登録", status: "却下", date: "10/18" },
  ],
  feedback: [
    { id: "f1", author: "第三営業部 森", category: "店舗一覧", text: "一覧にエリア別の集計行がほしい。", votes: 12, status: "対応中" },
    { id: "f2", author: "本部 天野", category: "媒体一覧", text: "口コミ評価の推移グラフを出したい。", votes: 9, status: "受付" },
    { id: "f3", author: "第一営業部 高橋", category: "タスク", text: "期限が近い順の既定ソートがほしい。", votes: 7, status: "完了" },
    { id: "f4", author: "特販部 中村", category: "全般", text: "ダークモードの文字コントラストを上げたい。", votes: 3, status: "見送り" },
  ],
  corp: [
    { id: "co1", name: "株式会社ネクサスグループ", rep: "代表取締役 天野", stores: 118, founded: "2008/06", fiscalMonth: "3月" },
    { id: "co2", name: "ネクサスフード合同会社", rep: "代表 西村", stores: 18, founded: "2016/04", fiscalMonth: "9月" },
    { id: "co3", name: "GOLD ダイニング株式会社", rep: "代表 中村", stores: 6, founded: "2019/11", fiscalMonth: "3月" },
  ],
  history: [
    { id: "h1", at: "10/24 18:02", target: "すさび湯 烏丸店", field: "ステータス", by: "第三営業部 森", before: "営業中", after: "改装予定" },
    { id: "h2", at: "10/23 14:30", target: "ARATA", field: "電話番号", by: "第二営業部 林", before: "06-6212-0000", after: "06-6212-1097" },
    { id: "h3", at: "10/22 09:11", target: "すさび湯 三条店", field: "ステータス", by: "第三営業部 森", before: "—", after: "契約待ち" },
    { id: "h4", at: "10/20 20:45", target: "お初天神GOLD", field: "営業時間", by: "特販部 中村", before: "17:00-23:00", after: "17:00-24:00" },
  ],
  manual: [
    { id: "man1", category: "衛生", title: "食品衛生マニュアル 2026年版", updated: "2026/09/01" },
    { id: "man2", category: "接客", title: "接客サービス基準書", updated: "2026/07/15" },
    { id: "man3", category: "システム", title: "店舗情報管理ポータル 操作ガイド", updated: "2026/10/24" },
    { id: "man4", category: "防災", title: "防火・避難マニュアル", updated: "2026/05/30" },
  ],
};

// コレクション別の最終更新時刻（仕様書 5-1 /api/state/version 相当）
export const versions: Versions = Object.fromEntries(
  Object.keys(collections).map((k) => [k, 1700000000000])
) as Versions;

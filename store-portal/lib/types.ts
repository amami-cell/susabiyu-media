export type StatusKey = "g" | "p" | "a" | "x" | "r";

export interface Store {
  id: string;
  name: string;
  code: string;
  dept: string;
  area: string;
  genre: string;
  status: string;
  statusKey: StatusKey;
  tel: string;
  open: string;
  warn: number;
  media?: string;
  note?: string;
}

export interface Notice {
  id: string;
  date: string;
  text: string;
  tag: "NEW" | "更新" | "期限" | "完了";
}

export interface ScheduleEvent {
  id: string;
  date: string; // MM/DD
  time: string;
  title: string;
  store: string;
  kind: "MS" | "試食" | "会議" | "点検" | "その他";
}

export interface MediaRow {
  id: string;
  store: string;
  source: "食べログ" | "ぐるなび" | "Google" | "Instagram";
  rating: number; // 0-5
  reviews: number;
  synced: boolean;
}

export interface CouponPromo {
  id: string;          // = cd
  cd: string;          // FW tenpoCd
  store: string;       // 店名（ABC分析と同じ表記）
  kyakutanka: number;  // FW客単価(税込・期間平均)。クーポン関与売上の係数
  tabelog: string;     // 食べログ クーポン打ち出し
  gnavi: string;       // ぐるなび クーポン打ち出し
  hotpepper: string;   // ホットペッパー クーポン打ち出し
  google: string;      // Google／その他
  enkaiPlan: string;   // 宴会・コース打ち出し内容
  sources: string;     // 参照URL・メモ
  counts: Record<string, number>; // 月(YYYY-MM)→クーポン利用件数(手入力)
  mediaFees?: Record<string, number>; // 媒体掲載費(円/月)を媒体別に手入力。key=tabelog/gnavi/hotpepper。未設定時はROI試算の既定額を使用
  updatedAt: string;
}

export interface Campaign {
  id: string;
  name: string;         // 施策名
  start: string;        // 開始 YYYY-MM-DD
  end: string;          // 終了 YYYY-MM-DD
  stores: string;       // 対象店（「全店」またはカンマ区切り）
  media: string;        // 媒体（HPG／ぐるなび／食べログ／SNS 等）
  budget: number;       // 予算（円）
  kpiTarget: string;    // 目標KPI（自由記述・例：来店+300組）
  actualSales: number;  // 実績：関与売上（円・手入力 or クーポン連動）
  costRate: number;     // 原価率%（粗利貢献の算出用。既定30）
  status: "計画" | "実施中" | "終了";
  memo: string;
}

export interface Review {
  id: string;
  store: string;
  source: MediaRow["source"];
  rating: number;
  date: string;
  author: string;
  text: string;
}

export interface ChangeRequest {
  id: string;
  store: string;
  field: string;
  to: string;
  applicant: string;
  status: "申請中" | "承認" | "差戻し";
  date: string;
}

export interface Task {
  id: string;
  title: string;
  assignee: string;
  due: string;
  status: "未着手" | "進行中" | "完了";
  priority: "高" | "中" | "低";
}

export interface Alert {
  id: string;
  store: string;
  kind: string;
  due: string;
  level: "critical" | "warn";
}

export interface Vendor {
  id: string;
  name: string;
  category: string;
  contact: string;
  tel: string;
  stores: number;
}

export interface Equipment {
  id: string;
  item: string;
  store: string;
  qty: number;
  status: "貸与中" | "在庫" | "修理" | "廃棄";
  assignedTo: string;
}

export interface Vehicle {
  id: string;
  name: string;
  plate: string;
  store: string;
  inspection: string; // 車検満了
  insurance: string; // 任意保険満了
}

export interface Credential {
  id: string;
  service: string;
  store: string;
  loginId: string;
  password: string;
  url: string;
}

export interface Minute {
  id: string;
  date: string;
  title: string;
  attendees: string;
  summary: string;
}

export interface Drawing {
  id: string;
  store: string;
  kind: "図面" | "見積";
  title: string;
  amount: number | null;
  date: string;
  status: "作成中" | "確認待ち" | "確定";
}

export interface Capex {
  id: string;
  store: string;
  title: string;
  category: string;
  amount: number;
  applicant: string;
  status: "申請中" | "一次承認" | "決裁済" | "却下";
}

export interface Property {
  id: string;
  area: string;
  name: string;
  size: number; // 坪
  rent: number; // 月額
  unit: number; // 坪単価
  status: "募集中" | "商談中" | "成約";
}

export interface MsRecord {
  id: string;
  store: string;
  kind: "MS" | "レセプト" | "試食";
  date: string;
  score: string;
  staff: string;
}

export interface UserRequest {
  id: string;
  name: string;
  dept: string;
  type: "新規登録" | "権限変更" | "退職";
  status: "申請中" | "承認" | "却下";
  date: string;
}

export interface Feedback {
  id: string;
  author: string;
  category: string;
  text: string;
  votes: number;
  status: "受付" | "対応中" | "完了" | "見送り";
}

export interface Corp {
  id: string;
  name: string;
  rep: string;
  stores: number;
  founded: string;
  fiscalMonth: string;
}

export interface HistoryEntry {
  id: string;
  at: string;
  target: string;
  field: string;
  by: string;
  before: string;
  after: string;
}

export interface ManualDoc {
  id: string;
  category: string;
  title: string;
  updated: string;
}

export interface User {
  name: string;
  dept: string;
  initial: string;
  role: string;
}

export interface Collections {
  user: User;
  pageAccess: Record<string, boolean>;
  stores: Store[];
  notices: Notice[];
  schedule: ScheduleEvent[];
  media: MediaRow[];
  couponPromo: CouponPromo[];
  campaigns: Campaign[];
  reviews: Review[];
  changes: ChangeRequest[];
  tasks: Task[];
  alerts: Alert[];
  vendors: Vendor[];
  equipment: Equipment[];
  vehicles: Vehicle[];
  credentials: Credential[];
  minutes: Minute[];
  drawings: Drawing[];
  capex: Capex[];
  properties: Property[];
  ms: MsRecord[];
  userreq: UserRequest[];
  feedback: Feedback[];
  corp: Corp[];
  history: HistoryEntry[];
  manual: ManualDoc[];
}

export type CollectionKey = keyof Collections;
export type Versions = Record<string, number>;

export interface BuildInfo {
  build: string;
  commit: string;
  message: string;
  builtAt: string;
}

export interface SessionInfo {
  authed: boolean;
  user: User | null;
}

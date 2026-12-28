"use client";
import MonthlyReport from "./MonthlyReport";
import ActionSheet from "./ActionSheet";
import BoardFinanceSummary from "./BoardFinanceSummary";
import BoardUpsideSummary from "./BoardUpsideSummary";
import WeekAgenda from "./WeekAgenda";
import { printPage } from "@/lib/exportUtil";
import { Icon } from "../Icon";

// 経営会議パック：月次経営レポート（経営要点＋最重要トップ5込み）＋全店アクションシートを
// 1ページに束ね、1クリックで印刷/PDF。各埋め込みコンポーネントは印刷対象だけを描画。
export default function BoardPack() {
  const dateStr = new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
  return (
    <div className="pg">
      {/* 印刷時のみ各ページ上下に出るランニングヘッダー／フッター */}
      <div className="bp-runhdr print-only" aria-hidden="true"><span>経営会議パック</span><span>イニシエート（HASSIN グループ）</span></div>
      <div className="bp-runftr print-only" aria-hidden="true"><span>作成日 {dateStr}　｜　数値は確定実績と試算（上限の目安）を含む</span><span>ページ番号はブラウザの印刷設定「ヘッダーとフッター」で付与できます</span></div>

      <div className="page-head no-print">
        <h2>経営会議パック</h2>
        <span className="sp">月次経営レポート（経営要点・最重要トップ5込み）＋全社利益伸びしろ＋全店アクションシートを1つに束ねて<b>一括印刷／PDF</b>。会議資料に。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />一括印刷／PDF</button>
        </span>
      </div>

      <div className="bp-sec no-print"><Icon name="FileBarChart" size={14} />① 月次経営レポート</div>
      <div className="bp-break"><MonthlyReport embedded /></div>

      <div className="bp-sec no-print"><Icon name="Scale" size={14} />② 実仕入ベース 原価・FL／全社利益ブリッジ</div>
      <div className="bp-break"><BoardFinanceSummary /></div>

      <div className="bp-sec no-print"><Icon name="Gem" size={14} />③ 全社 利益伸びしろ（業態ベンチマーク到達 試算）</div>
      <div className="bp-break"><BoardUpsideSummary /></div>

      <div className="bp-sec no-print"><Icon name="ClipboardCheck" size={14} />④ 今週やること（会議議題・決めること／担当／期限 記入欄つき）</div>
      <div className="bp-break"><WeekAgenda embedded /></div>

      <div className="bp-sec no-print"><Icon name="ClipboardCheck" size={14} />⑤ 店舗別アクションシート（全店・1店1ページ）</div>
      <ActionSheet embedded defaultMode="all" />

      <div className="card no-print" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 上から順に、①月次経営レポート → ②実仕入ベース原価・FL／利益ブリッジ → ③全社利益伸びしろ（業態ベンチ到達 試算）→ ④今週の会議議題（記入欄つき）→ ⑤全イニシ店のアクションシート（1店1ページ）が続きます。「一括印刷／PDF」で会議配布用に通し印刷できます（画面の操作UIは印刷されません）。数値は<b>確定実績（P&L・Infomart実仕入）と試算（改善余地）</b>を含みます。余地・リカバリー系は上限の目安で、ページ間で算定基準が異なるため合算できません。</div>
      </div>
    </div>
  );
}

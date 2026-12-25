"use client";
import { useMemo } from "react";
import { buildAutoInsights, type Tier, type Insight } from "@/lib/autoInsights";
import { printPage, downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";

// 会議用「今週やること」ダイジェスト。
// 自動インサイト（AutoInsights）の抽出結果を、会議をそのまま進行できる1枚のアジェンダに再構成する。
// 分析フィードではなく「議題→決めること→担当→期限」の会議ワークシート。印刷して配布・書き込み可。
const TIER_LAB: Record<Tier, string> = { crit: "要対応", warn: "注意", opp: "機会", good: "好調" };
const TIER_CLS: Record<Tier, string> = { crit: "ai-crit", warn: "ai-warn", opp: "ai-opp", good: "ai-good" };

export default function WeekAgenda({ embedded = false }: { embedded?: boolean }) {
  const { items, counts } = useMemo(() => buildAutoInsights(), []);
  // 議題は「要対応→注意→機会」を優先度順に。好調は最後に“横展開ネタ”として少数だけ。
  const agenda = useMemo(() => {
    const order: Tier[] = ["crit", "warn", "opp"];
    const main = order.flatMap((t) => items.filter((i) => i.tier === t));
    const good = items.filter((i) => i.tier === "good").slice(0, 3);
    return [...main, ...good].slice(0, 18);
  }, [items]);

  // 全社ヘッドライン（KPI分解の全社行があれば主題に）
  const headline = items.find((i) => i.id === "kpi-head");
  const today = new Date();
  const dstr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;

  const open = (i: Insight) => { if (i.cd) window.dispatchEvent(new CustomEvent("spotlight:store", { detail: i.cd })); };
  const goPage = (i: Insight) => { if (i.page) location.hash = i.page; };

  const exportCsv = () => {
    const head = ["優先", "区分", "店舗", "議題", "決めること", "担当", "期限"];
    const body = agenda.map((i) => [TIER_LAB[i.tier], i.kind, i.store ?? "", `${i.title}／${i.detail}`, "", "", ""]);
    downloadCsv(`会議アジェンダ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      {!embedded && (
        <div className="page-head no-print">
          <h2>今週やること（会議アジェンダ）</h2>
          <span className="sp">自動インサイトを<b>会議進行シート</b>に再構成。議題ごとに<b>決めること・担当・期限</b>を記入でき、そのまま<b>印刷／PDF</b>で配布できます。各議題から店舗360°・詳細分析へ。</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷／PDF</button>
          </span>
        </div>
      )}

      {!embedded && <div className="wa-title print-only"><b>本部販促会議 アジェンダ</b> — {dstr}</div>}

      <div className="card wa-head">
        <div className="wa-head-l">
          <div className="wa-head-h"><Icon name="Flag" size={15} />今週のサマリー <small>{dstr} 時点・自動抽出</small></div>
          {headline && <div className="wa-headline">{headline.title}<span className="wa-headline-d">{headline.detail}</span></div>}
        </div>
        <div className="wa-counts">
          {(["crit", "warn", "opp", "good"] as Tier[]).map((t) => (
            <div key={t} className={`wa-count ${TIER_CLS[t]}`}><div className="wa-count-v">{counts[t]}</div><div className="wa-count-k">{TIER_LAB[t]}</div></div>
          ))}
        </div>
      </div>

      <div className="card">
        <table className="roi-tbl wa-tbl">
          <thead>
            <tr>
              <th style={{ width: 34 }}>#</th>
              <th className="rowh" style={{ textAlign: "left" }}>議題（店舗・要点）</th>
              <th style={{ width: 150 }}>決めること</th>
              <th style={{ width: 92 }}>担当</th>
              <th style={{ width: 92 }}>期限</th>
              <th className="no-print" style={{ width: 120 }}>リンク</th>
            </tr>
          </thead>
          <tbody>
            {agenda.map((i, idx) => (
              <tr key={i.id}>
                <td className="num muted">{idx + 1}</td>
                <td className="rowh" style={{ textAlign: "left" }}>
                  <div className="wa-ag-top">
                    <span className={`wa-badge ${TIER_CLS[i.tier]}`}>{TIER_LAB[i.tier]}</span>
                    <span className="wa-kind">{i.kind}</span>
                    {i.cd && i.store ? <StoreName cd={i.cd} name={i.store} /> : i.store ? <b>{i.store}</b> : null}
                  </div>
                  <div className="wa-ag-title">{i.title}</div>
                  <div className="wa-ag-detail">{i.detail}</div>
                </td>
                <td className="wa-fill" />
                <td className="wa-fill" />
                <td className="wa-fill" />
                <td className="no-print">
                  <div className="wa-links">
                    {i.cd && <button className="exp-btn" onClick={() => open(i)} aria-label={`${i.store ?? ""} の店舗360°を開く`}><Icon name="Maximize2" size={11} />360°</button>}
                    {i.page && <button className="exp-btn" onClick={() => goPage(i)}><Icon name="ChevronsRight" size={11} />詳細</button>}
                  </div>
                </td>
              </tr>
            ))}
            {!agenda.length && <tr><td colSpan={6} className="muted" style={{ padding: 16, textAlign: "center" }}>今週の議題はありません（大きな異常・機会の自動検知なし）。</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 自動インサイト（失速・前年割れ・原価・値引き・弱い曜日・KPI主因・予算配分・シフト・価格帯・媒体ROI）を優先度順に会議議題化したものです。<b>決めること・担当・期限</b>は会議中に記入してください（印刷して配布可）。最終判断は現場状況を踏まえて行ってください。</div>
      </div>
    </div>
  );
}

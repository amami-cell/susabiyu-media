"use client";
import { useMemo, useState } from "react";
import { buildOppSummary, type OppRow } from "@/lib/oppSummary";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => { const a = Math.abs(v); return (v < 0 ? "−" : "") + (a >= 1e8 ? "¥" + (a / 1e8).toFixed(2) + "億" : a >= 1e4 ? "¥" + Math.round(a / 1e4).toLocaleString() + "万" : "¥" + Math.round(a).toLocaleString()); };
type SortKey = "sales" | "gap" | "slack" | "budget" | "priceup";

export default function OppSummary() {
  const rows = useMemo(() => buildOppSummary(), []);
  const [sort, setSort] = useState<SortKey>("priceup");
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));

  const sorted = useMemo(() => {
    const val = (r: OppRow) => sort === "sales" ? r.sales : sort === "gap" ? r.gapCount : sort === "slack" ? r.slackCount : sort === "budget" ? Math.max(0, r.budgetDelta ?? 0) : r.priceUp50;
    return [...rows].sort((a, b) => val(b) - val(a));
  }, [rows, sort]);

  const totGap = rows.reduce((s, r) => s + r.gapCount, 0);
  const totUp = rows.reduce((s, r) => s + r.priceUp50, 0);
  const totUnder = rows.filter((r) => (r.budgetDelta ?? 0) > 0).reduce((s, r) => s + (r.budgetDelta ?? 0), 0);

  const exportCsv = () => {
    const head = ["店舗", "税抜売上", "空白価格帯数", "空白帯", "閑散枠数", "最薄バンド", "最薄シェア%", "現状媒体費", "推奨媒体費", "媒体増減", "値上げ余地(値ごろ+¥50)", "推奨アクション"];
    const body = sorted.map((r) => [nm(r.name), Math.round(r.sales), r.gapCount, r.gapLabels.join("／"), r.slackCount, r.thinBand ?? "", r.thinShare.toFixed(0), r.budgetCur != null ? Math.round(r.budgetCur) : "", r.budgetAlloc != null ? Math.round(r.budgetAlloc) : "", r.budgetDelta != null ? Math.round(r.budgetDelta) : "", Math.round(r.priceUp50), r.recommend]);
    downloadCsv(`機会サマリー_全社_${todayTag()}`, [head, ...body]);
  };

  const Th = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <th className={`op-th${sort === k ? " on" : ""}`} onClick={() => setSort(k)} aria-sort={sort === k ? "descending" : "none"}>
      <button className="op-th-btn">{children}{sort === k && <Icon name="ChevronDown" size={11} />}</button>
    </th>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>機会サマリー（全社）</h2>
        <span className="sp">攻めの打ち手を全イニシ店で横断集計。<b>空白価格帯・シフト閑散枠・媒体費の再配分・値上げ余地</b>を一覧＆ソート。本部の施策優先度づけに。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
      </div>

      <div className="card">
        <div className="sh-summary">
          <div className="sh-sum-card"><span className="sh-sum-lab">空白価格帯</span><span className="sh-sum-v">{totGap}<em style={{ fontSize: 13 }}>件</em></span><span className="sh-sum-sub">品目を置く余地（全店計）</span></div>
          <div className="sh-sum-card"><span className="sh-sum-lab">媒体費 増配分の余地</span><span className="sh-sum-v">{yen(totUnder)}</span><span className="sh-sum-sub">提案が現状超の店の合計</span></div>
          <div className="sh-sum-card"><span className="sh-sum-lab">値上げ余地（+¥50）</span><span className="sh-sum-v">{yen(totUp)}</span><span className="sh-sum-sub">値ごろ帯・粗利の短期試算</span></div>
        </div>
      </div>

      <div className="card">
        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="機会サマリー 全社一覧（列見出しクリックでソート）">
          <table className="op-tbl">
            <thead>
              <tr>
                <th className="op-nm">店舗</th>
                <Th k="sales">税抜売上</Th>
                <Th k="gap">空白価格帯</Th>
                <Th k="slack">閑散枠</Th>
                <Th k="budget">媒体 再配分</Th>
                <Th k="priceup">値上げ余地(+¥50)</Th>
                <th className="op-rec-h">推奨アクション</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.cd}>
                  <td className="op-nm"><button className="ba-link" onClick={() => open(r.cd)} aria-label={`${nm(r.name)} の店舗360°`}>{nm(r.name)}</button></td>
                  <td className="op-num">{yen(r.sales)}</td>
                  <td className="op-num">{r.gapCount > 0 ? <><b>{r.gapCount}</b><span className="op-sub">{r.gapLabels.join("／")}円</span></> : <span className="muted">—</span>}</td>
                  <td className="op-num">{r.slackCount > 0 ? <><b>{r.slackCount}</b>枠{r.thinBand && <span className="op-sub">最薄 {r.thinBand} {r.thinShare.toFixed(0)}%</span>}</> : <span className="muted">—</span>}</td>
                  <td className="op-num">
                    {r.budgetDelta != null
                      ? <span className={r.budgetDelta > 1 ? "fc-up" : r.budgetDelta < -1 ? "fc-down" : ""}>{r.budgetDelta >= 0 ? "+" : "−"}{yen(Math.abs(r.budgetDelta))}</span>
                      : <span className="muted">—</span>}
                  </td>
                  <td className="op-num fc-up">+{yen(r.priceUp50)}</td>
                  <td className="op-rec">{r.recommend}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="as-box-note" style={{ marginTop: 8 }}>※ 空白価格帯＝出数レンジ内で品目の無い価格帯（客単価を押し上げる余地）。閑散枠＝ピーク比25%未満の営業枠（人員見直し余地）。媒体 再配分＝バランス配分提案と現状媒体費の差（＋＝増配分の余地）。値上げ余地＝値ごろ帯の出数×¥50の粗利（需要一定の短期試算）。列見出しクリックでソート。クリックで店舗360°。</div>
      </div>
    </div>
  );
}

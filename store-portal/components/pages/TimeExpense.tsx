"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildTimeExpense } from "@/lib/timeExpense";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (n < 0 ? "▲" : "") + Math.round(Math.abs(n) / 1e4).toLocaleString() + "万";
const num = (n: number) => Math.round(n).toLocaleString();

export default function TimeExpense() {
  const r = useMemo(() => buildTimeExpense(), []);
  const t = r.totals;
  const maxRate = Math.max(1, ...r.hours.map((h) => h.laborRate));

  const exportCsv = () => {
    const head = ["時刻", "売上", "人件費", "人件費率%", "人時", "貢献利益"];
    const body = r.hours.map((h) => [`${h.h}時`, Math.round(h.sales), Math.round(h.expense), h.laborRate, Math.round(h.people), Math.round(h.contrib)]);
    downloadCsv(`時間帯別人件費_貢献利益_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>時間帯別 人件費・貢献利益</h2>
        <span className="sp">
          FWの<b>時間帯別人件費</b>（{r.period}・イニ23店）から、時間帯ごとに<b>人件費を回収できているか</b>を可視化。
          貢献利益（売上×粗利率{r.marginRate}%−人件費）がマイナスの時間帯＝<b>人を置いても粗利で人件費を賄えない</b>＝シフト削減の候補です。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 時間帯配賦の人件費率（{r.period}）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>{t.laborRate}%</div>
          {r.worstHour && <div style={{ fontSize: 12, color: "var(--muted)" }}>最も人件費率が高い時間帯：<b style={{ color: "var(--warn)" }}>{r.worstHour.h}時（{r.worstHour.laborRate}%）</b></div>}
        </div>
        <div className="roi-sum">
          {r.bands.map((b) => (
            <div key={b.key} className="roi-sum-c">
              <div className="roi-sum-v" style={{ color: b.laborRate <= 25 ? "var(--ok)" : b.laborRate <= 35 ? "var(--warn)" : "var(--crit)" }}>{b.laborRate}%</div>
              <div className="roi-sum-k">{b.lab.split(" ")[0]}<br /><span className="muted">売上構成{b.salesShare}% / 貢献{man(b.contrib)}</span></div>
            </div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 人件費率＝時間帯人件費÷時間帯売上。アイドル帯（14-16時）は売上が薄く人件費率が高くなりがち＝人の張り付けを見直す余地。
          人件費は「時間帯配賦の実働人件費」で、総人件費（社保・固定給込み）とは定義が異なります（時間帯の相対比較に使ってください）。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🕒</span>時刻別 人件費率・貢献利益</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="時刻別人件費（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><th className="rowh" style={{ textAlign: "left" }}>時刻</th><th style={{ minWidth: 140 }}>人件費率</th><th>人件費率</th><th>売上</th><th>人時</th><th>貢献利益</th></tr>
            </thead>
            <tbody>
              {r.hours.map((h) => (
                <tr key={h.h}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{h.h}時</td>
                  <td>
                    <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                      <span style={{ display: "block", height: "100%", width: `${(h.laborRate / maxRate) * 100}%`, background: h.laborRate <= 25 ? "var(--ok)" : h.laborRate <= 35 ? "var(--warn)" : "var(--crit)" }} />
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: h.laborRate <= 25 ? "var(--ok)" : h.laborRate <= 35 ? "var(--warn)" : "var(--crit)" }}>{h.laborRate}%</td>
                  <td className="num muted">{man(h.sales)}</td>
                  <td className="num muted">{num(h.people)}</td>
                  <td className="num" style={{ color: h.contrib >= 0 ? "var(--ok)" : "var(--crit)" }}>{man(h.contrib)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ バー＝人件費率（緑≦25%／黄25-35%／赤35%超）。貢献利益が赤字（▲）の時刻＝売上の粗利で人件費を賄えていない＝開店前後・アイドル帯の人員圧縮やピーク寄せの検討余地。「シフト最適化の示唆」ページと併用を。</div>
      </div>
    </div>
  );
}

"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildDailyTrend } from "@/lib/dailyTrend";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const yoyCol = (v: number | null) => (v == null ? "var(--muted)" : v >= 100 ? "var(--ok)" : v >= 90 ? "var(--warn)" : "var(--crit)");

export default function DailyTrend() {
  const r = useMemo(() => buildDailyTrend(), []);
  const maxDow = Math.max(1, ...r.companyDow.map((d) => d.avg));
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, openDays: (s) => s.openDays, avgDaily: (s) => s.avgDaily,
    lowCount: (s) => s.lowCount, highCount: (s) => s.highCount, closedCount: (s) => s.closedCount,
    yoy: (s) => s.yoy ?? -Infinity,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "営業日", "中央値日商", "急落日数", "急増日数", "休業日数", "前年比%"];
    const body = r.stores.map((s) => [s.name, s.openDays, s.avgDaily, s.lowCount, s.highCount, s.closedCount, s.yoy ?? ""]);
    downloadCsv(`日次売上トレンド_異常検知_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>日次売上トレンド・異常検知</h2>
        <span className="sp">
          FWの日別売上（{r.period}・全{r.totals.stores}店）から、<b>曜日別の売上プロファイル</b>と<b>急落日・急増日・休業日</b>を自動検知。
          「いつ・どの店で」売上が大きく動いたかが分かります。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社で最も売れる曜日 / 弱い曜日</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>{r.totals.bestDow}曜 <span style={{ fontSize: 18, color: "var(--muted)" }}>↔</span> {r.totals.worstDow}曜</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.totals.low}</div><div className="roi-sum-k">急落日（延べ）<br /><span className="muted">中央値の60%以下</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{r.totals.high}</div><div className="roi-sum-k">急増日（延べ）<br /><span className="muted">中央値の1.6倍以上</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.totals.closed}</div><div className="roi-sum-k">休業日（延べ）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.bestDow}曜</div><div className="roi-sum-k">最強曜日</div></div>
        </div>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>全社 曜日別 平均日商（合計）</div>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="曜日別売上" style={{ overflowX: "auto" }}>
            <table className="roi-tbl"><tbody>
              {r.companyDow.map((d) => (
                <tr key={d.w}>
                  <td className="rowh" style={{ textAlign: "left", minWidth: 40 }}>{d.w}</td>
                  <td style={{ minWidth: 160 }}>
                    <span style={{ display: "block", height: 13, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                      <span style={{ display: "block", height: "100%", width: `${(d.avg / maxDow) * 100}%`, background: d.w === r.totals.bestDow ? "var(--ok)" : d.w === r.totals.worstDow ? "var(--warn)" : "var(--blue)" }} />
                    </span>
                  </td>
                  <td className="num roi-final">{man(d.avg)}</td>
                  <td className="num muted">{d.idx}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>※ 指数は全曜日平均=100。弱い曜日（黄）は曜日クーポン・限定メニューで底上げ、強い曜日（緑）は予約・人員を厚くして取りこぼし防止。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📉</span>急落日ワースト（いつ・どの店）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="急落日ワースト（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th className="rowh" style={{ textAlign: "left" }}>日付</th><th style={{ textAlign: "left" }}>店舗</th><th>売上</th><th>中央値比</th></tr></thead>
            <tbody>
              {r.worstDays.map((d, i) => (
                <tr key={i}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{d.m}/{d.day}（{d.week}）</td>
                  <td style={{ textAlign: "left" }}>{d.name}</td>
                  <td className="num muted">{man(d.sales)}</td>
                  <td className="num roi-final" style={{ color: "var(--crit)" }}>{d.ratio}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 中央値比＝その日の売上÷その店の中央値日商。同じ日に複数店が急落していれば天候・地域イベント・システム要因、単店なら店固有の事情（臨時休業・貸切・設備）を確認。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 異常日・前年比（急落日が多い順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別異常日（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="営業日" k="openDays" sort={sort} toggle={toggle} /><ThSort label="中央値日商" k="avgDaily" sort={sort} toggle={toggle} /><ThSort label="急落日" k="lowCount" sort={sort} toggle={toggle} /><ThSort label="急増日" k="highCount" sort={sort} toggle={toggle} /><ThSort label="休業日" k="closedCount" sort={sort} toggle={toggle} /><ThSort label="前年比" k="yoy" sort={sort} toggle={toggle} /></tr></thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num muted">{s.openDays}</td>
                  <td className="num muted">{man(s.avgDaily)}</td>
                  <td className="num roi-final" style={{ color: s.lowCount >= 15 ? "var(--crit)" : s.lowCount >= 8 ? "var(--warn)" : "var(--fg)" }}>{s.lowCount}</td>
                  <td className="num muted">{s.highCount}</td>
                  <td className="num" style={{ color: s.closedCount > 0 ? "var(--warn)" : "var(--muted)" }}>{s.closedCount}</td>
                  <td className="num" style={{ color: s.yoy != null && s.yoy <= 300 ? yoyCol(s.yoy) : "var(--muted)" }} title={s.yoy != null && s.yoy > 300 ? "前年同期の売上が僅少（新店・改装明け等）のため前年比は参考外" : undefined}>{s.yoy == null ? "–" : s.yoy <= 300 ? s.yoy + "%" : "新店*"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 急落日が多い店は売上が不安定（曜日依存が強い／特定日に落ちる）。前年比と併せ、底上げの打ち手を「曜日別 底上げ機会」「販促カレンダー」で検討できます。<br />＊「新店*」＝前年同期の売上が僅少（新店・改装明け等）で前年比が参考外の店（CSVには実測値を出力）。</div>
      </div>
    </div>
  );
}

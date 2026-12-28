"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { buildCostAlert } from "@/lib/costAlert";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const SEV: Record<string, string> = { crit: "var(--crit)", warn: "var(--warn)", ok: "var(--surface2)" };

export default function CostAlert() {
  const r = useMemo(() => buildCostAlert(), []);
  const allMonths = Array.from({ length: 11 }, (_, i) => i + 1);
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, base: (s) => s.base,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "月", "実原価率%", "基準%", "乖離pt", "深刻度", "影響額"];
    const body = r.flags.map((f) => [f.name, f.ini ? "○" : "", `${f.m}月`, f.rate, f.base, f.dev, f.sev === "crit" ? "重大" : "注意", f.impactYen]);
    downloadCsv(`原価率月次アラート_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>原価率 月次アラート（異常月検知）</h2>
        <span className="sp">
          店舗×月の<b>実原価率</b>（Infomart実仕入÷ABC月次売上）を、その店の<b>基準（月次中央値）</b>と比較。
          <b style={{ color: "var(--warn)" }}>+{r.warnPt}pt</b>以上を注意、<b style={{ color: "var(--crit)" }}>+{r.critPt}pt</b>以上を重大として検知。仕入ロス・過剰仕入の発生月を特定（{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.flags.filter((f) => f.sev === "crit").length}</div><div className="roi-sum-k">重大アラート（月）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.flags.filter((f) => f.sev === "warn").length}</div><div className="roi-sum-k">注意アラート（月）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.stores.filter((s) => s.flagCount > 0).length}</div><div className="roi-sum-k">該当店舗</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{man(r.totImpact)}</div><div className="roi-sum-k">基準乖離の合計（目安・損失額でない）</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>※ 影響額＝（乖離pt÷100）×その月の売上。基準より高い月だけを計上した概算（全社{man(r.totImpact)}）。基準は各店の月次実原価率の中央値。<br />※ これは<b>基準乖離の目安であって損失額でも回収可能額でもありません</b>。年末・宴会期の酒類まとめ仕入がある月は「急騰」と出やすい（飲放仕入は実原価率を押し上げるため）点に注意してください。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🌡️</span>店舗別 月次ヒートマップ（基準比の乖離）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="月次原価率ヒートマップ（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="基準" k="base" sort={sort} toggle={toggle} />{allMonths.map((m) => <th key={m}>{m}月</th>)}</tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                  <td className="num muted">{s.base}%</td>
                  {allMonths.map((m) => {
                    const mo = s.months.find((x) => x.m === m);
                    if (!mo) return <td key={m} className="num" style={{ color: "var(--faint)" }}>–</td>;
                    const bg = mo.sev === "crit" ? "rgba(239,68,68,.28)" : mo.sev === "warn" ? "rgba(245,158,11,.24)" : "transparent";
                    const col = mo.sev === "ok" ? "var(--muted)" : "var(--fg)";
                    return <td key={m} className="num" style={{ background: bg, color: col, fontWeight: mo.sev !== "ok" ? 700 : 400 }} title={`${m}月 実原価率${mo.rate}%（基準${s.base}% / ${mo.dev >= 0 ? "+" : ""}${mo.dev}pt）`}>{mo.rate}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">セル＝各月の実原価率%。<span style={{ color: "var(--warn)" }}>黄</span>＝注意(+{r.warnPt}pt〜)、<span style={{ color: "var(--crit)" }}>赤</span>＝重大(+{r.critPt}pt〜)。連続する赤は恒常的な仕入過多、単月の赤はスポット発注・ロスの疑い。</div>
      </div>

      {r.flags.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🚨</span>影響額の大きい異常月 TOP20</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="異常月ランキング（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>店舗</th><th>月</th><th>実原価率</th><th>基準</th><th>乖離</th><th>深刻度</th><th>影響額</th></tr></thead>
              <tbody>
                {r.flags.slice(0, 20).map((f, i) => (
                  <tr key={i}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={f.cd} name={f.name} ini={f.ini} /></td>
                    <td className="num">{f.m}月</td>
                    <td className="num" style={{ color: "var(--warn)" }}>{f.rate}%</td>
                    <td className="num muted">{f.base}%</td>
                    <td className="num" style={{ color: SEV[f.sev] }}>+{f.dev}pt</td>
                    <td className="num"><span className="roi-pill" style={{ color: SEV[f.sev], borderColor: SEV[f.sev] }}>{f.sev === "crit" ? "重大" : "注意"}</span></td>
                    <td className="num roi-final" style={{ color: "var(--crit)" }}>{man(f.impactYen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

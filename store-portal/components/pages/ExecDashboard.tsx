"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildExecDashboard } from "@/lib/execDashboard";
import { buildPurchaseCost } from "@/lib/purchaseCost";
import { buildRealFl } from "@/lib/realFl";
import { buildProfitRecovery } from "@/lib/profitRecovery";
import { printPage } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const toneColor: Record<string, string> = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)", fg: "var(--fg)" };
const go = (page?: string) => { if (page) location.hash = page; };

export default function ExecDashboard() {
  const r = useMemo(() => buildExecDashboard(), []);
  const pc = useMemo(() => buildPurchaseCost(), []);
  const rf = useMemo(() => buildRealFl(), []);
  const pr = useMemo(() => buildProfitRecovery(), []);
  const driverMax = Math.max(1, ...r.driverTotals.map((d) => d.total));
  const { q, setQ, sort, toggle, view } = useTableSort(r.alerts, {
    name: (a) => a.name, reason: (a) => a.reason,
  }, { text: (a) => a.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>経営ダッシュボード</h2>
        <span className="sp">全社の主要指標（{r.period}）を1画面に。各カードはクリックで詳細ページへ。会議・月次報告用。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {r.groups.map((g) => (
        <div className="card roi-card" key={g.title}>
          <h3 style={{ marginTop: 2 }}>{g.title}</h3>
          <div className="sp-cards" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
            {g.kpis.map((k) => (
              <button key={k.key} className="sp-card" onClick={() => go(k.page)} style={{ textAlign: "left", cursor: k.page ? "pointer" : "default", border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "12px 14px" }} aria-label={`${k.label} ${k.value}`}>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{k.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: toneColor[k.tone || "fg"], lineHeight: 1.15, marginTop: 2 }}>{k.value}</div>
                {k.sub && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{k.sub}</div>}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🧾</span>実仕入ベース 原価・FL（Infomart／イニシエート{pc.totals.stores}店）</h3>
        <div className="sp-cards" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
          <button className="sp-card" onClick={() => go("purchasecost")} style={{ textAlign: "left", cursor: "pointer", border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "12px 14px" }} aria-label={`全社 実原価率 ${pc.totals.actualRate}%`}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>全社 実原価率</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: pc.totals.gapRate > 2 ? "var(--crit)" : pc.totals.gapRate > 0 ? "var(--warn)" : "var(--ok)", lineHeight: 1.15, marginTop: 2 }}>{pc.totals.actualRate}%</div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>理論 {pc.totals.theoRate}%（差 {pc.totals.gapRate >= 0 ? "+" : ""}{pc.totals.gapRate}pt）</div>
          </button>
          <button className="sp-card" onClick={() => go("realfl")} style={{ textAlign: "left", cursor: "pointer", border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "12px 14px" }} aria-label={`全社 実FL率 ${rf.avgRealFl}%`}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>全社 実FL率</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: rf.avgRealFl >= 65 ? "var(--crit)" : rf.avgRealFl >= 60 ? "var(--warn)" : "var(--ok)", lineHeight: 1.15, marginTop: 2 }}>{rf.avgRealFl}%</div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>理論FL {rf.avgTheoFl}%・65%超 {rf.rows.filter((s) => s.realFl >= 65).length}店</div>
          </button>
          <button className="sp-card" onClick={() => go("recovery")} style={{ textAlign: "left", cursor: "pointer", border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "12px 14px" }} aria-label="利益リカバリー余地">
            <div style={{ fontSize: 12, color: "var(--muted)" }}>利益リカバリー余地<span style={{ fontSize: 10 }}>※上限</span></div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--ok)", lineHeight: 1.15, marginTop: 2 }}>＋{(pr.totAll / 1e8).toFixed(2)}億</div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>原価{man(pr.totCost)}／人件費{man(pr.totLabor)}／売上{man(pr.totSales)}（同時達成は非現実的）</div>
          </button>
          <button className="sp-card" onClick={() => go("purchasecost")} style={{ textAlign: "left", cursor: "pointer", border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "12px 14px" }} aria-label="実原価と理論原価の差額">
            <div style={{ fontSize: 12, color: "var(--muted)" }}>実−理論 差額（年間）</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: pc.totals.gapYen > 0 ? "var(--warn)" : "var(--ok)", lineHeight: 1.15, marginTop: 2 }}>{pc.totals.gapYen >= 0 ? "+" : "▲"}{man(Math.abs(pc.totals.gapYen))}</div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>原価管理の目安（純ロスではない）</div>
          </button>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>※ Infomart実仕入が取れるイニシエート{pc.totals.stores}店の集計。カードクリックで各詳細ページへ。<br />※ 実原価率・実FL・差額は、飲み放題／お通し等（原価率0計上）の<b>酒類仕入が分子に入る一方で理論原価に対応項目が無い</b>ため構造的に高めに出ます（全売上ベースだと実≒理論）。差額は純粋な仕入ロスではなく原価管理の目安です。<br />※「利益リカバリー余地」は3レバー上限の理論和。下の「利益改善ポテンシャル」や「粗利率リカバリー試算」と<b>同じ利益源を別角度で見ているため合算できません</b>。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">💡</span>利益改善ポテンシャル（全社 {man(r.grandUpside)}）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="利益改善ポテンシャル" style={{ overflowX: "auto" }}>
          <table className="roi-tbl"><tbody>
            {r.driverTotals.map((d) => (
              <tr key={d.lab}>
                <td className="rowh" style={{ textAlign: "left", minWidth: 60 }}>{d.lab}</td>
                <td style={{ minWidth: 160 }}>
                  <span style={{ display: "block", height: 13, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                    <span style={{ display: "block", height: "100%", width: `${(d.total / driverMax) * 100}%`, background: "var(--ok)" }} />
                  </span>
                </td>
                <td className="num roi-final">{man(d.total)}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
        <div className="roi-note">※ 各店の最優先ドライバー実行時の年間利益改善の見込み合計（理論原価ベース・上限の目安）。内訳は「利益ドライバー統合診断」で。上の「利益リカバリー余地」等とは算定基準が異なり合算不可。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🚨</span>本部が今見るべき店</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.alerts.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="重点店（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="区分" k="reason" sort={sort} toggle={toggle} /><th style={{ textAlign: "left" }}>状況</th><th>詳細へ</th></tr></thead>
            <tbody>
              {view.map((a) => (
                <tr key={a.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={a.cd} name={a.name} /></td>
                  <td className="num"><span className="roi-pill" style={{ color: a.reason === "赤字" ? "var(--crit)" : a.reason === "失速" ? "var(--warn)" : "var(--blue)", borderColor: a.reason === "赤字" ? "var(--crit)" : a.reason === "失速" ? "var(--warn)" : "var(--blue)" }}>{a.reason}</span></td>
                  <td style={{ textAlign: "left", fontSize: 12, color: "var(--muted)" }}>{a.detail}</td>
                  <td className="num"><button className="na-btn" onClick={() => go(a.page)}>開く</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 赤字（損益分岐点割れ）・失速（利益率低下）・改善余地（利益ドライバー）を統合。「開く」で各詳細ページへ。</div>
      </div>
    </div>
  );
}

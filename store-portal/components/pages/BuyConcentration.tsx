"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildBuyConcentration } from "@/lib/buyConcentration";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { Store360Button } from "../Store360";

const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const LV: Record<string, { c: string; t: string }> = { high: { c: "var(--crit)", t: "高集中" }, mid: { c: "var(--warn)", t: "中集中" }, low: { c: "var(--ok)", t: "分散" } };

export default function BuyConcentration() {
  const r = useMemo(() => buildBuyConcentration(), []);
  const [selCd, setSelCd] = useState<string | null>(null);
  const sel = r.rows.find((x) => x.cd === selCd) || null;

  const exportCsv = () => {
    const head = ["店舗", "イニ", "実仕入", "分類数", "最大分類", "最大分類構成比%", "上位3構成比%", "HHI", "集中度"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.purchase, s.catCount, s.top1.cat, s.top1.share, s.top3Share, s.hhi, LV[s.level].t]);
    downloadCsv(`分類集中度_仕入リスク_${todayTag()}`, [head, ...body]);
  };

  const maxHhi = Math.max(1, ...r.rows.map((s) => s.hhi));
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name, maxShare: (s) => s.top1.share, top3Share: (s) => s.top3Share, catCount: (s) => s.catCount,
  }, { text: (s) => s.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>分類集中度・仕入リスク</h2>
        <span className="sp">
          Infomart分類別金額から、各店の仕入が<b>少数分類に偏っているか</b>を<b>HHI</b>（Σ構成比²）で算定。
          上位分類への依存が高いほど<b style={{ color: "var(--crit)" }}>価格変動・供給途絶の影響</b>を受けやすい。全社平均HHI {r.avgHhi}／上位3平均 {r.avgTop3}%（{r.periodLabel}）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{r.rows.filter((s) => s.level === "high").length}</div><div className="roi-sum-k">高集中店(HHI≥2000)</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{r.rows.filter((s) => s.level === "mid").length}</div><div className="roi-sum-k">中集中店(1500〜)</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{r.rows.filter((s) => s.level === "low").length}</div><div className="roi-sum-k">分散店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.avgTop3}%</div><div className="roi-sum-k">上位3分類 平均依存</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>※ HHI＝各分類の構成比(%)の二乗和。1分類100%＝10000、均等分散ほど小。当データの実測レンジ（最大≒2435）に合わせ、≥2000 高集中（1〜2分類に依存）、1500〜2000 中、未満 分散で色分け。<br />※ <b>Infomart経由の仕入分類のみ</b>の集中度です。青果等を店外・現金で仕入れている店は掲載分類が少なく高集中に見える場合があり、実際の供給リスクとは必ずしも一致しません。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>店舗別 集中度（HHI高い順・行クリックで内訳）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="集中度ランキング（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><th>集中度</th><th style={{ minWidth: 120 }}>HHI</th><th>最大分類</th><ThSort label="最大構成比" k="maxShare" sort={sort} toggle={toggle} /><ThSort label="上位3依存" k="top3Share" sort={sort} toggle={toggle} /><ThSort label="分類数" k="catCount" sort={sort} toggle={toggle} /></tr></thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd} onClick={() => setSelCd(s.cd === selCd ? null : s.cd)} style={{ cursor: "pointer", background: s.cd === selCd ? "var(--surface2)" : undefined }}>
                  <td className="rowh" style={{ textAlign: "left" }}>{s.cd === selCd ? "▸ " : ""}{s.name}{s.ini ? <span className="roi-badge" style={{ marginLeft: 5 }}>ini</span> : null}</td>
                  <td className="num"><span className="roi-pill" style={{ color: LV[s.level].c, borderColor: LV[s.level].c }}>{LV[s.level].t}</span></td>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ flex: 1, height: 11, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                        <span style={{ display: "block", height: "100%", width: `${(s.hhi / maxHhi) * 100}%`, background: LV[s.level].c }} />
                      </span>
                      <span className="num" style={{ minWidth: 42 }}>{s.hhi}</span>
                    </span>
                  </td>
                  <td style={{ textAlign: "left", fontSize: 12 }}>{s.top1.cat}</td>
                  <td className="num" style={{ color: LV[s.level].c }}>{s.top1.share}%</td>
                  <td className="num muted">{s.top3Share}%</td>
                  <td className="num muted">{s.catCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">行クリックで分類内訳を表示。高集中店は、主力分類の<b>価格改定・相見積・代替仕入先</b>の確保が効きます。</div>
      </div>

      {sel && (
        <div className="card">
          <h3 style={{ marginTop: 2, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span><span className="emoji">📦</span>{sel.name} の分類内訳（実仕入 {man(sel.purchase)}・HHI {sel.hhi}）</span><Store360Button cd={selCd} /></h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label={`${sel.name} 分類内訳`} style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>分類</th><th>金額</th><th style={{ minWidth: 140 }}>構成比</th><th>全店中央値</th><th>偏り</th></tr></thead>
              <tbody>
                {sel.cats.slice(0, 20).map((c) => {
                  const med = r.catMedianShare[c.cat] ?? 0;
                  const over = c.share - med;
                  return (
                    <tr key={c.cat}>
                      <td className="rowh" style={{ textAlign: "left" }}>{c.cat}</td>
                      <td className="num muted">{man(c.yen)}</td>
                      <td>
                        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ flex: 1, height: 10, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                            <span style={{ display: "block", height: "100%", width: `${Math.min(100, c.share)}%`, background: "var(--blue)" }} />
                          </span>
                          <span className="num" style={{ minWidth: 40 }}>{c.share.toFixed(1)}%</span>
                        </span>
                      </td>
                      <td className="num muted">{med}%</td>
                      <td className="num" style={{ color: over > 8 ? "var(--crit)" : over > 3 ? "var(--warn)" : "var(--muted)" }}>{over >= 0 ? "+" : ""}{over.toFixed(1)}pt</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="roi-note">「偏り」＝この店の構成比 − 全店中央値。<b style={{ color: "var(--crit)" }}>+8pt超</b>の分類は他店より突出して依存。価格交渉・発注見直しの優先対象。</div>
        </div>
      )}
    </div>
  );
}

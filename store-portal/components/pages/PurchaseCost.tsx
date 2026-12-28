"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildPurchaseCost, type PcMonth } from "@/lib/purchaseCost";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { Store360Button } from "../Store360";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => Math.round(n / 1e4).toLocaleString() + "万";
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const signMan = (n: number) => (n >= 0 ? "+" : "▲") + man(Math.abs(n));
const signPt = (n: number) => (n >= 0 ? "+" : "▲") + Math.abs(n).toFixed(1) + "pt";

// 月次推移：各月の理論原価率/実原価率バー＋差額
function MonthTrend({ months }: { months: PcMonth[] }) {
  if (!months.length) return null;
  const mx = Math.max(...months.flatMap((m) => [m.theoRate, m.actualRate]), 1);
  const maxGap = Math.max(...months.map((m) => Math.abs(m.gapYen)), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--muted)" }}>
        <span style={{ width: 30 }} />
        <span style={{ flex: 1 }}>原価率（上段<span style={{ color: "var(--blue)" }}>理論</span>／下段<span style={{ color: "var(--crit)" }}>実仕入</span>）</span>
        <span style={{ width: 54, textAlign: "right" }}>差(pt)</span>
        <span style={{ width: 150, textAlign: "left", paddingLeft: 10 }}>差額（実−理論）</span>
      </div>
      {months.map((m) => (
        <div key={m.m} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 30, fontSize: 12, color: "var(--muted)", textAlign: "right" }}>{m.m}月</span>
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }} title={`${m.m}月 理論 ${m.theoRate}% / 実 ${m.actualRate}%`}>
            <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
              <span style={{ width: `${(m.theoRate / mx) * 100}%`, background: "var(--blue)" }} /></span>
            <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden" }}>
              <span style={{ width: `${(m.actualRate / mx) * 100}%`, background: m.actualRate > m.theoRate ? "var(--crit)" : "var(--ok)" }} /></span>
          </span>
          <span style={{ width: 54, textAlign: "right", fontSize: 12, fontWeight: 700, color: m.gapRate > 2 ? "var(--crit)" : m.gapRate > 0 ? "var(--warn)" : "var(--ok)" }}>
            {(m.gapRate >= 0 ? "+" : "▲") + Math.abs(m.gapRate).toFixed(1)}
          </span>
          <span style={{ width: 150, display: "flex", alignItems: "center", gap: 6, paddingLeft: 10 }}>
            <span style={{ flex: 1, display: "flex", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden" }}>
              <span style={{ width: `${(Math.abs(m.gapYen) / maxGap) * 100}%`, background: m.gapYen > 0 ? "var(--crit)" : "var(--ok)" }} /></span>
            <span style={{ width: 62, textAlign: "right", fontSize: 12, color: m.gapYen > 0 ? "var(--crit)" : "var(--ok)" }}>
              {(m.gapYen >= 0 ? "+" : "▲") + Math.round(Math.abs(m.gapYen) / 1e4).toLocaleString() + "万"}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

export default function PurchaseCost() {
  const r = useMemo(() => buildPurchaseCost(), []);
  const t = r.totals;
  const [selCd, setSelCd] = useState<string>(r.rows[0]?.cd ?? "");
  const sel = r.rows.find((s) => s.cd === selCd) ?? r.rows[0];
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name,
    sales: (s) => s.sales,
    theoRate: (s) => s.theoRate,
    actualRate: (s) => s.actualRate,
    gapRate: (s) => s.gapRate,
    theoCost: (s) => s.theoCost,
    actualCost: (s) => s.actualCost,
    gapYen: (s) => s.gapYen,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "税抜売上", "理論原価率%", "実原価率%", "差pt", "理論原価", "実仕入(Infomart)", "差額(実-理論)"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.sales, s.theoRate, s.actualRate, s.gapRate, Math.round(s.theoCost), s.actualCost, s.gapYen]);
    downloadCsv(`実原価vs理論原価_${todayTag()}`, [head, ...body]);
  };

  // 全社バー（理論原価 vs 実仕入、売上比）
  const maxRate = Math.max(t.theoRate, t.actualRate, 1);
  const overStores = r.rows.filter((s) => s.gapYen > 0).length;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>実原価 vs 理論原価</h2>
        <span className="sp">
          Infomart受発注の<b>実仕入額</b>（分類別金額表・{r.periodLabel}）と、FW ABC分析の<b>理論原価</b>（売上×原価率）を店舗別に突き合わせ、
          その差を<b>原価管理の目安</b>として可視化（棚卸ロス・歩留まり・値入れ差・過剰仕入の<b>点検対象</b>を早期に見つけるため）。
          ただし差は飲み放題／お通し等（原価率0計上）向けの酒類仕入が分子に入るぶん構造的に大きく出るため、<b>純粋なロス額ではありません</b>（全売上を分母に取り直すと実≒理論）。
          （実仕入と理論原価の両方を持つ<b>イニシエート{r.rows.filter((s) => s.ini).length}店</b>で比較）
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 実仕入 − 理論原価（{r.periodLabel}・{t.stores}店・税抜）<span style={{ fontSize: 11 }}>※原価管理の目安・純ロスではない</span></div>
          <div style={{ fontSize: 32, fontWeight: 800, color: t.gapYen > 0 ? "var(--warn)" : "var(--ok)", lineHeight: 1.1 }}>{signMan(t.gapYen)}円</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>売上比 {signPt(t.gapRate)}（実原価率 {t.actualRate}% − 理論原価率 {t.theoRate}%）・理論超過 {overStores}店</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{oku(t.sales)}</div><div className="roi-sum-k">税抜売上</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{oku(t.theoCost)}</div><div className="roi-sum-k">理論原価</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{oku(t.actualCost)}</div><div className="roi-sum-k">実仕入(Infomart)</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{t.theoRate}%</div><div className="roi-sum-k">理論原価率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: t.actualRate > t.theoRate ? "var(--crit)" : "var(--ok)" }}>{t.actualRate}%</div><div className="roi-sum-k">実原価率</div></div>
        </div>
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>売上に対する原価率（理論 vs 実仕入）</div>
          {[
            { lab: "理論原価率", v: t.theoRate, color: "var(--blue)" },
            { lab: "実原価率", v: t.actualRate, color: t.actualRate > t.theoRate ? "var(--crit)" : "var(--ok)" },
          ].map((b) => (
            <div key={b.lab} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 86, fontSize: 12, color: "var(--muted)" }}>{b.lab}</span>
              <span style={{ flex: 1, display: "flex", height: 16, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                <span style={{ width: `${(b.v / maxRate) * 100}%`, background: b.color }} />
              </span>
              <span style={{ width: 52, textAlign: "right", fontSize: 13, fontWeight: 700, color: b.color }}>{b.v}%</span>
            </div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>
          ※ <b>実仕入＝Infomart経由の仕入額</b>（税抜）。仕入≠売上原価のため、期末棚卸の増減やInfomart未経由の現金仕入は含まれません。
          差額は<b>原価管理の指標</b>（棚卸ロス・歩留まり・値入れ差・過剰仕入の早期検知）で、厳密な会計上のロス額ではない点に注意してください。
          理論原価は原価率が別行計上（飲み放題プラン等・原価率0）のカテゴリを加重から除外しています。
          このため<b>飲み放題／お通し向けの酒類仕入は実仕入（分子）に入る一方、対応する理論原価が無く、実原価率・差額は構造的に高めに出ます</b>（全売上を分母に取り直すと実≒理論）。差額は純ロスではなく原価管理の目安としてご覧ください。
        </div>
      </div>

      {r.hasMonthly && (
        <div className="card">
          <div className="roi-head">
            <h3 style={{ marginTop: 2, marginBottom: 0 }}><span className="emoji">📈</span>全社 月次推移（実原価率 vs 理論原価率・差額）</h3>
            <button className="exp-btn" style={{ marginLeft: "auto" }} onClick={() => {
              const head = ["月", "税抜売上", "理論原価率%", "実原価率%", "差pt", "理論原価", "実仕入", "差額(実-理論)"];
              const body = r.totalsMonthly.map((m) => [`${m.m}月`, Math.round(m.sales), m.theoRate, m.actualRate, m.gapRate, Math.round(m.theoCost), Math.round(m.actualCost), m.gapYen]);
              downloadCsv(`実原価vs理論_月次_全社_${todayTag()}`, [head, ...body]);
            }}><Icon name="Download" size={12} />CSV</button>
          </div>
          <MonthTrend months={r.totalsMonthly} />
          <div className="roi-note" style={{ marginTop: 10 }}>
            月別の<b>実仕入（Infomart分類別金額表・グループ店舗合計）</b>と<b>理論原価（ABCの売上×原価率）</b>を同月で突き合わせ。
            仕入は発注タイミングで前後するため単月の差は振れますが、<b>差額が継続してプラスの月</b>は恒常的な過剰仕入・歩留まり悪化の疑い。{r.monthlyNote}
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">⚖️</span>店舗別 実原価 vs 理論原価（差額の大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 実原価vs理論原価（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="税抜売上" k="sales" sort={sort} toggle={toggle} /><ThSort label="理論原価率" k="theoRate" sort={sort} toggle={toggle} /><ThSort label="実原価率" k="actualRate" sort={sort} toggle={toggle} /><th style={{ minWidth: 120 }}>原価率比較</th><ThSort label="差(pt)" k="gapRate" sort={sort} toggle={toggle} /><ThSort label="理論原価" k="theoCost" sort={sort} toggle={toggle} /><ThSort label="実仕入" k="actualCost" sort={sort} toggle={toggle} /><ThSort label="差額" k="gapYen" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const mx = Math.max(s.theoRate, s.actualRate, 1);
                const on = s.cd === selCd;
                return (
                  <tr key={s.cd} onClick={() => setSelCd(s.cd)} style={{ cursor: "pointer", background: on ? "var(--surface2)" : undefined }} title="クリックで下に内訳を表示">
                    <td className="rowh" style={{ textAlign: "left" }}>{on ? "▸ " : ""}{s.name}{s.ini ? <span className="roi-badge" style={{ marginLeft: 5 }}>ini</span> : null}</td>
                    <td className="num muted">{man(s.sales)}</td>
                    <td className="num muted">{s.theoRate}%</td>
                    <td className="num" style={{ color: s.actualRate > s.theoRate ? "var(--crit)" : "var(--ok)" }}>{s.actualRate}%</td>
                    <td>
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }} title={`理論 ${s.theoRate}% / 実 ${s.actualRate}%`}>
                        <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden", minWidth: 70 }}>
                          <span style={{ width: `${(s.theoRate / mx) * 100}%`, background: "var(--blue)" }} /></span>
                        <span style={{ display: "flex", height: 7, background: "var(--surface2)", borderRadius: 2, overflow: "hidden", minWidth: 70 }}>
                          <span style={{ width: `${(s.actualRate / mx) * 100}%`, background: s.actualRate > s.theoRate ? "var(--crit)" : "var(--ok)" }} /></span>
                      </span>
                    </td>
                    <td className="num roi-final" style={{ color: s.gapRate > 2 ? "var(--crit)" : s.gapRate > 0 ? "var(--warn)" : "var(--ok)" }}>{signPt(s.gapRate)}</td>
                    <td className="num muted">{man(s.theoCost)}</td>
                    <td className="num muted">{man(s.actualCost)}</td>
                    <td className="num roi-final" style={{ color: s.gapYen > 0 ? "var(--crit)" : "var(--ok)" }}>{signMan(s.gapYen)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ 原価率比較バー＝上段<span style={{ color: "var(--blue)" }}>理論原価率</span>／下段<span style={{ color: "var(--crit)" }}>実原価率</span>。
          差(pt)が<b style={{ color: "var(--warn)" }}>大きい（+2pt超）</b>の店は、理論より実仕入が売上比で上振れ＝<b>棚卸ロス・歩留まり悪化・過剰仕入</b>の<b>点検対象</b>（ただし飲放の酒類仕入でも上振れるため、純ロスと決めつけず要確認）。棚卸・発注・レシピ原価の点検を。
          マイナス（▲）は理論を下回る＝期末在庫増や期ズレ、またはInfomart外仕入の可能性。
        </div>
      </div>

      {sel && (() => {
        const mx = Math.max(sel.theoRate, sel.actualRate, 1);
        const catMax = sel.cats[0]?.yen || 1;
        const exportStoreCsv = () => {
          const head = ["商品分類", "実仕入(税抜)", "構成比%"];
          const body = sel.cats.map((c) => [c.cat, c.yen, c.share]);
          downloadCsv(`実仕入内訳_${sel.name}_${todayTag()}`, [head, ...body]);
        };
        return (
          <div className="card roi-card">
            <div className="roi-head">
              <div className="roi-title">
                <Icon name="ClipboardList" size={15} />
                <b>店舗ドリルダウン：{sel.name}</b>{sel.ini ? <span className="roi-badge" style={{ marginLeft: 6 }}>ini</span> : null}
              </div>
              <span className="exp-bar" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                <span className="abc-field" style={{ maxWidth: 240 }}>
                  <select value={selCd} onChange={(e) => setSelCd(e.target.value)} aria-label="ドリルダウンする店舗を選択">
                    {r.rows.map((s) => (
                      <option key={s.cd} value={s.cd}>{s.name}（差{signMan(s.gapYen)}）</option>
                    ))}
                  </select>
                </span>
                <Store360Button cd={selCd} />
                <button className="exp-btn" onClick={exportStoreCsv}><Icon name="Download" size={12} />CSV</button>
              </span>
            </div>

            <div className="roi-sum" style={{ marginTop: 6 }}>
              <div className="roi-sum-c"><div className="roi-sum-v">{man(sel.sales)}</div><div className="roi-sum-k">税抜売上</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{sel.theoRate}%</div><div className="roi-sum-k">理論原価率</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sel.actualRate > sel.theoRate ? "var(--crit)" : "var(--ok)" }}>{sel.actualRate}%</div><div className="roi-sum-k">実原価率</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sel.gapRate > 2 ? "var(--crit)" : sel.gapRate > 0 ? "var(--warn)" : "var(--ok)" }}>{signPt(sel.gapRate)}</div><div className="roi-sum-k">差（売上比）</div></div>
              <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sel.gapYen > 0 ? "var(--crit)" : "var(--ok)" }}>{signMan(sel.gapYen)}</div><div className="roi-sum-k">差額（実−理論）</div></div>
            </div>

            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>原価率（理論 vs 実仕入）</div>
              {[
                { lab: "理論原価率", v: sel.theoRate, yenv: sel.theoCost, color: "var(--blue)" },
                { lab: "実原価率", v: sel.actualRate, yenv: sel.actualCost, color: sel.actualRate > sel.theoRate ? "var(--crit)" : "var(--ok)" },
              ].map((b) => (
                <div key={b.lab} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ width: 86, fontSize: 12, color: "var(--muted)" }}>{b.lab}</span>
                  <span style={{ flex: 1, display: "flex", height: 16, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                    <span style={{ width: `${(b.v / mx) * 100}%`, background: b.color }} />
                  </span>
                  <span style={{ width: 52, textAlign: "right", fontSize: 13, fontWeight: 700, color: b.color }}>{b.v}%</span>
                  <span style={{ width: 62, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>{man(b.yenv)}</span>
                </div>
              ))}
            </div>

            <h4 style={{ margin: "14px 0 6px", fontSize: 13 }}>実仕入の商品分類別内訳（Infomart・{r.periodLabel}・税抜）</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {sel.cats.map((c) => (
                <div key={c.cat} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 140, fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={c.cat}>{c.cat}</span>
                  <span style={{ flex: 1, display: "flex", height: 13, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                    <span style={{ width: `${(c.yen / catMax) * 100}%`, background: "var(--purple)" }} />
                  </span>
                  <span style={{ width: 66, textAlign: "right", fontSize: 12 }}>{man(c.yen)}</span>
                  <span style={{ width: 44, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>{c.share}%</span>
                </div>
              ))}
            </div>
            <div className="roi-note" style={{ marginTop: 10 }}>
              表の行をクリックすると、その店舗の内訳に切り替わります。差額（実−理論）が<b style={{ color: "var(--crit)" }}>プラス</b>＝理論より多く仕入れている＝棚卸ロス・歩留まり・過剰仕入の疑い。
              仕入構成比の高い分類（{sel.cats.slice(0, 2).map((c) => c.cat).join("・") || "—"}）から棚卸・発注精度・レシピ原価を点検すると効果的です。
            </div>

            {sel.months.length > 0 && (
              <>
                <h4 style={{ margin: "16px 0 8px", fontSize: 13 }}>{sel.name} の月次推移（実原価率 vs 理論原価率・差額）</h4>
                <MonthTrend months={sel.months} />
              </>
            )}
          </div>
        );
      })()}

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🧺</span>全社 仕入カテゴリ構成（Infomart実仕入・{r.periodLabel}）</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {r.catTotals.slice(0, 10).map((c) => (
            <div key={c.cat} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 130, fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.cat}</span>
              <span style={{ flex: 1, display: "flex", height: 14, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                <span style={{ width: `${(c.yen / r.catTotals[0].yen) * 100}%`, background: "var(--purple)" }} />
              </span>
              <span style={{ width: 70, textAlign: "right", fontSize: 12 }}>{man(c.yen)}</span>
              <span style={{ width: 44, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>{c.share}%</span>
            </div>
          ))}
        </div>
        <div className="roi-note">
          出典：{r.source}　収集日：{r.collectedAt}　全社仕入総額（Infomart全{r.imStoreCount}店）：{yen(r.grandTotal)}。
          {r.unmatched.length ? `　理論原価データ無しで比較から除外：${r.unmatched.join("、")}。` : ""}
        </div>
      </div>
    </div>
  );
}

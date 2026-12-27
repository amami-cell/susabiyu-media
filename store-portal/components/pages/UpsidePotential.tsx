"use client";
import { useMemo, useState, Fragment } from "react";
import { Icon } from "../Icon";
import { buildUpside } from "@/lib/upside";
import { buildDataQuality, type DqRow } from "@/lib/dataQuality";
import { buildCatCostMatrix, type CcRow } from "@/lib/catCostMatrix";
import { CM_CAT_JP, type CmCat } from "@/lib/catmix";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億円" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const yenFull = (n: number) => "¥" + Math.round(n).toLocaleString();
const pct = (n: number) => n.toFixed(1) + "%";
const gapPt = (n: number) => (n > 0 ? "−" + n.toFixed(1) : "0.0") + "pt";

export default function UpsidePotential() {
  const r = useMemo(() => buildUpside(), []);
  const dqByCd = useMemo(() => {
    const m: Record<string, DqRow> = {};
    for (const x of buildDataQuality().rows) m[x.cd] = x;
    return m;
  }, []);
  const ccByCd = useMemo(() => {
    const m: Record<string, CcRow> = {};
    for (const x of buildCatCostMatrix().rows) if (x.cd) m[x.cd] = x;
    return m;
  }, []);
  const [open, setOpen] = useState<string | null>(null);
  const go = (hash: string) => { if (typeof location !== "undefined") location.hash = hash; };
  const openStore = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));
  const { q, setQ, sort, toggle, view } = useTableSort(
    r.stores,
    {
      name: (s) => s.name, type: (s) => s.type, sales: (s) => s.sales,
      opRate: (s) => s.opRate, benchOp: (s) => s.benchOp, opGapPt: (s) => s.opGapPt,
      upsideOp: (s) => s.upsideOp, costUpside: (s) => s.costUpside, laborUpside: (s) => s.laborUpside,
    },
    { text: (s) => s.name + " " + s.type, initialKey: "upsideOp" }
  );

  const exportCsv = () => {
    const head = ["店舗", "業態", "売上", "営業利益率%", "業態上位25%", "ギャップpt", "営業利益伸びしろ", "うち原価率", "うち人件費率", "原価未登録是正", "高原価カテゴリ(上位)"];
    const body = r.stores.map((s) => {
      const dq = dqByCd[s.cd];
      const cc = ccByCd[s.cd];
      const topCats = cc
        ? (Object.keys(cc.cells) as CmCat[])
            .map((c) => ({ c, cell: cc.cells[c] }))
            .filter((x) => x.cell.gain > 0 && x.cell.rate != null)
            .sort((a, b) => b.cell.gain - a.cell.gain)
            .slice(0, 3)
            .map((x) => `${CM_CAT_JP[x.c]}(原価${x.cell.rate!.toFixed(0)}%/余地${Math.round(x.cell.gain / 1e4)}万)`)
            .join(" ")
        : "";
      return [s.name, s.type, s.sales, s.opRate, s.benchOp, s.opGapPt, s.upsideOp, s.costUpside, s.laborUpside, dq?.hiddenCost ?? 0, topCats];
    });
    downloadCsv(`全社利益伸びしろ_${todayTag()}`, [head, ...body]);
  };

  const upsideRate = r.totals.sales > 0 ? (r.totals.upsideOp / r.totals.sales) * 100 : 0;

  if (!r.stores.length) {
    return (
      <div className="pg">
        <div className="page-head"><h2>全社 利益伸びしろ（業態ベンチマーク到達 試算）</h2></div>
        <div className="card"><div className="muted" style={{ padding: 16 }}>対象データ（P&Lの原価率・人件費率＋業態分類）が揃う店舗がまだありません。P&L・業態の収集が入ると自動で表示されます。</div></div>
      </div>
    );
  }

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社 利益伸びしろ（業態ベンチマーク到達 試算）</h2>
        <span className="sp">
          各店が<b>自業態の上位25%水準</b>の営業利益率に到達した場合の<b>営業利益の増分</b>を金額化（{r.totals.totalStores}店・{r.period}）。
          「どこに、いくらの伸びしろが、どの打ち手で眠っているか」を全社で俯瞰します。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Gem" size={15} />全社の伸びしろ サマリー</span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }} title={yenFull(r.totals.upsideOp)}>{man(r.totals.upsideOp)}</div><div className="roi-sum-k">営業利益 伸びしろ（年換算 試算・売上比{upsideRate.toFixed(1)}%）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.targetStores}<span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600 }}> / {r.totals.totalStores}店</span></div><div className="roi-sum-k">伸びしろのある店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }} title={yenFull(r.totals.costUpside)}>{man(r.totals.costUpside)}</div><div className="roi-sum-k">うち原価率の打ち手（目安）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }} title={yenFull(r.totals.laborUpside)}>{man(r.totals.laborUpside)}</div><div className="roi-sum-k">うち人件費率の打ち手（目安）</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 到達前提の<b>試算（上限の目安）</b>であり確定値ではありません。全社合計は<b>営業利益率ギャップでネット計算</b>（原価・人件費・その他を内包）。原価率/人件費率は<b>打ち手の目安（構成要素）</b>で、他要因と重複しうるため両者を足して営業利益伸びしろにはなりません。業態の上位25%は各業態内の分位点（線形補間）。
        </div>
      </div>

      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏷️</span>業態別ベンチマーク（上位25%水準）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="業態別ベンチマーク（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><th className="rowh" style={{ textAlign: "left" }}>業態</th><th>店数</th><th>営業利益率(平均)</th><th>営業利益率(上位25%)</th><th>原価率(上位25%)</th><th>人件費率(上位25%)</th></tr>
            </thead>
            <tbody>
              {r.types.map((t) => (
                <tr key={t.type}>
                  <td className="rowh" style={{ textAlign: "left" }}>{t.type}</td>
                  <td className="num muted">{t.count}</td>
                  <td className="num muted">{pct(t.avgOp)}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>{pct(t.benchOp)}</td>
                  <td className="num muted">{pct(t.benchCost)}</td>
                  <td className="num muted">{pct(t.benchLabor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note" style={{ marginTop: 10 }}>※ 業態で適正水準が異なるため、到達目標は<b>同業態の上位25%</b>に置いています（放題型は原価高め・宴会型は客単価高め 等）。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 伸びしろ（営業利益率ギャップ順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} placeholder="店名・業態で絞り込み" />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別伸びしろ（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl up-rank">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="業態" k="type" sort={sort} toggle={toggle} />
                <ThSort label="売上" k="sales" sort={sort} toggle={toggle} />
                <ThSort label="営業利益率" k="opRate" sort={sort} toggle={toggle} />
                <ThSort label="業態上位25%" k="benchOp" sort={sort} toggle={toggle} />
                <ThSort label="ギャップ" k="opGapPt" sort={sort} toggle={toggle} />
                <ThSort label="営業利益 伸びしろ" k="upsideOp" sort={sort} toggle={toggle} />
                <ThSort label="うち原価率" k="costUpside" sort={sort} toggle={toggle} />
                <ThSort label="うち人件費率" k="laborUpside" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const dq = dqByCd[s.cd];
                const cc = ccByCd[s.cd];
                const topCats = cc
                  ? (Object.keys(cc.cells) as CmCat[])
                      .map((c) => ({ c, cell: cc.cells[c] }))
                      .filter((x) => x.cell.gain > 0 && x.cell.rate != null)
                      .sort((a, b) => b.cell.gain - a.cell.gain)
                      .slice(0, 3)
                  : [];
                const isOpen = open === s.cd;
                return (
                  <Fragment key={s.cd}>
                    <tr>
                      <td className="rowh" style={{ textAlign: "left" }}>
                        <button className="up-tgl" aria-expanded={isOpen} aria-label={`${s.name} の打ち手を${isOpen ? "閉じる" : "開く"}`} onClick={() => setOpen(isOpen ? null : s.cd)}>
                          <Icon name={isOpen ? "ChevronDown" : "ChevronRight"} size={13} />
                        </button>
                        <StoreName cd={s.cd} name={s.name} ini={s.ini} />
                      </td>
                      <td className="muted" style={{ fontSize: 12 }}>{s.type.replace("型", "")}</td>
                      <td className="num muted">{man(s.sales)}</td>
                      <td className="num">{pct(s.opRate)}</td>
                      <td className="num muted">{pct(s.benchOp)}</td>
                      <td className="num" style={{ color: s.opGapPt > 0 ? "var(--crit)" : "var(--ok)" }}>{gapPt(s.opGapPt)}</td>
                      <td className="num roi-final" style={{ color: s.upsideOp > 0 ? "var(--ok)" : "var(--muted)" }} title={s.upsideOp > 0 ? yenFull(s.upsideOp) : undefined}>{s.upsideOp > 0 ? man(s.upsideOp) : "—"}</td>
                      <td className="num muted" title={s.costUpside > 0 ? yenFull(s.costUpside) : undefined}>{s.costUpside > 0 ? man(s.costUpside) : "—"}</td>
                      <td className="num muted" title={s.laborUpside > 0 ? yenFull(s.laborUpside) : undefined}>{s.laborUpside > 0 ? man(s.laborUpside) : "—"}</td>
                    </tr>
                    {(
                      <tr className={`up-detail-row${isOpen ? " is-open" : ""}`}>
                        <td colSpan={9}>
                          <div className="up-detail">
                            <div className="up-lever">
                              <div className="up-lever-h"><span className="up-dot crit" />原価率の打ち手 <b>{s.costUpside > 0 ? man(s.costUpside) : "ベンチ到達済み"}</b></div>
                              <ul className="up-list">
                                {dq && dq.hiddenCost > 0 && <li>原価未登録の是正：<b>{man(dq.hiddenCost)}</b>（{dq.zeroCount.toLocaleString()}品目が原価0・売上あり）</li>}
                                {topCats.length > 0 && <li>高原価カテゴリの是正：</li>}
                                {topCats.map((x, i) => <li key={i} className="up-subli">{CM_CAT_JP[x.c]}（原価{x.cell.rate!.toFixed(0)}%・余地{man(x.cell.gain)}）</li>)}
                                {!dq?.hiddenCost && topCats.length === 0 && <li className="muted">原価未登録・高原価カテゴリの明確な是正余地は検出されていません（売価/原価設定の精査へ）。</li>}
                              </ul>
                            </div>
                            <div className="up-lever">
                              <div className="up-lever-h"><span className="up-dot warn" />人件費率の打ち手 <b>{s.laborUpside > 0 ? man(s.laborUpside) : "ベンチ到達済み"}</b></div>
                              <ul className="up-list">
                                <li>業態上位25%の人件費率（{pct(s.benchLabor)}）に対し自店 {pct(s.laborRate)}。{s.laborUpside > 0 ? "時間帯別人件費・人時配分の最適化で余地。" : "すでに良好水準。"}</li>
                              </ul>
                            </div>
                            <div className="up-acts">
                              <button className="s360-btn" onClick={() => openStore(s.cd)}><Icon name="Gem" size={12} />店舗360°</button>
                              <button className="exp-btn" onClick={() => go("catcostmatrix")}>原価率マトリクス ›</button>
                              <button className="exp-btn" onClick={() => go("dataquality")}>データ品質 ›</button>
                              <button className="exp-btn" onClick={() => go("labor")}>人件費・FL ›</button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ ギャップ＝業態上位25%の営業利益率 − 自店（pt）。伸びしろ＝ギャップ×売上。すでに上位25%以上の店は伸びしろ「—」。店名クリックで店舗360°（原因究明）へ。「うち原価率/人件費率」は打ち手の目安で、合算は不可。</div>
      </div>
    </div>
  );
}

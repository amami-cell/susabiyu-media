"use client";
import { useMemo, useState } from "react";
import { matrix, menuStores, menuPeriod, QUAD, QUAD_ORDER, type Quadrant, type MenuItem } from "@/lib/menuMatrix";
import { prevItem, hasPrevMenu, yoy, MENU_PREV_PERIOD } from "@/lib/menuPrev";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const QCOLOR: Record<Quadrant, string> = { star: "var(--ok)", cash: "var(--blue)", puzzle: "var(--warn)", dog: "var(--muted)" };
type SortKey = "q" | "gpRate" | "gp" | "net";

export default function MenuMatrix() {
  const STORES = useMemo(() => menuStores(), []);
  const [cd, setCd] = useState(STORES[0]?.cd ?? "");
  const [exOtoshi, setExOtoshi] = useState(true);
  const [sort, setSort] = useState<SortKey>("gp");
  const [quadFilter, setQuadFilter] = useState<Quadrant | "all">("all");

  const m = useMemo(() => matrix(cd, { excludeOtoshi: exOtoshi }), [cd, exOtoshi]);
  const storeName = STORES.find((s) => s.cd === cd)?.name ?? cd;
  const noData = !m.items.length;
  const hasPrev = hasPrevMenu(cd);
  const qYoY = (nm: string, q: number) => yoy(q, prevItem(cd, nm)?.q);

  // 散布図レイアウト
  const W = 720, H = 360, mL = 48, mR = 16, mT = 14, mB = 34;
  const plotW = W - mL - mR, plotH = H - mT - mB;
  const lx = (q: number) => Math.log10(Math.max(1, q));
  const lxMin = lx(m.minQ), lxMax = lx(m.maxQ), lxMed = lx(m.medQ);
  const xPos = (q: number) => mL + plotW * (lxMax > lxMin ? (lx(q) - lxMin) / (lxMax - lxMin) : 0.5);
  const yPos = (g: number) => mT + plotH * (1 - Math.max(0, Math.min(100, g)) / 100);
  const maxGp = Math.max(1, ...m.items.map((x) => x.gp));
  const rFor = (gp: number) => 3 + 7 * Math.sqrt(Math.max(0, gp) / maxGp);

  const shown = useMemo(() => {
    const list = quadFilter === "all" ? m.items : m.items.filter((x) => x.quad === quadFilter);
    return [...list].sort((a, b) => (b[sort] as number) - (a[sort] as number));
  }, [m.items, quadFilter, sort]);

  const exportCsv = () => {
    const head = ["メニュー", "区分", "出数", "売上(税抜)", "粗利", "粗利率%", "部門", `前年出数(${ABC_PREV_YEAR})`, "出数前年比%"];
    const body = [...m.items].sort((a, b) => b.gp - a.gp).map((x) => { const p = prevItem(cd, x.nm); const y = qYoY(x.nm, x.q); return [x.nm, QUAD[x.quad].label, x.q, Math.round(x.net), Math.round(x.gp), x.gpRate.toFixed(1), x.dept, p ? p.q : "", y != null ? y.toFixed(0) : ""]; });
    downloadCsv(`メニューマトリックス_${storeName}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>メニューマトリックス</h2>
        <span className="sp">FW実測（ABC明細）。出数×粗利率でメニューを4象限に分け、押す/値上げ/削除の判断に。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: noData ? 0 : 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {STORES.map((s) => <option key={s.cd} value={s.cd}>{s.name.replace(/[\s　]/g, " ")}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
          <label className="yb-toggle"><input type="checkbox" checked={exOtoshi} onChange={(e) => setExOtoshi(e.target.checked)} />お通し・席料を除外</label>
          {!noData && <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>}
        </div>

        {noData ? (
          <div className="placeholder">この店舗の実測メニューデータがまだありません（収集中の可能性があります）。</div>
        ) : (
          <>
            <div className="dt-head">{storeName.replace(/[\s　]/g, " ")}｜{menuPeriod(cd)}・{m.items.length}品（出数×粗利率）</div>
            {/* 4象限カウント */}
            <div className="mm-quads">
              {QUAD_ORDER.map((q) => (
                <button key={q} className={`mm-quad ${QUAD[q].cls}${quadFilter === q ? " on" : ""}`} onClick={() => setQuadFilter(quadFilter === q ? "all" : q)}>
                  <span className="mm-quad-dot" style={{ background: QCOLOR[q] }} />
                  <span className="mm-quad-lab">{QUAD[q].label}<em>{QUAD[q].short}</em></span>
                  <span className="mm-quad-n">{m.counts[q]}<small>品</small></span>
                </button>
              ))}
            </div>
            {/* 散布図 */}
            <div className="tbl-wrap" tabIndex={0} role="group" aria-label="メニュー散布図（横スクロール可）">
              <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="メニューの出数×粗利率 散布図" style={{ display: "block", minWidth: 560 }}>
                {/* 象限の境界線（中央値） */}
                <line x1={xPos(m.medQ)} y1={mT} x2={xPos(m.medQ)} y2={mT + plotH} style={{ stroke: "var(--card-bd)" }} strokeWidth={1} strokeDasharray="4 3" />
                <line x1={mL} y1={yPos(m.medGP)} x2={mL + plotW} y2={yPos(m.medGP)} style={{ stroke: "var(--card-bd)" }} strokeWidth={1} strokeDasharray="4 3" />
                {/* 軸ラベル */}
                <text x={mL + plotW} y={H - 6} textAnchor="end" fontSize={10.5} style={{ fill: "var(--muted)" }}>出数（対数）→</text>
                <text x={mL - 40} y={mT + 8} fontSize={10.5} style={{ fill: "var(--muted)" }}>粗利率↑</text>
                {/* 象限見出し */}
                <text x={mL + plotW - 4} y={mT + 12} textAnchor="end" fontSize={10} fontWeight={700} style={{ fill: "var(--ok)" }}>花形</text>
                <text x={mL + 4} y={mT + 12} fontSize={10} fontWeight={700} style={{ fill: "var(--warn)" }}>問題児</text>
                <text x={mL + plotW - 4} y={mT + plotH - 4} textAnchor="end" fontSize={10} fontWeight={700} style={{ fill: "var(--blue)" }}>定番</text>
                <text x={mL + 4} y={mT + plotH - 4} fontSize={10} fontWeight={700} style={{ fill: "var(--muted)" }}>負け犬</text>
                {/* 点 */}
                {m.items.map((x, i) => {
                  const dim = quadFilter !== "all" && x.quad !== quadFilter;
                  return <circle key={i} cx={xPos(x.q)} cy={yPos(x.gpRate)} r={rFor(x.gp)}
                    fill={QCOLOR[x.quad]} opacity={dim ? 0.12 : 0.62} stroke="var(--card)" strokeWidth={0.8}>
                    <title>{x.nm}｜出数{x.q.toLocaleString()}・粗利率{x.gpRate.toFixed(1)}%・粗利{yen(x.gp)}{(() => { const y = qYoY(x.nm, x.q); return y != null ? `・出数前年比${y.toFixed(0)}%` : ""; })()}</title>
                  </circle>;
                })}
              </svg>
            </div>
            <div className="abc-note">※ 縦＝粗利率、横＝出数（対数）、円の大きさ＝粗利貢献額。破線＝店内の中央値（象限の境界）。点にカーソルで品名。</div>
          </>
        )}
      </div>

      {!noData && (
        <div className="card abc-detail">
          <h3 style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span><span className="emoji">🍽️</span>メニュー一覧{quadFilter !== "all" ? `（${QUAD[quadFilter].label}）` : ""}</span>
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{quadFilter === "all" ? "象限カードで絞込" : <button className="exp-btn" onClick={() => setQuadFilter("all")}>絞込解除</button>}</span>
            <label className="abc-field" style={{ fontWeight: 400, marginLeft: "auto" }}><span>並び</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                <option value="gp">粗利貢献</option><option value="q">出数</option><option value="gpRate">粗利率</option><option value="net">売上</option>
              </select>
            </label>
          </h3>
          {quadFilter !== "all" && <div className="mm-action"><b>{QUAD[quadFilter].label}の打ち手：</b>{QUAD[quadFilter].action}</div>}
          <div className="tbl-wrap" tabIndex={0} role="group" aria-label="メニュー一覧表（横スクロール可）">
            <table className="abc-table cmp-table">
              <thead><tr><th className="rowh">メニュー</th><th>区分</th><th>出数</th>{hasPrev && <th>出数前年比</th>}<th>売上(税抜)</th><th>粗利</th><th>粗利率</th></tr></thead>
              <tbody>
                {shown.slice(0, 60).map((x, i) => {
                  const y = qYoY(x.nm, x.q);
                  return (
                  <tr key={i}>
                    <td className="rowh"><b>{x.nm}</b>{x.dept ? <span className="unit"> {x.dept}</span> : null}</td>
                    <td><span className="mm-badge" style={{ color: QCOLOR[x.quad] }}><i style={{ background: QCOLOR[x.quad] }} />{QUAD[x.quad].label}</span></td>
                    <td>{x.q.toLocaleString()}</td>
                    {hasPrev && <td className={y != null ? yoyCls(y) : "muted"} style={{ fontWeight: 700 }}>{y != null ? y.toFixed(0) + "%" : "新"}</td>}
                    <td>{yen(x.net)}</td>
                    <td style={{ fontWeight: 700 }}>{yen(x.gp)}</td>
                    <td style={{ fontWeight: 700, color: x.gpRate >= m.medGP ? "var(--ok)" : "var(--muted)" }}>{x.gpRate.toFixed(1)}%</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 区分は店内の中央値（出数 {Math.round(m.medQ).toLocaleString()}／粗利率 {m.medGP.toFixed(1)}%）で判定。<b style={{ color: "var(--warn)" }}>問題児</b>＝儲かるのに売れていない→販促で押す最有力。<b style={{ color: "var(--blue)" }}>定番</b>＝値上げ/セット化で粗利改善。{hasPrev ? <><b>出数前年比</b>＝前年同期（{MENU_PREV_PERIOD}）の同名品との出数比（「新」＝前年実績なし）。</> : null}最大60品表示。</div>
        </div>
      )}
    </div>
  );
}

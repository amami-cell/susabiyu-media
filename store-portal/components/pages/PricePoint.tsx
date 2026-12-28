"use client";
import { useMemo, useState } from "react";
import { PP_STORES, ppPeriod, hasPp, buildPricePoint, prevBands, hasPpPrev, PP_PREV_PERIOD } from "@/lib/pricePoint";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

export default function PricePoint() {
  const STORES = useMemo(() => PP_STORES(), []);
  const [cd, setCd] = useState(STORES[0]?.cd ?? "");
  const r = useMemo(() => buildPricePoint(cd), [cd]);
  const prev = useMemo(() => prevBands(cd), [cd]);
  const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
  const storeName = STORES.find((s) => s.cd === cd)?.name ?? cd;
  const noData = !hasPp(cd) || r.items.length === 0;
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));

  const exportCsv = () => {
    const head = ["価格帯(税抜円)", "品目数", "出数", "出数構成%", "売上(税抜)", "平均単価"];
    const body = r.bands.map((b) => [b.label, String(b.items), String(b.q), b.qShare.toFixed(1), String(Math.round(b.net)), String(Math.round(b.avgPrice))]);
    downloadCsv(`プライスポイント_${nm(storeName)}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>プライスポイント分析</h2>
        <span className="sp">FW実測ABC明細の<b>税抜単価（売上÷出数）</b>を価格帯に束ね、出数の集まる値ごろゾーン・品目の厚い帯・空白価格帯を可視化。お通し等は除外。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: noData ? 0 : 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <button className="exp-btn" onClick={() => open(cd)} style={{ alignSelf: "center" }}><Icon name="Store" size={12} />店舗360°</button>
          {!noData && <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>}
        </div>

        {noData ? (
          <div className="placeholder">この店舗のメニュー明細データがまだありません。</div>
        ) : (
          <>
            <div className="sh-summary">
              <div className="sh-sum-card">
                <span className="sh-sum-lab">平均単価</span>
                <span className="sh-sum-v">{yen(r.avgPrice)}</span>
                <span className="sh-sum-sub">出数{r.totalQ.toLocaleString()}点の加重平均</span>
              </div>
              <div className="sh-sum-card">
                <span className="sh-sum-lab">最多出数の価格帯</span>
                <span className="sh-sum-v" style={{ fontSize: 17 }}>{r.modeByQ ? r.modeByQ.label + "円" : "—"}</span>
                <span className="sh-sum-sub">{r.modeByQ ? `出数の${r.modeByQ.qShare.toFixed(0)}%` : ""}<em>値ごろゾーン</em></span>
              </div>
              <div className="sh-sum-card">
                <span className="sh-sum-lab">品目が最も多い帯</span>
                <span className="sh-sum-v" style={{ fontSize: 17 }}>{r.modeByItems ? r.modeByItems.label + "円" : "—"}</span>
                <span className="sh-sum-sub">{r.modeByItems ? `${r.modeByItems.items}品目` : ""}</span>
              </div>
            </div>

            <div className="pp-chart" role="group" aria-label="価格帯別の出数分布">
              {r.bands.map((b) => {
                const h = (b.q / r.maxQ) * 100;
                const gap = r.gaps.some((g) => g.idx === b.idx);
                const isMode = r.modeByQ?.idx === b.idx;
                return (
                  <div key={b.idx} className="pp-col" title={`${b.label}円 ／ 出数${b.q.toLocaleString()}点・${b.items}品目・${yen(b.net)}`}>
                    <span className="pp-bar-n">{b.q > 0 ? b.q.toLocaleString() : gap ? "空白" : ""}</span>
                    <span className="pp-bar-wrap">
                      {b.q > 0
                        ? <span className={`pp-bar${isMode ? " mode" : ""}`} style={{ height: `${Math.max(2, h)}%` }} />
                        : <span className={`pp-bar-empty${gap ? " gap" : ""}`} />}
                    </span>
                    <span className="pp-bar-lab">{b.label}</span>
                    <span className="pp-bar-items">{b.items}品</span>
                  </div>
                );
              })}
            </div>
            <div className="pp-legend">
              <span><i className="pp-lg mode" />最多出数（値ごろ）</span>
              <span><i className="pp-lg bar" />出数</span>
              <span><i className="pp-lg gap" />空白価格帯（品目なし）</span>
            </div>
          </>
        )}
      </div>

      {!noData && (
        <div className="card">
          <h3 style={{ marginTop: 0, fontSize: 14 }}>価格帯別 内訳</h3>
          <div className="tbl-wrap" tabIndex={0} role="group" aria-label="価格帯別内訳テーブル">
            <table className="pp-tbl">
              <thead><tr><th>価格帯(税抜)</th><th>品目数</th><th>出数</th><th>出数構成</th><th>売上(税抜)</th><th>平均単価</th></tr></thead>
              <tbody>
                {r.bands.map((b) => {
                  const gap = r.gaps.some((g) => g.idx === b.idx);
                  const isMode = r.modeByQ?.idx === b.idx;
                  return (
                    <tr key={b.idx} className={isMode ? "pp-row-mode" : gap ? "pp-row-gap" : ""}>
                      <td className="pp-band">{b.label}{isMode && <span className="pp-tag mode">値ごろ</span>}{gap && <span className="pp-tag gap">空白</span>}</td>
                      <td className="pp-num">{b.items}</td>
                      <td className="pp-num">{b.q.toLocaleString()}</td>
                      <td className="pp-num">
                        <span className="pp-share-wrap" aria-hidden="true"><span className="pp-share" style={{ width: `${b.qShare}%` }} /></span>
                        <b>{b.qShare.toFixed(1)}%</b>
                      </td>
                      <td className="pp-num">{yen(b.net)}</td>
                      <td className="pp-num">{b.q > 0 ? yen(b.avgPrice) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!noData && hasPpPrev(cd) && prev && (
        <div className="card">
          <h3 style={{ marginTop: 0, fontSize: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>前年比較（価格帯別 出数）<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>どの価格帯に需要が動いたか</span></h3>
          <div className="tbl-wrap" tabIndex={0} role="group" aria-label="価格帯別 前年比較テーブル">
            <table className="pp-tbl">
              <thead><tr><th>価格帯(税抜)</th><th>今年 出数</th><th>前年 出数</th><th>前年比</th><th>構成比シフト</th></tr></thead>
              <tbody>
                {r.bands.map((b) => {
                  const pv = prev.bands[b.idx];
                  const yoyP = pv && pv.q > 0 ? (b.q / pv.q) * 100 : null;
                  const shift = b.qShare - (pv?.qShare ?? 0);
                  if (b.q === 0 && (pv?.q ?? 0) === 0) return null;
                  return (
                    <tr key={b.idx}>
                      <td className="pp-band">{b.label}</td>
                      <td className="pp-num">{b.q.toLocaleString()}</td>
                      <td className="pp-num">{(pv?.q ?? 0).toLocaleString()}</td>
                      <td className={`pp-num ${yoyP != null ? yoyCls(yoyP) : ""}`} style={{ fontWeight: 700 }}>{yoyP != null ? yoyP.toFixed(0) + "%" : "—"}</td>
                      <td className={`pp-num ${shift >= 0.3 ? "fc-up" : shift <= -0.3 ? "fc-down" : ""}`}>{shift >= 0 ? "+" : "−"}{Math.abs(shift).toFixed(1)}pt</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="as-box-note" style={{ marginTop: 8 }}>※ 前年＝{PP_PREV_PERIOD}。前年比＝今年出数÷前年出数。構成比シフト＝今年の出数構成比−前年（＋＝その価格帯へ需要が移動）。値ごろ帯へのシフトは客単価低下、高価格帯へのシフトは客単価上昇のサイン。お通し等は除外。</div>
        </div>
      )}

      {!noData && (() => {
        const qBands = r.bands.filter((b) => b.q > 0);
        const tot50 = qBands.reduce((s, b) => s + b.q * 50, 0);
        const tot100 = qBands.reduce((s, b) => s + b.q * 100, 0);
        const mode = r.modeByQ;
        return (
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>値上げ余地シミュレーション<span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>需要一定の短期試算</span></h3>
            {mode && (
              <div className="pp-sim-head">
                値ごろ帯（<b>{mode.label}円</b>・出数{mode.q.toLocaleString()}点）を
                <span className="pp-sim-chip">+¥50 → 粗利 <b className="fc-up">+{yen(mode.q * 50)}</b></span>
                <span className="pp-sim-chip">+¥100 → 粗利 <b className="fc-up">+{yen(mode.q * 100)}</b></span>
              </div>
            )}
            <div className="tbl-wrap" tabIndex={0} role="group" aria-label="値上げ余地シミュレーション テーブル">
              <table className="pp-tbl">
                <thead><tr><th>価格帯(税抜)</th><th>出数</th><th>平均単価</th><th>+¥50 粗利増</th><th>+¥100 粗利増</th></tr></thead>
                <tbody>
                  {qBands.map((b) => {
                    const isMode = r.modeByQ?.idx === b.idx;
                    return (
                      <tr key={b.idx} className={isMode ? "pp-row-mode" : ""}>
                        <td className="pp-band">{b.label}{isMode && <span className="pp-tag mode">値ごろ</span>}</td>
                        <td className="pp-num">{b.q.toLocaleString()}</td>
                        <td className="pp-num">{yen(b.avgPrice)}</td>
                        <td className="pp-num fc-up">+{yen(b.q * 50)}</td>
                        <td className="pp-num fc-up">+{yen(b.q * 100)}</td>
                      </tr>
                    );
                  })}
                  <tr className="pp-sim-total">
                    <td className="pp-band">全帯 合計</td>
                    <td className="pp-num">{r.totalQ.toLocaleString()}</td>
                    <td className="pp-num">—</td>
                    <td className="pp-num fc-up">+{yen(tot50)}</td>
                    <td className="pp-num fc-up">+{yen(tot100)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="as-box-note" style={{ marginTop: 8 }}>※ 期間（{ppPeriod(cd)}）の出数ベース。粗利増＝値上げ幅×出数（原価は変わらないため値上げ分は全額が粗利に乗る短期試算）。<b>需要一定の仮定</b>で、実際は価格弾力性により出数が減る可能性があります。値ごろ帯は受容性が高く小幅値上げの影響が出にくい一方、出数が大きいため絶対インパクトが最大です。</div>
          </div>
        );
      })()}

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 単価＝各商品の売上(税抜)÷出数。期間：{ppPeriod(cd) || "—"}。<b>値ごろゾーン</b>＝出数が最も集まる価格帯で、客が受け入れやすい価格。<b>空白価格帯</b>＝出数レンジの内側で品目が無い帯＝客単価を押し上げる上位商品や、客が探している価格の商品を置く余地。品目の厚い帯は選択肢過多で共食いの可能性。</div>
      </div>
    </div>
  );
}

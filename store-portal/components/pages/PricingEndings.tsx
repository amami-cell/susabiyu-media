"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildPricingEndings, type PeBucket } from "@/lib/pricingEndings";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

const BUCKET_LABEL: Record<PeBucket, string> = { round: "¥X00（きり番）", justBelow: "¥X70〜X99（きり番の下）", mid: "¥X30〜X69", low: "¥X01〜X29" };
const BUCKET_CLS: Record<PeBucket, string> = { round: "var(--blue)", justBelow: "var(--warn)", mid: "var(--muted)", low: "var(--muted)" };
const ORDER: PeBucket[] = ["round", "justBelow", "mid", "low"];

export default function PricingEndings() {
  const r = useMemo(() => buildPricingEndings(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "pricepoint"; };

  const exportCsv = () => {
    const head = ["店舗", "品目", "実効単価", "下2桁", "出数", "切り上げ先", "切り上げ余地"];
    const body = r.roundUp.map((x) => [x.store, x.nm, x.price, x.mod, x.q, x.upTo, Math.round(x.uplift)]);
    downloadCsv(`端数プライシング_${todayTag()}`, [head, ...body]);
  };

  const distTotal = ORDER.reduce((a, b) => a + r.dist[b].count, 0) || 1;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>端数プライシング分析</h2>
        <span className="sp">品目の<b>実効単価（売上÷出数）</b>の下2桁分布を分析。<b>¥X70〜¥X99（きり番のすぐ下）</b>の高出数品目＝小幅な切り上げ（¥00化）の余地を金額化。実効単価は値引き等で表示価格と異なるため方向性の目安。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Coins" size={15} />端数分布と切り上げ余地</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.items)}</div><div className="roi-sum-k">対象品目（出数50+）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{num(r.totals.roundUpCount)}</div><div className="roi-sum-k">切り上げ候補 品目</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.roundUpUplift)}</div><div className="roi-sum-k">切り上げ余地（¥00化）</div></div>
        </div>
        <div style={{ marginTop: 6 }}>
          {ORDER.map((b) => {
            const pct = (r.dist[b].count / distTotal) * 100;
            return (
              <div key={b} style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0" }}>
                <span style={{ width: 170, fontSize: 12, color: "var(--fg)" }}>{BUCKET_LABEL[b]}</span>
                <span style={{ flex: 1, height: 14, background: "var(--surface2)", borderRadius: 4, overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: pct + "%", background: BUCKET_CLS[b] }} />
                </span>
                <span style={{ width: 120, textAlign: "right", fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>{num(r.dist[b].count)}品 ({pct.toFixed(0)}%)</span>
              </div>
            );
          })}
        </div>
        <div className="roi-note" style={{ marginTop: 8, borderTop: "none", paddingTop: 0 }}>
          ※ 下2桁＝実効単価の100円未満。切り上げ余地＝¥X70〜¥X99の品目を次の¥00に揃えた場合の増収（単価差×出数、原価不変なら全額粗利）。価格弾力性の実測で値ごろ帯の小幅値上げは出数影響が小さいことを確認済み。実効単価は値引き・セット按分で表示価格とズレるため、個別は表示価格を要確認。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🪙</span>切り上げ候補（余地 大きい順）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="切り上げ候補（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>品目</th>
                <th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>店舗</th>
                <th>実効単価</th>
                <th>切り上げ先</th>
                <th>出数</th>
                <th>切り上げ余地</th>
              </tr>
            </thead>
            <tbody>
              {r.roundUp.slice(0, 60).map((x, i) => (
                <tr key={x.cd + x.nm + i}>
                  <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                  <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}><button className="roi-store" onClick={() => goStore(x.store)}>{x.store}</button></td>
                  <td className="num">¥{num(x.price)}</td>
                  <td className="num muted">¥{num(x.upTo)}<span style={{ color: "var(--warn)", fontSize: 10 }}> +{x.upTo - x.price}</span></td>
                  <td className="num muted">{num(x.q)}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>+{man(x.uplift)}</td>
                </tr>
              ))}
              {r.roundUp.length === 0 && <tr><td colSpan={6} className="muted" style={{ padding: 14, textAlign: "center" }}>該当なし。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 上位60品目を表示（CSVは全件）。実際の値上げ判断は表示価格・競合・客層を確認のうえ、値ごろ帯の受容性が高い品目から。店名クリックでプライスポイント分析へ。</div>
      </div>
    </div>
  );
}

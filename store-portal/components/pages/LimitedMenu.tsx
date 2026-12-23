"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildLimitedMenu } from "@/lib/limitedMenu";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function LimitedMenu() {
  const r = useMemo(() => buildLimitedMenu(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "dossier"; };

  const exportCsv = () => {
    const head = ["順位", "メニュー", "出店数", "件数", "貢献額(税込)", "最大店", "横展開候補", "出ている店"];
    const body = r.rows.slice(0, 300).map((x, i) => [i + 1, x.nm, x.storeCount, x.q, Math.round(x.u), x.topStore, x.rollout ? "○" : "", x.stores.map((s) => `${s.name}(${man(s.u)})`).join("・")]);
    downloadCsv(`期間限定フェア全社効果_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>期間限定・フェアの全社効果</h2>
        <span className="sp">各店の<b>限定/フェア/季節メニュー</b>（通年で出ていない候補）を全イニシ店で横断集計・名寄せ。貢献額ランキングと、1店のみで強い<b>全店展開候補</b>を抽出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Sparkles" size={15} />限定・フェアの貢献サマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.items)}</div><div className="roi-sum-k">名寄せ後 候補数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.u)}</div><div className="roi-sum-k">貢献額 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.rollout.length}</div><div className="roi-sum-k">全店展開候補</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 限定/フェア候補＝稼働月数のうち出現が一部月に限られ、件数20以上の商品（お通し/席料/クーポン/ハッピーは除外）。貢献額は税込実売上。同名は空白・サイズ・金額表記を除いて名寄せ。
        </div>
      </div>

      {/* 横展開候補 */}
      {r.rollout.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🚀</span>全店展開候補（1店のみで貢献大）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>貢献額 上位25%</span></h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="全店展開候補（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>メニュー</th><th>件数</th><th>貢献額</th><th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>展開元の店</th></tr></thead>
              <tbody>
                {r.rollout.map((x) => (
                  <tr key={x.key}>
                    <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                    <td className="num">{num(x.q)}</td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>{man(x.u)}</td>
                    <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}><button className="roi-store" onClick={() => goStore(x.topStore)}>{x.topStore}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 1店のみで貢献額が大きい限定/フェア＝他店へ横展開する候補。季節・仕入れの制約を各店と確認のうえ展開を。店名クリックで店舗カルテへ。</div>
        </div>
      )}

      {/* 共通フェア（2店以上） */}
      {r.common.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🔁</span>複数店で展開中（2店以上）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="複数店フェア（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>メニュー</th><th>出店数</th><th>件数</th><th>貢献額</th><th className="rowh" style={{ textAlign: "left", left: "auto", position: "static" }}>最大店</th></tr></thead>
              <tbody>
                {r.common.map((x) => (
                  <tr key={x.key}>
                    <td className="rowh" style={{ textAlign: "left" }}>{x.nm}</td>
                    <td className="num">{x.storeCount}</td>
                    <td className="num">{num(x.q)}</td>
                    <td className="num roi-final">{man(x.u)}</td>
                    <td className="muted" style={{ textAlign: "left", fontSize: 11.5 }}>{x.topStore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ すでに複数店で展開されている限定/フェア。横展開済みの勝ちパターン＝定番化や同時フェアの検討材料に。</div>
        </div>
      )}
    </div>
  );
}

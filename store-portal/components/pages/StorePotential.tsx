"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildPotentialHub, type PotRow } from "@/lib/potentialHub";
import { useStore } from "@/lib/store";
import { printPage } from "@/lib/exportUtil";
import { Store360Button } from "../Store360";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const norm = (s: string) => s.replace(/[\s　]/g, "");

type Card = { label: string; amount: number; kind: "粗利" | "売上"; page: string; core: boolean; desc: string };

export default function StorePotential() {
  const r = useMemo(() => buildPotentialHub(), []);
  const [cd, setCd] = useState(() => {
    const f = useStore.getState().takeFocusStore();
    const hit = f ? r.rows.find((x) => norm(x.name) === norm(f)) : null;
    return hit?.cd ?? r.rows[0]?.cd ?? "";
  });
  const row = r.rows.find((x) => x.cd === cd) ?? r.rows[0];
  const go = (page: string) => { useStore.getState().setFocusStore(row.name); if (typeof location !== "undefined") location.hash = page; };

  const cards: Card[] = row ? [
    { label: "原価率改善", amount: row.cost, kind: "粗利", page: "bestpractice", core: true, desc: "ベスト25%の原価率に揃えた粗利増" },
    { label: "値引き率改善", amount: row.disc, kind: "粗利", page: "bestpractice", core: true, desc: "ベスト25%の値引き率に揃えた粗利増" },
    { label: "値ごろ帯 値上げ（+¥50）", amount: row.priceUp, kind: "粗利", page: "pricerollup", core: true, desc: "値ごろ帯を一律+¥50（需要一定の短期試算）" },
    { label: "弱い曜日の底上げ", amount: row.weekday, kind: "売上", page: "weekdayuplift", core: true, desc: "弱曜日を店平均まで回復した増収" },
    { label: "宴会 底上げ", amount: row.enkai, kind: "売上", page: "enkaipotential", core: true, desc: "宴会構成比を業態中央値まで引き上げた増収" },
    { label: "端数 切り上げ（参考）", amount: row.endings, kind: "粗利", page: "pricingendings", core: false, desc: "¥X70〜X99品目を¥00化（値上げと一部重複）" },
    { label: "カテゴリ原価 是正（参考）", amount: row.catCost, kind: "粗利", page: "catcostmatrix", core: false, desc: "カテゴリ別の高原価是正（原価と一部重複）" },
    { label: "客単価 取りこぼし（参考）", amount: row.spend, kind: "売上", page: "spendcomponents", core: false, desc: "業態平均までの単価差（上限・一部重複）" },
  ] : [];
  const coreCards = cards.filter((c) => c.core && c.amount > 0).sort((a, b) => b.amount - a.amount);
  const refCards = cards.filter((c) => !c.core && c.amount > 0).sort((a, b) => b.amount - a.amount);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗別 総合ポテンシャルカルテ</h2>
        <span className="sp">1店の全レバー（原価・値引き・値上げ・曜日・宴会ほか）の金額余地を一覧。店長面談・臨店指導で<b>「この店は何で伸びるか」</b>を具体金額で。</span>
      </div>

      <div className="card abc-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
        <label className="abc-field" style={{ flex: "1 1 260px" }}><span>店舗</span>
          <select value={cd} onChange={(e) => setCd(e.target.value)}>
            {r.rows.map((x) => <option key={x.cd} value={x.cd}>{x.name}（コア総余地 {man(x.total)}）</option>)}
          </select>
        </label>
        <Store360Button cd={cd} />
        <span className="exp-bar"><button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button></span>
      </div>

      {row && (
        <>
          <div className="card roi-card">
            <div style={{ textAlign: "center", padding: "4px 0 10px" }}>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{row.name}</div>
              <div style={{ fontSize: 36, fontWeight: 800, color: "var(--ok)", lineHeight: 1.1 }}>+{man(row.total)}</div>
              <div className="muted" style={{ fontSize: 12 }}>コア5レバーの総余地（理論上の上限）</div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>コア打ち手（金額 大きい順）</h3>
            <div className="sp-cards">
              {coreCards.length === 0 ? <div className="muted" style={{ fontSize: 12.5, padding: 8 }}>目立った余地はありません（各指標が良好域）。</div> :
                coreCards.map((c, i) => (
                  <button key={i} className="sp-card" onClick={() => go(c.page)}>
                    <div className="sp-card-top"><span className="sp-card-label">{c.label}</span><span className={"roi-pill " + (c.kind === "粗利" ? "roi-pill-good" : "roi-pill-warn")} style={{ fontSize: 9 }}>{c.kind}</span></div>
                    <div className="sp-card-amt" style={{ color: "var(--ok)" }}>+{man(c.amount)}</div>
                    <div className="sp-card-desc">{c.desc}</div>
                    <div className="sp-card-link">詳細を見る ›</div>
                  </button>
                ))}
            </div>
            {refCards.length > 0 && (
              <>
                <h4 className="fc-sub" style={{ marginTop: 14 }}><span className="emoji">🔎</span>参考（コアと一部重複）</h4>
                <div className="sp-cards">
                  {refCards.map((c, i) => (
                    <button key={i} className="sp-card ref" onClick={() => go(c.page)}>
                      <div className="sp-card-top"><span className="sp-card-label">{c.label}</span></div>
                      <div className="sp-card-amt" style={{ color: "var(--muted)" }}>+{man(c.amount)}</div>
                      <div className="sp-card-desc">{c.desc}</div>
                      <div className="sp-card-link">詳細を見る ›</div>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="roi-note">※ 各カードクリックで該当分析ページ（この店にフォーカス）へ。コア＝機構の異なる5レバーで合算可。参考はコアと重複するため総余地には含めていません。金額は理論上の上限です。</div>
          </div>
        </>
      )}
    </div>
  );
}

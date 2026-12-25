"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { storeCardList, buildStoreCard } from "@/lib/storeProfitCard";
import { printPage } from "@/lib/exportUtil";
import { Store360Button } from "../Store360";

const oku = (n: number) => (n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "億";
const man = (n: number) => (n < 0 ? "▲" : "") + Math.round(Math.abs(n) / 1e4).toLocaleString() + "万";
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

function Tiles({ items }: { items: { label: string; value: string; tone?: string; sub?: string }[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
      {items.map((it, i) => (
        <div key={i} style={{ border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "10px 12px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{it.label}</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: it.tone || "var(--fg)", lineHeight: 1.15, marginTop: 2 }}>{it.value}</div>
          {it.sub && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{it.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export default function StoreProfitCard() {
  const list = useMemo(() => storeCardList(), []);
  const [cd, setCd] = useState(list[0]?.cd || "");
  const c = useMemo(() => (cd ? buildStoreCard(cd) : null), [cd]);
  if (!c) return <div className="pg"><div className="card">データがありません</div></div>;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗カルテ（利益版）</h2>
        <span className="sp">1店の<b>利益・FL・人時・客単価・損益分岐・前年比・予実</b>を1枚に統合（{c.period}）。店長面談・臨店時の持ち出しに。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="abc-toolbar" style={{ marginBottom: 10 }}>
        <label className="abc-field">
          <span className="muted" style={{ fontSize: 12, marginRight: 6 }}>店舗</span>
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ background: "var(--surface2)", color: "var(--fg)", border: "1px solid var(--card-bd)", borderRadius: 6, padding: "4px 8px" }}>
            {list.map((s) => <option key={s.cd} value={s.cd}>{s.name}{s.ini ? "（ini）" : ""}</option>)}
          </select>
        </label>
        <Store360Button cd={cd} />
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>{c.name}・店舗利益（{c.period}）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: c.pl && c.pl.opProfit >= 0 ? "var(--ok)" : "var(--crit)", lineHeight: 1.1 }}>{c.pl ? man(c.pl.opProfit) : "–"}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{c.pl ? `利益率 ${c.pl.opRate}% ・ 売上 ${oku(c.pl.sales)}` : ""}</div>
        </div>
      </div>

      {c.pl && (
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">📊</span>損益（P&L）</h3>
          <Tiles items={[
            { label: "売上（税抜）", value: oku(c.pl.sales) },
            { label: "原価率", value: `${c.pl.costRate}%` },
            { label: "人件費率", value: `${c.pl.laborRate}%`, tone: "var(--blue)" },
            { label: "FL比率", value: `${c.pl.flRate}%`, tone: c.pl.flRate <= 60 ? "var(--ok)" : c.pl.flRate <= 65 ? "var(--warn)" : "var(--crit)" },
            { label: "販管費", value: man(c.pl.sgaTotal) },
            { label: "店舗利益", value: man(c.pl.opProfit), tone: c.pl.opProfit >= 0 ? "var(--ok)" : "var(--crit)", sub: `利益率${c.pl.opRate}%` },
          ]} />
        </div>
      )}

      <div className="grid2">
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">⏱️</span>生産性（人時）</h3>
          {c.labor ? <Tiles items={[
            { label: "人時売上高", value: yen(c.labor.jiUriage) },
            { label: "人時生産性", value: yen(c.labor.jiSeisan) },
            { label: "労働分配率", value: `${c.labor.roudouBunpai}%`, tone: c.labor.roudouBunpai <= 50 ? "var(--ok)" : "var(--warn)" },
            { label: "総労働時間", value: `${Math.round(c.labor.hours).toLocaleString()}h` },
          ]} /> : <div className="roi-note">人時データなし（イニシエート店のみ）</div>}
        </div>
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">💴</span>客単価</h3>
          {c.bill ? <Tiles items={[
            { label: "客単価（税込）", value: yen(c.bill.avgPerCover) },
            { label: "組単価", value: yen(c.bill.avgGroupSpend) },
            { label: "平均組人数", value: c.bill.avgParty.toFixed(1) },
            { label: "品数/客", value: c.bill.itemsPerCover.toFixed(1) },
          ]} /> : <div className="roi-note">客単価データなし（イニシエート店のみ）</div>}
        </div>
      </div>

      <div className="grid2">
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">⚖️</span>健全性</h3>
          {c.be ? <Tiles items={[
            { label: "損益分岐点売上", value: man(c.be.bep) },
            { label: "安全余裕率", value: c.be.safetyMargin <= -900 ? "赤字" : `${c.be.safetyMargin}%`, tone: c.be.status === "ok" ? "var(--ok)" : c.be.status === "warn" ? "var(--warn)" : "var(--crit)" },
            { label: "判定", value: c.be.status === "ok" ? "健全" : c.be.status === "warn" ? "要注意" : "赤字", tone: c.be.status === "ok" ? "var(--ok)" : c.be.status === "warn" ? "var(--warn)" : "var(--crit)" },
          ]} /> : <div className="roi-note">データなし</div>}
        </div>
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">📅</span>予実・日次</h3>
          <Tiles items={[
            { label: "売上予算達成率", value: c.bud ? `${c.bud.salesAchv}%` : "–", tone: c.bud && c.bud.salesAchv >= 100 ? "var(--ok)" : "var(--warn)" },
            { label: "最強/最弱曜日", value: c.daily ? `${c.daily.bestDow}/${c.daily.worstDow}` : "–" },
            { label: "急落日", value: c.daily ? `${c.daily.lowCount}日` : "–" },
            { label: "日次 前年比", value: c.daily && c.daily.yoy != null ? `${c.daily.yoy}%` : "–" },
          ]} />
        </div>
      </div>

      {c.yoy && (
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">📈</span>前年比</h3>
          <Tiles items={[
            { label: "売上前年比", value: c.yoy.salesYoy != null ? `${c.yoy.salesYoy}%` : "–", tone: c.yoy.salesYoy != null && c.yoy.salesYoy >= 100 ? "var(--ok)" : "var(--crit)" },
            { label: "店舗利益前年比", value: c.yoy.opYoy != null ? `${c.yoy.opYoy}%` : "–", tone: c.yoy.opYoy != null && c.yoy.opYoy >= 100 ? "var(--ok)" : "var(--crit)" },
            { label: "FL比率 前年差", value: `${c.yoy.flPt > 0 ? "+" : ""}${c.yoy.flPt}pt`, tone: c.yoy.flPt <= 0 ? "var(--ok)" : "var(--crit)" },
            { label: "利益率 前年差", value: `${c.yoy.opPt > 0 ? "+" : ""}${c.yoy.opPt}pt`, tone: c.yoy.opPt >= 0 ? "var(--ok)" : "var(--crit)" },
          ]} />
        </div>
      )}

      {c.driver && (
        <div className="card"><h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>最優先の打ち手</h3>
          <div className="op-rec" style={{ padding: "10px 12px", border: "1px solid var(--card-bd)", borderRadius: 8, background: "var(--surface2)" }}>
            <b style={{ color: "var(--ok)" }}>{c.driver.topLabel}</b>で改善ポテンシャル <b>{man(c.driver.topImpact)}</b>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{c.driver.topAction}</div>
          </div>
        </div>
      )}
    </div>
  );
}

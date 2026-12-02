"use client";
import { useMemo } from "react";
import { useStoreFilter } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { BM_ROWS, BM_PERIOD } from "@/lib/benchmark";
import { storeRanking } from "@/lib/budget";
import { DS_STORES } from "@/lib/deadstock";
import { CM_ROWS, CM_CATS, CM_LAB } from "@/lib/catmap";

const CAT_COLOR: Record<string, string> = {
  ala: "#257de0", drink: "#00b894", course: "#f2a600", lunch: "#8a5cf6", nomi: "#ee7fac", tabe: "#f47230", none: "#9aa4b2",
};
const jpyOku = (n: number) => "¥" + (n / 1e8).toFixed(2) + "億";
const jpy = (n: number) => "¥" + Math.round(n).toLocaleString();

function rankOf<T>(arr: T[], val: (x: T) => number, cd: string, cdOf: (x: T) => string, lowerBetter = false): number {
  const sorted = [...arr].sort((a, b) => (val(b) - val(a)) * (lowerBetter ? -1 : 1));
  return sorted.findIndex((x) => cdOf(x) === cd) + 1;
}

function KTile({ label, value, rank, total, tone, sub }: { label: string; value: string; rank?: number; total?: number; tone?: string; sub?: string }) {
  return (
    <div className="sc-tile" style={{ borderTop: `3px solid ${tone || "#257de0"}` }}>
      <div className="sc-label">{label}</div>
      <div className="sc-val">{value}</div>
      <div className="sc-foot">
        {rank != null && rank > 0 && (
          <span className="sc-rank" style={{ color: tone || "#257de0", background: (tone || "#257de0") + "1a" }}>
            全{total}店中 {rank}位
          </span>
        )}
        {sub && <span className="sc-sub">{sub}</span>}
      </div>
    </div>
  );
}

const DETAIL_LINKS: { k: string; t: string; icon: string }[] = [
  { k: "budget", t: "予算対比", icon: "Landmark" },
  { k: "dept", t: "部門別売上", icon: "PieChart" },
  { k: "unitprice", t: "客単価トレンド", icon: "Coins" },
  { k: "drinkattach", t: "ドリンク比率", icon: "Wine" },
  { k: "deadstock", t: "死に筋抽出", icon: "TriangleAlert" },
  { k: "abc", t: "ABC分析", icon: "BarChart3" },
];

export default function StoreCard() {
  const [cd, setCd] = useStoreFilter();

  const data = useMemo(() => {
    if (cd === "all") return null;
    const bm = BM_ROWS.find((r) => r.cd === cd);
    if (!bm) return null;
    const rk = storeRanking();
    const bud = rk.find((r) => r.cd === cd);
    const budRank = bud ? rk.findIndex((r) => r.cd === cd) + 1 : 0;
    const ds = DS_STORES.find((s) => s.cd === cd);
    const cm = CM_ROWS.find((r) => r.cd === cd);
    return {
      nm: bm.nm, bm, bud, budRank, budTotal: rk.length, ds, cm,
      salesRank: rankOf(BM_ROWS, (x) => x.getsusho, cd, (x) => x.cd),
      tankaRank: rankOf(BM_ROWS, (x) => x.ninTanka, cd, (x) => x.cd),
      drinkRank: rankOf(BM_ROWS, (x) => x.drinkRatio, cd, (x) => x.cd),
      costRank: rankOf(BM_ROWS, (x) => x.cost, cd, (x) => x.cd, true),
      total: BM_ROWS.length,
    };
  }, [cd]);

  const go = (h: string) => { try { location.hash = h; } catch { /* no-op */ } };

  // 店舗未選択：ピッカー
  if (!data) {
    const stores = [...BM_ROWS].sort((a, b) => b.getsusho - a.getsusho);
    return (
      <div className="pg">
        <div className="page-head">
          <h2>店舗カルテ</h2>
          <span className="sp">店舗を選ぶと、その店の全KPIを1枚で確認できます</span>
        </div>
        <div className="card" style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>店舗を選択
            <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 240 }}>
              <option value="all">— 選択してください —</option>
              {stores.map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
            </select>
          </label>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 10 }}>
          {stores.map((s, i) => (
            <button key={s.cd} className="card sc-pick" onClick={() => setCd(s.cd)}>
              <span className="sc-pick-rank">{i + 1}</span>
              <span className="sc-pick-nm">{s.nm}</span>
              <span className="sc-pick-sales">{jpyOku(s.getsusho)}</span>
              <Icon name="ChevronsRight" size={14} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const { nm, bm, bud, budRank, budTotal, ds, cm, salesRank, tankaRank, drinkRank, costRank, total } = data;
  const deadRatio = ds && ds.total ? Math.round((ds.cCount / ds.total) * 100) : null;
  const catShares = cm ? CM_CATS.map((c) => ({ c, v: cm.share[c] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v) : [];

  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗カルテ</h2>
        <span className="sp">{BM_PERIOD} · 全KPIを1枚に集約</span>
      </div>

      {/* 店舗ヘッダー */}
      <div className="card sc-head">
        <div className="sc-head-main">
          <div className="sc-head-ic"><Icon name="Store" size={22} /></div>
          <div>
            <div className="sc-head-nm">{nm}</div>
            <div className="sc-head-sub">店舗コード {bm.cd} · 月商 全{total}店中 {salesRank}位</div>
          </div>
        </div>
        <label style={{ fontSize: 12, color: "var(--muted,#8a93a0)", fontWeight: 600 }}>
          <select value={cd} onChange={(e) => setCd(e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line,#e3e7ee)", background: "var(--surface,#fff)", color: "var(--ink,#1a2230)", minWidth: 200 }}>
            {[...BM_ROWS].sort((a, b) => b.getsusho - a.getsusho).map((s) => <option key={s.cd} value={s.cd}>{s.nm}</option>)}
          </select>
        </label>
      </div>

      {/* KPIタイル */}
      <div className="sc-grid">
        <KTile label="月商（期間・税抜）" value={jpyOku(bm.getsusho)} rank={salesRank} total={total} tone="#257de0" />
        <KTile label="客単価（人単価）" value={jpy(bm.ninTanka)} rank={tankaRank} total={total} tone="#00b894" />
        {bud && <KTile label="予算達成率" value={`${bud.rate}%`} rank={budRank} total={budTotal} tone={bud.rate >= 100 ? "#00b894" : "#f2a600"} sub={bud.rate >= 100 ? "達成" : "未達"} />}
        <KTile label="ドリンク比率" value={`${bm.drinkRatio.toFixed(1)}%`} rank={drinkRank} total={total} tone="#8a5cf6" />
        <KTile label="原価率" value={`${bm.cost.toFixed(1)}%`} rank={costRank} total={total} tone="#f47230" sub="低いほど良" />
        {deadRatio != null && <KTile label="死に筋比率" value={`${deadRatio}%`} tone="#e5484d" sub={`${ds!.cCount}/${ds!.total}品`} />}
      </div>

      {/* 部門構成 */}
      {catShares.length > 0 && (
        <div className="card">
          <h3><Icon name="PieChart" size={15} />部門構成（売上シェア）</h3>
          <div className="sc-mix">
            {catShares.map((x) => (
              <div key={x.c} className="sc-mix-row">
                <span className="sc-mix-lab">{CM_LAB[x.c] || x.c}</span>
                <span className="sc-mix-track"><span className="sc-mix-fill" style={{ width: Math.min(100, x.v) + "%", background: CAT_COLOR[x.c] || "#257de0" }} /></span>
                <span className="sc-mix-val">{x.v.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 詳細ページへの導線（店舗連動） */}
      <div className="card">
        <h3><Icon name="ArrowUpRight" size={15} />この店舗を詳しく見る（選択が連動します）</h3>
        <div className="sc-links">
          {DETAIL_LINKS.map((l) => (
            <button key={l.k} className="sc-link" onClick={() => go(l.k)}>
              <Icon name={l.icon} size={16} /><span>{l.t}</span><Icon name="ChevronsRight" size={13} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

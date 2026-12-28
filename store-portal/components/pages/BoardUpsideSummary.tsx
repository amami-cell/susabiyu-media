"use client";
import { useMemo } from "react";
import { buildUpside } from "@/lib/upside";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : Math.round(n / 1e4).toLocaleString() + "万");
const pct = (n: number) => n.toFixed(1) + "%";

// 経営会議パック用：全社「利益伸びしろ」要点サマリー（印刷1枚・業態ベンチ到達 試算）
export default function BoardUpsideSummary() {
  const r = useMemo(() => buildUpside(), []);
  const top = r.stores.filter((s) => s.upsideOp > 0).slice(0, 10);

  const tile = (k: string, v: string, c?: string) => (
    <div className="sp-card" style={{ border: "1px solid var(--card-bd)", background: "var(--surface2)", borderRadius: 8, padding: "10px 12px" }}>
      <div style={{ fontSize: 11, color: "var(--muted)" }}>{k}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: c || "var(--fg)", lineHeight: 1.15, marginTop: 2 }}>{v}</div>
    </div>
  );

  return (
    <div className="pg" style={{ gap: 10 }}>
      <div className="card roi-card">
        <h3 style={{ marginTop: 2 }}>全社 利益伸びしろ（各店が自業態の上位25%水準の営業利益率に到達した場合・{r.period}）</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
          {tile("営業利益 伸びしろ（年換算 試算）", `＋${man(r.totals.upsideOp)}`, "var(--ok)")}
          {tile("伸びしろのある店", `${r.totals.targetStores}店 / ${r.totals.totalStores}店`)}
          {tile("うち 原価率の打ち手（目安）", man(r.totals.costUpside), "var(--crit)")}
          {tile("うち 人件費率の打ち手（目安）", man(r.totals.laborUpside), "var(--warn)")}
        </div>

        <div className="roi-tblwrap" style={{ marginTop: 10, overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>伸びしろ上位店</th>
                <th>業態</th><th>営業利益率</th><th>業態上位25%</th><th>ギャップ</th><th>営業利益 伸びしろ</th>
              </tr>
            </thead>
            <tbody>
              {top.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}>{s.name}{s.ini ? "（ｲﾆ）" : ""}</td>
                  <td className="muted" style={{ fontSize: 12 }}>{s.type.replace("型", "")}</td>
                  <td className="num">{pct(s.opRate)}</td>
                  <td className="num muted">{pct(s.benchOp)}</td>
                  <td className="num" style={{ color: "var(--crit)" }}>−{s.opGapPt.toFixed(1)}pt</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>＋{man(s.upsideOp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>
          ※ 到達前提の<b>試算（上限の目安）</b>。全社合計は営業利益率ギャップでネット計算（原価・人件費・その他を内包）。原価率/人件費率は打ち手の目安（構成要素）で合算不可。店舗別の打ち手内訳は「全社 利益伸びしろ」ページで各店を展開して確認できます。
        </div>
      </div>
    </div>
  );
}

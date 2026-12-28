"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "../Icon";
import FilterChips from "../FilterChips";
import { zeroCostAlerts } from "@/lib/hodaiCalc";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Store360Button } from "../Store360";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

export default function Alerts() {
  const alerts = useStore((s) => s.collections.alerts) ?? [];
  const [f, setF] = useState("all");
  const crit = alerts.filter((a) => a.level === "critical").length;
  const warn = alerts.filter((a) => a.level === "warn").length;

  const rows = f === "all" ? alerts : alerts.filter((a) => a.level === f);
  const opts = [
    { v: "all", label: "すべて", n: alerts.length },
    { v: "critical", label: "要対応", n: crit, cls: "c-red" },
    { v: "warn", label: "警告", n: warn, cls: "c-amber" },
  ];

  // 0円原価（原価未設定の疑い）＝イニシエート店
  const zero = useMemo(() => zeroCostAlerts(), []);
  const zTotalItems = zero.reduce((a, z) => a + z.count, 0);
  const zTotalSum = zero.reduce((a, z) => a + z.sum, 0);
  const [open, setOpen] = useState<string | null>(null);

  // 店舗サマリCSV
  const exportZero = () => {
    const head = ["店舗CD", "店舗", "0円原価件数", "対象売上合計(税抜)"];
    const body = zero.map((z) => [z.cd, z.name, z.count, z.sum]);
    downloadCsv(`0円原価アラート_店舗別_${todayTag()}`, [head, ...body]);
  };
  // 商品明細CSV（店舗別に全件）
  const exportZeroDetail = () => {
    const head = ["店舗CD", "店舗", "商品名", "部門", "点数", "売上(税抜)"];
    const body: (string | number)[][] = [];
    zero.forEach((z) => z.items.forEach((it) => body.push([z.cd, z.name, it.nm, it.dept, it.q, it.u])));
    downloadCsv(`0円原価アラート_商品明細_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>許可・アラート</h2>
        <span className="sp r">要対応 {crit}</span>
      </div>
      <FilterChips options={opts} value={f} onChange={setF} />
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.length === 0 ? (
          <div className="dt-empty">該当するアラートがありません</div>
        ) : (
          rows.map((a) => (
            <div className={`alert-row${a.level === "critical" ? " crit" : ""}`} key={a.id}>
              <span className="ab">
                <Icon name="TriangleAlert" size={18} style={{ color: a.level === "critical" ? "var(--crit)" : "var(--warn)" }} />
              </span>
              <span><span className="ak">{a.kind}</span><br /><span className="as">{a.store}</span></span>
              <span className="ad">{a.due}</span>
            </div>
          ))
        )}
      </div>

      {/* 0円原価（原価未設定の疑い）全店 */}
      <div className="page-head" style={{ marginTop: 22 }}>
        <h2 style={{ fontSize: 18 }}>⚠ 0円原価の商品（原価未設定の疑い）</h2>
        <span className="sp">イニシエート{zero.length}店・計{zTotalItems.toLocaleString()}件／対象売上 {yen(zTotalSum)}</span>
      </div>
      <div className="zc-bar">
        <span className="muted" style={{ fontSize: 12 }}>原価未設定の多い順・店舗名クリックで商品明細</span>
        <span style={{ display: "inline-flex", gap: 8 }}>
          <button className="exp-btn" onClick={exportZero}><Icon name="Download" size={12} />店舗別CSV</button>
          <button className="exp-btn" onClick={exportZeroDetail}><Icon name="Download" size={12} />商品明細CSV</button>
        </span>
      </div>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {zero.length === 0 ? (
          <div className="dt-empty">該当なし</div>
        ) : (
          zero.map((z) => (
            <div key={z.cd} className="zc-store">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button className="zc-head" style={{ flex: 1 }} onClick={() => setOpen(open === z.cd ? null : z.cd)} aria-expanded={open === z.cd}>
                  <span className="zc-name">{z.name}</span>
                  <span className="zc-cnt"><b>{z.count.toLocaleString()}</b>件</span>
                  <span className="zc-sum muted">{yen(z.sum)}</span>
                  <Icon name={open === z.cd ? "ChevronDown" : "ChevronRight"} size={14} />
                </button>
                <Store360Button cd={z.cd} label="360°" />
              </div>
              {(
                <div className={`zc-items${open === z.cd ? " is-open" : ""}`}>
                  {z.items.map((it, i) => (
                    <div key={i} className="zc-item"><span className="nm">{it.nm}</span><span className="muted">{it.q.toLocaleString()}点{it.dept ? "・" + it.dept : ""}</span><b>{yen(it.u)}</b></div>
                  ))}
                  {z.count > z.items.length && <div className="muted" style={{ fontSize: 11 }}>上位{z.items.length}件を表示（全{z.count}件）</div>}
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="muted" style={{ fontSize: 11.5, marginTop: 8, lineHeight: 1.6 }}>
        ※ FWのABCメニュー明細で<b>原価が¥0なのに売上がある商品</b>＝原価未登録の疑い。席料/チャージ/サービス料/消費税/値引/クーポン/ポイント等の料金行は除外。
        <b>原価0・売価0（放題パックの枠など）は集計対象外</b>。原価率・利益分析の精度に直結するため、FWで原価（または分析用コード）の登録を推奨。
      </div>
    </div>
  );
}

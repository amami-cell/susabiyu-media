"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildGenderHub } from "@/lib/genderHub";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const num = (n: number) => Math.round(n).toLocaleString();

export default function GenderHub() {
  const r = useMemo(() => buildGenderHub(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "gender"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, womanPct: (x) => x.womanPct,
    diff: (x) => x.womanPct - r.totals.womanPct, total: (x) => x.total,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "男客数", "女客数", "女性比率%", "客層入力数"];
    const body = r.rows.map((x) => [x.name, x.man, x.woman, x.womanPct.toFixed(1), x.total]);
    downloadCsv(`全社男女客層マップ_${todayTag()}`, [head, ...body]);
  };

  const GBar = ({ m, w }: { m: number; w: number }) => {
    const t = m + w || 1;
    return (
      <span style={{ display: "flex", height: 16, borderRadius: 3, overflow: "hidden", minWidth: 120 }} title={`男${((m / t) * 100).toFixed(0)}% / 女${((w / t) * 100).toFixed(0)}%`}>
        <span style={{ width: `${(m / t) * 100}%`, background: "var(--blue)" }} />
        <span style={{ width: `${(w / t) * 100}%`, background: "var(--accent)" }} />
      </span>
    );
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社 男女客層マップ</h2>
        <span className="sp">FW実測の男女客数を全社集計。<b>女性比率ランキング</b>と時間帯別の男女構成を可視化。女性比率が低い店＝女性集客の余地（客層入力のある{r.totals.stores}店が対象）。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--accent)" }}>{r.totals.womanPct.toFixed(1)}%</div><div className="roi-sum-k">全社 女性比率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.man)}</div><div className="roi-sum-k">男 客数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.woman)}</div><div className="roi-sum-k">女 客数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（客層入力）</div></div>
        </div>
        <div style={{ marginTop: 10 }}>
          <div className="dsr-sub" style={{ marginBottom: 6 }}>時間帯別 男女構成（全社）<span className="muted" style={{ fontWeight: 400 }}> ／ <span style={{ color: "var(--blue)" }}>■</span>男 <span style={{ color: "var(--accent)" }}>■</span>女</span></div>
          {r.bands.map((b) => (
            <div key={b.key} style={{ display: "flex", alignItems: "center", gap: 10, margin: "5px 0" }}>
              <span style={{ width: 160, fontSize: 12, color: "var(--fg)" }}>{b.lab}</span>
              <span style={{ flex: 1 }}><GBar m={b.man} w={b.woman} /></span>
              <span style={{ width: 110, textAlign: "right", fontSize: 12, color: "var(--muted)" }}>女性 <b style={{ color: "var(--accent)" }}>{b.womanPct.toFixed(1)}%</b></span>
            </div>
          ))}
        </div>
        <div className="roi-note">※ 男女比はPOSで客層入力した店舗のみ（カバー率70%以上）。女性比率＝女客数÷(男+女)。深夜帯で女性比率が下がる店は、女性向けの夜施策・内装・メニューの余地。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">👥</span>女性比率ランキング（全{r.rows.length}店）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="女性比率ランキング（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th>#</th><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><th style={{ minWidth: 150 }}>男女構成</th><ThSort label="女性比率" k="womanPct" sort={sort} toggle={toggle} /><ThSort label="対 全社" k="diff" sort={sort} toggle={toggle} /><ThSort label="客層入力数" k="total" sort={sort} toggle={toggle} /></tr></thead>
            <tbody>
              {view.map((x, i) => {
                const d = x.womanPct - r.totals.womanPct;
                return (
                  <tr key={x.cd}>
                    <td className="num muted">{i + 1}</td>
                    <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button>{!x.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}</td>
                    <td><GBar m={x.man} w={x.woman} /></td>
                    <td className="num roi-final" style={{ color: "var(--accent)" }}>{x.womanPct.toFixed(1)}%</td>
                    <td className="num" style={{ color: d >= 0 ? "var(--ok)" : "var(--crit)" }}>{d >= 0 ? "+" : ""}{d.toFixed(1)}pt</td>
                    <td className="num muted">{num(x.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 下位（女性比率が全社平均を大きく下回る店）＝女性集客の伸びしろ。店名クリックで客層分析（男女×時間帯）へ。</div>
      </div>
    </div>
  );
}

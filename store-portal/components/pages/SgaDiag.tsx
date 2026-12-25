"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { buildSgaDiag } from "@/lib/sgaDiag";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const man = (n: number) => (n < 0 ? "▲" : "") + Math.abs(Math.round(n / 1e4)).toLocaleString() + "万";

export default function SgaDiag() {
  const r = useMemo(() => buildSgaDiag(), []);
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (s) => s.name, rate25: (s) => s.rate25, rate26: (s) => s.rate26, rateGap: (s) => s.rateGap, deltaYen: (s) => s.deltaYen,
  }, { text: (s) => s.name, initialKey: "deltaYen", initialDir: -1 });

  const exportCsv = () => {
    const head = ["店舗", "イニ", "前年売上", "今年売上", "前年SGA", "今年SGA", "前年SGA率%", "今年SGA率%", "差pt", "SGA増減額"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.sales25, s.sales26, s.sga25, s.sga26, s.rate25, s.rate26, s.rateGap, s.deltaYen]);
    downloadCsv(`販管費SGA診断_${todayTag()}`, [head, ...body]);
  };

  const maxAbs = Math.max(1, ...r.rows.map((s) => Math.abs(s.deltaYen)));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>販管費(SGA) 診断</h2>
        <span className="sp">
          利益ブリッジで<b style={{ color: "var(--crit)" }}>最大の利益押し下げ要因</b>だった販管費を深掘り。
          店別のSGA率・前年比・<b>増加額（＝利益への寄与）</b>をランキング。前年と共通の月で比較（{r.storeCount}店）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totRate25}%</div><div className="roi-sum-k">前年 SGA率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: r.totRate26 > r.totRate25 ? "var(--crit)" : "var(--ok)" }}>{r.totRate26}%</div><div className="roi-sum-k">今年 SGA率</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{(r.totRate26 - r.totRate25 >= 0 ? "+" : "") + (r.totRate26 - r.totRate25).toFixed(1)}pt</div><div className="roi-sum-k">SGA率 前年差</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--crit)" }}>{man(r.totSga26 - r.totSga25)}</div><div className="roi-sum-k">SGA増減 合計</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>※ SGA＝販管費（家賃・水道光熱・販促・本部費等の合計値）。増加店の増加額だけの合計は{man(r.totIncrease)}。SGA率上昇は売上減でも起きるため、率と額の両面で点検。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 SGA増減（利益押し下げ順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="SGA増減ランキング（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="前年SGA率" k="rate25" sort={sort} toggle={toggle} />
                <ThSort label="今年SGA率" k="rate26" sort={sort} toggle={toggle} />
                <ThSort label="差pt" k="rateGap" sort={sort} toggle={toggle} />
                <th style={{ minWidth: 150 }}>SGA増減額</th>
                <ThSort label="金額" k="deltaYen" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const up = s.deltaYen >= 0;
                return (
                  <tr key={s.cd}>
                    <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></td>
                    <td className="num muted">{s.rate25}%</td>
                    <td className="num" style={{ color: s.rateGap > 0 ? "var(--crit)" : "var(--ok)" }}>{s.rate26}%</td>
                    <td className="num" style={{ color: s.rateGap > 2 ? "var(--crit)" : s.rateGap > 0 ? "var(--warn)" : "var(--ok)" }}>{(s.rateGap >= 0 ? "+" : "") + s.rateGap}</td>
                    <td>
                      <span style={{ position: "relative", display: "block", height: 14, background: "var(--surface2)", borderRadius: 3 }}>
                        <span style={{ position: "absolute", left: "50%", top: -1, bottom: -1, width: 1, background: "var(--muted)", opacity: 0.4 }} />
                        <span style={{ position: "absolute", top: 2, bottom: 2, borderRadius: 2, background: up ? "var(--crit)" : "var(--ok)", width: `${(Math.abs(s.deltaYen) / maxAbs) * 50}%`, left: up ? "50%" : undefined, right: up ? undefined : "50%" }} />
                      </span>
                    </td>
                    <td className="num roi-final" style={{ color: up ? "var(--crit)" : "var(--ok)" }}>{man(s.deltaYen)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note"><span style={{ color: "var(--crit)" }}>赤（右）＝SGA増＝利益押し下げ</span>／<span style={{ color: "var(--ok)" }}>緑（左）＝SGA減</span>。SGA率が大きく上がった店は、固定費（家賃・本部費）が売上減で重くなったか、販促・人件費外コストの増加が疑われます。</div>
      </div>
    </div>
  );
}

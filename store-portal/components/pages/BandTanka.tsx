"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBandTanka } from "@/lib/bandTanka";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const num = (n: number) => Math.round(n).toLocaleString();
const hourLabel = (h: number) => `${h}時`;

export default function BandTanka() {
  const r = useMemo(() => buildBandTanka(), []);

  const exportCsv = () => {
    const head = ["時刻", "売上(税抜)", "客数", "客単価"];
    const body = r.hours.map((h) => [hourLabel(h.hour), Math.round(h.net), h.kyaku, Math.round(h.tanka)]);
    downloadCsv(`時間帯別客単価マップ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>時間帯別 客単価マップ（全社）</h2>
        <span className="sp">FW時刻別の売上÷客数で<b>時間帯ごとの客単価</b>を全社集計（{r.year}年）。高単価帯/低単価帯を可視化し、どの時間帯に単価施策（セット・コース・プレミアム）を打つべきかを示す。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 平均客単価（税抜）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>{yen(r.overallTanka)}</div>
        </div>
        <div className="roi-sum">
          {r.bands.map((b) => (
            <div key={b.key} className="roi-sum-c">
              <div className="roi-sum-v" style={{ color: b.tanka >= r.overallTanka ? "var(--ok)" : "var(--blue)" }}>{yen(b.tanka)}</div>
              <div className="roi-sum-k">{b.lab}<br /><span className="muted">客数構成 {b.share.toFixed(0)}%</span></div>
            </div>
          ))}
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 客単価＝売上(税抜)÷客数。全社平均より高い帯は緑。高単価帯（深夜・ディナー後半）は客数は少ないが単価が高い＝プレミアム・ボトル・〆の訴求、低単価帯（ランチ・アイドル）は客数多く単価安い＝セット・デザート・＋1品で底上げの打ち所。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🕒</span>時刻別 客単価・客数</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="時刻別客単価（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th className="rowh" style={{ textAlign: "left" }}>時刻</th><th style={{ minWidth: 160 }}>客単価</th><th>客単価</th><th>客数</th><th>売上</th></tr></thead>
            <tbody>
              {r.hours.map((h) => (
                <tr key={h.hour}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{hourLabel(h.hour)}</td>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ flex: 1, height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                        <span style={{ display: "block", height: "100%", width: `${(h.tanka / r.maxTanka) * 100}%`, background: h.tanka >= r.overallTanka ? "var(--ok)" : "var(--blue)" }} />
                      </span>
                    </span>
                  </td>
                  <td className="num roi-final" style={{ color: h.tanka >= r.overallTanka ? "var(--ok)" : "var(--fg)" }}>{yen(h.tanka)}</td>
                  <td className="num muted">{num(h.kyaku)}</td>
                  <td className="num muted">{(h.net / 1e4).toLocaleString(undefined, { maximumFractionDigits: 0 })}万</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ バー＝客単価の相対（全社平均以上は緑）。深夜ほど客単価は高いが客数は細る。客数の多い低単価帯（昼・夕方）で＋1品・セット化すると、客数が多いぶん全社インパクトが大きくなります。</div>
      </div>
    </div>
  );
}

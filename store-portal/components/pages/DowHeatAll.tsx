"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildDowHeatAll } from "@/lib/dowHeatAll";
import { WEEKS } from "@/lib/dowtime";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";

const num = (n: number) => Math.round(n).toLocaleString();
const hourLabel = (h: number) => `${h}時`;

export default function DowHeatAll() {
  const r = useMemo(() => buildDowHeatAll(), []);

  const exportCsv = () => {
    const head = ["時刻", ...WEEKS.map((w) => w.label)];
    const body = r.hours.map((h) => [hourLabel(h), ...WEEKS.map((w) => Math.round(r.grid[w.cd][h]?.kyaku ?? 0))]);
    body.push(["曜日計", ...WEEKS.map((w) => Math.round(r.colTotals[w.cd] ?? 0))]);
    downloadCsv(`曜日時間帯_全社ヒートマップ_${todayTag()}`, [head, ...body]);
  };

  const cellBg = (kyaku: number) => {
    if (kyaku <= 0) return { background: "var(--surface2)", color: "var(--faint)" };
    const t = Math.min(1, kyaku / r.maxKyaku);
    // 低=暗い青、高=緑 に近づける簡易グラデ（不透明度で強度）
    const op = 0.12 + t * 0.78;
    const color = t >= 0.55 ? "#07243a" : t >= 0.25 ? "var(--fg)" : "var(--muted)";
    return { background: `rgba(60,160,120,${op})`, color, fontWeight: t >= 0.5 ? 700 : 400 } as React.CSSProperties;
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>曜日×時間帯 全社ヒートマップ</h2>
        <span className="sp">全イニシ店（{r.year}年）の曜日×時刻の客数を集約。全社でどの枠が厚い/薄いかを一望し、<b>営業しているが客数の薄い全社共通の弱い枠</b>を販促の打ち所として抽出。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🗓️</span>全社 客数ヒートマップ（{num(r.totalKyaku)}人）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="曜日×時間帯 全社ヒートマップ（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>時刻＼曜日</th>
                {WEEKS.map((w) => <th key={w.cd} style={{ minWidth: 56, color: w.label === "土" || w.label === "日" ? "var(--crit)" : undefined }}>{w.label}</th>)}
                <th>時刻計</th>
              </tr>
            </thead>
            <tbody>
              {r.hours.map((h) => (
                <tr key={h}>
                  <td className="rowh num" style={{ textAlign: "left" }}>{hourLabel(h)}</td>
                  {WEEKS.map((w) => {
                    const c = r.grid[w.cd][h];
                    return <td key={w.cd} className="num" style={{ ...cellBg(c?.kyaku ?? 0), fontSize: 11, padding: "6px 4px" }} title={`${w.label}曜 ${hourLabel(h)}：${num(c?.kyaku ?? 0)}人`}>{c && c.kyaku > 0 ? num(c.kyaku) : "·"}</td>;
                  })}
                  <td className="num muted">{num(r.rowTotals[h] ?? 0)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid var(--card-bd)", fontWeight: 700 }}>
                <td className="rowh" style={{ textAlign: "left" }}>曜日計</td>
                {WEEKS.map((w) => <td key={w.cd} className="num">{num(r.colTotals[w.cd] ?? 0)}</td>)}
                <td className="num">{num(r.totalKyaku)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 数値＝その曜日×時刻の全イニシ店合計客数。濃い緑＝客数が多い枠／薄い＝少ない枠（「·」＝ほぼ非営業）。全社の集客は土日・ディナー帯に集中。薄い営業枠は下の「打ち所」で。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>全社共通の弱い枠（営業しているが薄い・打ち所）</h3>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="弱い枠（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead><tr><th className="rowh">#</th><th>曜日</th><th>時刻</th><th>全社客数</th><th>ピーク比</th></tr></thead>
            <tbody>
              {r.weak.slice(0, 20).map((x, i) => (
                <tr key={x.week + x.hour}>
                  <td className="num muted">{i + 1}</td>
                  <td className="num" style={{ color: x.weekLabel === "土" || x.weekLabel === "日" ? "var(--crit)" : undefined }}>{x.weekLabel}曜</td>
                  <td className="num">{hourLabel(x.hour)}</td>
                  <td className="num roi-final">{num(x.kyaku)}人</td>
                  <td className="num muted">{(x.ratio * 100).toFixed(0)}%</td>
                </tr>
              ))}
              {r.weak.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 14, textAlign: "center" }}>該当なし。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 弱い枠＝全社客数がピーク枠の3〜25%（営業しているが薄い枠）。平日アイドル帯・深夜などが候補。ハッピーアワー・タイムサービス・平日限定クーポンの全社一斉投入の打ち所です。</div>
      </div>
    </div>
  );
}

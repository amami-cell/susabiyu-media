"use client";
import { useMemo, useState } from "react";
import { SH_STORES, buildShift, type ShSlot } from "@/lib/shiftHint";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");

export default function ShiftHint() {
  const [cd, setCd] = useState(SH_STORES[0]?.cd ?? "");
  const r = useMemo(() => buildShift(cd), [cd]);
  const storeName = SH_STORES.find((s) => s.cd === cd)?.name ?? "";
  const noData = r.slots.length === 0;
  const topBand = [...r.bands].sort((a, b) => b.share - a.share)[0];
  const openBands = r.bands.filter((b) => b.kyaku > 0);
  const quietBand = openBands.length ? [...openBands].sort((a, b) => a.share - b.share)[0] : null;
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));

  const exportCsv = () => {
    const head = ["区分", "曜日", "時間帯", "客数", "ピーク比%"];
    const body = [
      ...r.focus.map((s) => ["繁忙(厚く)", s.weekLabel, s.hourLabel, String(Math.round(s.kyaku)), s.index.toFixed(0)]),
      ...r.slack.map((s) => ["閑散(絞れる)", s.weekLabel, s.hourLabel, String(Math.round(s.kyaku)), s.index.toFixed(0)]),
    ];
    downloadCsv(`シフト示唆_${nm(storeName)}_${todayTag()}`, [head, ...body]);
  };

  const Row = ({ s, kind }: { s: ShSlot; kind: "focus" | "slack" }) => (
    <tr>
      <td className="sh-day">{s.weekLabel}</td>
      <td className="sh-hr">{s.hourLabel}</td>
      <td className="sh-k">{Math.round(s.kyaku).toLocaleString()}<em>人/日</em></td>
      <td className="sh-idxc">
        <span className="sh-bar-wrap" aria-hidden="true"><span className={`sh-bar ${kind}`} style={{ width: `${Math.max(3, s.index)}%` }} /></span>
        <b>{s.index.toFixed(0)}%</b>
      </td>
    </tr>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>シフト最適化の示唆</h2>
        <span className="sp">FW実測の<b>曜日×時間帯 客数</b>（2026年・1日平均）から、人員を厚くすべき繁忙枠と絞れる閑散枠を提示。ピーク枠を100%とした指数で表示。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: noData ? 0 : 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {SH_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <button className="exp-btn" onClick={() => open(cd)} style={{ alignSelf: "center" }}><Icon name="Store" size={12} />店舗360°</button>
          {!noData && <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>}
        </div>

        {noData ? (
          <div className="placeholder">この店舗の曜日×時間帯データがまだありません。</div>
        ) : (
          <>
            <div className="sh-summary">
              <div className="sh-sum-card">
                <span className="sh-sum-lab">最繁忙バンド</span>
                <span className="sh-sum-v">{topBand?.label.split(" ")[0]}</span>
                <span className="sh-sum-sub">全客数の{topBand?.share.toFixed(0)}%<em>人員を厚く</em></span>
              </div>
              {quietBand && quietBand.key !== topBand?.key && (
                <div className="sh-sum-card">
                  <span className="sh-sum-lab">最閑散バンド</span>
                  <span className="sh-sum-v">{quietBand.label.split(" ")[0]}</span>
                  <span className="sh-sum-sub">全客数の{quietBand.share.toFixed(0)}%<em>絞る余地</em></span>
                </div>
              )}
              <div className="sh-sum-card">
                <span className="sh-sum-lab">ピーク枠</span>
                <span className="sh-sum-v">{Math.round(r.peak).toLocaleString()}<em style={{ fontSize: 13 }}>人/日</em></span>
                <span className="sh-sum-sub">最も客数の多い1枠</span>
              </div>
            </div>

            <div className="sh-bands" role="group" aria-label="時間帯バンド別の客数配分">
              {r.bands.map((b) => (
                <div key={b.key} className="sh-band-row">
                  <span className="sh-band-lab">{b.label}</span>
                  <span className="sh-band-track"><span className="sh-band-fill" style={{ width: `${b.share}%` }} /></span>
                  <span className="sh-band-pct">{b.share.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!noData && (
        <div className="sh-cols">
          <div className="card sh-col focus">
            <h3 className="sh-col-h"><span className="sh-dot focus" />重点枠（人員を厚く）</h3>
            <div className="sh-col-note">客数が多い上位枠。ここに人を集中すると取りこぼしを防げる。</div>
            <div className="tbl-wrap" tabIndex={0} role="group" aria-label="重点枠一覧">
              <table className="sh-tbl"><thead><tr><th>曜日</th><th>時間帯</th><th>客数</th><th>ピーク比</th></tr></thead>
                <tbody>{r.focus.map((s, i) => <Row key={i} s={s} kind="focus" />)}</tbody>
              </table>
            </div>
          </div>
          <div className="card sh-col slack">
            <h3 className="sh-col-h"><span className="sh-dot slack" />絞れる枠（閑散）</h3>
            <div className="sh-col-note">営業しているが客数がピーク比25%未満。人員やシフトを見直す余地。</div>
            <div className="tbl-wrap" tabIndex={0} role="group" aria-label="絞れる枠一覧">
              <table className="sh-tbl"><thead><tr><th>曜日</th><th>時間帯</th><th>客数</th><th>ピーク比</th></tr></thead>
                <tbody>{r.slack.length ? r.slack.map((s, i) => <Row key={i} s={s} kind="slack" />) : <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 16 }}>該当枠なし（全枠ピーク比25%以上）</td></tr>}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 客数＝FW実測（fn27×曜日）2026年の曜日×時刻を日数で割った1日平均。ピーク比＝各枠客数÷最繁忙枠客数。<b>重点枠</b>は人員を厚く、<b>絞れる枠</b>（ピーク比25%未満）は人員・営業体制の見直し候補。あくまで客数ベースの示唆で、仕込み・清掃など固定業務は別途考慮。</div>
      </div>
    </div>
  );
}

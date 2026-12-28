"use client";
import { useMemo, useState } from "react";
import { buildDiscountAnalysis, type DaRow } from "@/lib/discountAnalysis";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
};
const yoyCls = (p: number) => (p >= 103 ? "fc-down" : p <= 97 ? "fc-up" : ""); // 値引きは減=良(緑)、増=悪(赤)
const SEG = [
  { k: "media", lab: "媒体クーポン", cls: "dl-media" },
  { k: "staff", lab: "スタッフ割引", cls: "dl-staff" },
  { k: "other", lab: "その他値引き", cls: "dl-other" },
] as const;

export default function DiscountLoss() {
  const [iniOnly, setIniOnly] = useState(true);
  const r = useMemo(() => buildDiscountAnalysis(iniOnly), [iniOnly]);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));
  const maxTotal = Math.max(1, ...r.rows.map((x) => x.total));

  const exportCsv = () => {
    const head = ["店舗", "総値引き", "値引き率%", "媒体クーポン", "スタッフ割引", "その他", "スタッフ割引比%", `前年比%(${ABC_PREV_YEAR})`, "税込売上"];
    const body = r.rows.map((x) => [nm(x.name), Math.round(x.total), x.rate.toFixed(2), Math.round(x.media), Math.round(x.staff), Math.round(x.other), x.staffShare.toFixed(0), x.yoy != null ? x.yoy.toFixed(0) : "", Math.round(x.sales)]);
    downloadCsv(`値引きロス分析_${iniOnly ? "ini" : "全店"}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>値引き・ロス分析</h2>
        <span className="sp">FW実測の値引き原資を<b>媒体クーポン／スタッフ割引／その他</b>に分解。値引きは粗利を直接削るため、率の高い店・スタッフ割引過多を可視化。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {r.n}店・年初来(1〜11月)</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">総値引き額</span><span className="hd-t-big">{yen(r.totalDisc)}</span><span className="hd-t-sub">売上比 {r.avgRate.toFixed(2)}%{r.yoy != null && <b className={yoyCls(r.yoy)} style={{ marginLeft: 6 }}>前年{r.yoy.toFixed(0)}%</b>}</span></div>
          <div className="hd-tile"><span className="hd-t-lab">媒体クーポン</span><span className="hd-t-big">{yen(r.media)}</span><span className="hd-t-sub">送客原資（外部販促）{r.totalDisc > 0 ? `・${((r.media / r.totalDisc) * 100).toFixed(0)}%` : ""}</span></div>
          <div className="hd-tile crit"><span className="hd-t-lab">スタッフ割引</span><span className="hd-t-big">{yen(r.staff)}</span><span className="hd-t-sub">社内消費{r.totalDisc > 0 ? `・${((r.staff / r.totalDisc) * 100).toFixed(0)}%` : ""}（粗利直撃・管理余地）</span></div>
          <div className="hd-tile"><span className="hd-t-lab">その他値引き</span><span className="hd-t-big">{yen(r.other)}</span><span className="hd-t-sub">直接入力・単品値引き等</span></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>店別 値引き率ランキング <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>率の高い順・内訳積み上げ</span></h3>
        <div className="dl-legend">
          {SEG.map((s) => <span key={s.k} className="dl-leg"><i className={`dl-dot ${s.cls}`} />{s.lab}</span>)}
        </div>
        <div className="dl-list">
          {r.rows.map((x: DaRow) => (
            <div key={x.cd} className={`dl-item${x.rate >= r.medRate + 0.3 ? " dl-hi" : ""}`}>
              <button className="dl-nm" onClick={() => open(x.cd)} aria-label={`${nm(x.name)} の店舗360°を開く`}>{nm(x.name)}</button>
              <span className="dl-bar" role="img" aria-label={`総値引き ${yen(x.total)}・値引き率 ${x.rate.toFixed(2)}%`}>
                {SEG.map((s) => { const v = x[s.k]; return v > 0 ? <i key={s.k} className={`dl-seg ${s.cls}`} style={{ width: `${(v / maxTotal) * 100}%` }} title={`${s.lab} ${yen(v)}`} /> : null; })}
              </span>
              <span className="dl-rate" title="値引き率（対税込売上）"><b className={x.rate >= r.medRate + 0.3 ? "fc-down" : ""}>{x.rate.toFixed(2)}%</b></span>
              <span className="dl-tot">{yen(x.total)}</span>
              <span className="dl-social" title="スタッフ割引が総値引きに占める割合">社内{x.staffShare.toFixed(0)}%</span>
              {x.yoy != null ? <span className={`dl-yoy ${yoyCls(x.yoy)}`} title={`総値引き 前年同期比（${ABC_PREV_YEAR}年比・値引き減=緑）`}>前年{x.yoy.toFixed(0)}%</span> : <span className="dl-yoy muted">前年—</span>}
            </div>
          ))}
        </div>
        <div className="abc-note">※ 年初来(1〜11月)の値引き原資（値割引＋単品値割引＋サービス券・FW実測）。<b>媒体クーポン</b>＝食べログ/HP/ぐるなび等の外部販促（送客原資）、<b>スタッフ割引</b>＝社内消費、<b>その他</b>＝直接入力・単品値引き等。値引き率＝総値引き÷税込売上。前年比は<b>減=緑（改善）・増=赤</b>。スタッフ割引比が高い店は社内消費の管理余地。店名クリックで店舗360°。</div>
      </div>
    </div>
  );
}

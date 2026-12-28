"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "../Icon";
import { buildMediaRoi, type MediaRoiRow } from "@/lib/mediaRoi";
import { DEFAULT_ROI, ROI_LABEL, type RoiState } from "@/lib/roi";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import type { CouponPromo } from "@/lib/types";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const sgnMan = (n: number) => (n >= 0 ? "+" : "−") + man(Math.abs(n));

type SortKey = "roi" | "roiPerYen" | "C" | "incGross" | "media";
const PILL: Record<RoiState, string> = { good: "roi-pill-good", warn: "roi-pill-warn", stop: "roi-pill-stop" };

export default function MediaRoi() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CouponPromo[];
  const [kani, setKani] = useState(DEFAULT_ROI.kani);
  const [genshiMenu, setGenshiMenu] = useState(DEFAULT_ROI.genshiMenu);
  const [genshiDisc, setGenshiDisc] = useState(DEFAULT_ROI.genshiDisc);
  const [baitai, setBaitai] = useState(DEFAULT_ROI.baitai);
  const [sort, setSort] = useState<SortKey>("roi");
  const [iniOnly, setIniOnly] = useState(true);

  // 媒体クーポン画面で入力された月額媒体費（cd→media別）。あれば実額、無ければ既定で推計。
  const mediaFeesByCd = useMemo(() => {
    const out: Record<string, Record<string, number>> = {};
    for (const c of coupons) if (c.cd && c.mediaFees && Object.keys(c.mediaFees).length) out[c.cd] = c.mediaFees;
    return out;
  }, [coupons]);

  const res = useMemo(
    () => buildMediaRoi({ kani, genshiMenu, genshiDisc, baitai }, mediaFeesByCd),
    [kani, genshiMenu, genshiDisc, baitai, mediaFeesByCd]
  );

  const rows = useMemo(() => {
    const base = iniOnly ? res.rows.filter((r) => r.ini) : res.rows;
    const arr = [...base];
    arr.sort((a, b) => {
      if (sort === "roiPerYen") return (b.roiPerYen ?? -Infinity) - (a.roiPerYen ?? -Infinity);
      if (sort === "C") return b.C - a.C;
      if (sort === "incGross") return b.incGross - a.incGross;
      if (sort === "media") return b.media - a.media;
      return b.roi - a.roi;
    });
    return arr;
  }, [res, sort, iniOnly]);

  const tot = useMemo(() => {
    return rows.reduce((t, r) => {
      t.C += r.C; t.incGross += r.incGross; t.genshiCost += r.genshiCost; t.media += r.media;
      t.varProfit += r.varProfit; t.roi += r.roi;
      if (r.state === "good") t.good++; else if (r.state === "warn") t.warn++; else t.stop++;
      return t;
    }, { C: 0, incGross: 0, genshiCost: 0, media: 0, varProfit: 0, roi: 0, good: 0, warn: 0, stop: 0 });
  }, [rows]);

  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "coupon"; };

  const exportCsv = () => {
    const head = ["店舗", "cd", "販促稼働月数", "クーポン件数", "値引組数", "クーポン関与売上(税込)", "対売上%", "原価率%", "増分粗利(税抜)", "原資", "媒体費", "変動利益", "粗利ROI", "媒体費1円あたりROI", "媒体費", "判定"];
    const body = rows.map((r) => [
      nm(r.name), r.cd, r.activeMonths, r.cq, r.discN, Math.round(r.C), r.salesShare != null ? r.salesShare.toFixed(1) : "",
      r.costRate != null ? r.costRate : "", Math.round(r.incGross), Math.round(r.genshiCost), Math.round(r.media),
      Math.round(r.varProfit), Math.round(r.roi), r.roiPerYen != null ? r.roiPerYen.toFixed(2) : "",
      r.mediaSet ? "実入力" : "既定推計", ROI_LABEL[r.state],
    ]);
    downloadCsv(`媒体費ROI分析_${todayTag()}`, [head, ...body]);
  };

  const Th = ({ k, children, sub }: { k: SortKey; children: React.ReactNode; sub?: string }) => (
    <th className={sort === k ? "roi-th-on" : ""} style={{ cursor: "pointer" }} onClick={() => setSort(k)} aria-sort={sort === k ? "descending" : "none"}>
      <button className="roi-th-btn">{children}{sort === k && <Icon name="ChevronDown" size={11} />}</button>
      {sub && <small>{sub}</small>}
    </th>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>媒体費ROI分析</h2>
        <span className="sp">FW実測のクーポン/値引関与売上から<b>増分粗利</b>を出し、原資＋媒体費を引いた<b>粗利ROI</b>を全店でランキング。どこに媒体投資を寄せると効くかを一覧判断。</span>
      </div>

      {/* 前提スライダー */}
      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="SlidersHorizontal" size={15} />ROI試算の前提
            <span className="roi-badge">{Object.keys(mediaFeesByCd).length > 0 ? `媒体費 実入力 ${Object.keys(mediaFeesByCd).length}店` : "媒体費 既定推計"}</span>
          </span>
          <label className="roi-toggle" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ
          </label>
        </div>
        <div className="roi-assume">
          <label className="roi-field"><span>カニバリ率 <b>{kani}%</b></span>
            <input type="range" min={0} max={80} step={5} value={kani} onChange={(e) => setKani(+e.target.value)} />
            <small>クーポンが無くても来ていた割合（増分から控除）</small></label>
          <label className="roi-field"><span>原資率・メニュー型 <b>{genshiMenu}%</b></span>
            <input type="range" min={0} max={30} step={1} value={genshiMenu} onChange={(e) => setGenshiMenu(+e.target.value)} />
            <small>無料/割引メニューの原価相当（粗利ベース）</small></label>
          <label className="roi-field"><span>原資率・値引型 <b>{genshiDisc}%</b></span>
            <input type="range" min={0} max={30} step={1} value={genshiDisc} onChange={(e) => setGenshiDisc(+e.target.value)} />
            <small>値引額面／会計全額比（額面ベース）</small></label>
          <label className="roi-field"><span>既定媒体費 <b>{yen(baitai)}</b>/月</span>
            <input type="range" min={0} max={100000} step={5000} value={baitai} onChange={(e) => setBaitai(+e.target.value)} />
            <small>実入力が無い店に適用（×販促稼働月数）</small></label>
        </div>

        {/* 全社サマリー */}
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{rows.length}</div><div className="roi-sum-k">対象店（販促実績あり）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(tot.incGross)}</div><div className="roi-sum-k">増分粗利 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(tot.media)}</div><div className="roi-sum-k">媒体費 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: tot.roi >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgnMan(tot.roi)}</div><div className="roi-sum-k">粗利ROI 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ fontSize: 16 }}>
            <span style={{ color: "var(--ok)" }}>{tot.good}</span> / <span style={{ color: "var(--warn)" }}>{tot.warn}</span> / <span style={{ color: "var(--crit)" }}>{tot.stop}</span>
          </div><div className="roi-sum-k">黒字 / 赤字 / 止める</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 増分粗利＝クーポン関与売上(税抜)×(1−カニバリ率)×粗利率。粗利率＝1−原価率（原価率データが無い店は70%）。粗利ROI＝増分粗利−原資−媒体費。<b>黒字</b>＝ROI&gt;0、<b>赤字</b>＝変動利益は黒だが媒体費で負け、<b>止める</b>＝原資段階で負け。媒体費は媒体クーポン画面の実入力（月額）があれば稼働月数ぶん、無ければ既定額で推計。原資・カニバリは前提値のため目安。
        </div>
      </div>

      {/* ランキング表 */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}><span className="emoji">📊</span>媒体費ROI ランキング</h3>
          <span className="muted" style={{ fontSize: 12 }}>列見出しクリックでソート・店名クリックで媒体クーポンへ</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="媒体費ROIランキング（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <th className="rowh" style={{ textAlign: "left" }}>店舗</th>
                <th>稼働<small>月</small></th>
                <Th k="C" sub="税込">関与売上</Th>
                <th>対売上<small>%</small></th>
                <Th k="incGross" sub="税抜">増分粗利</Th>
                <th>原資</th>
                <Th k="media">媒体費</Th>
                <Th k="roi">粗利ROI</Th>
                <Th k="roiPerYen" sub="ROI/媒体費1円">効率</Th>
                <th>判定</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(r.name)}>{nm(r.name)}</button>{!r.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}</td>
                  <td className="num">{r.activeMonths}</td>
                  <td className="num">{man(r.C)}</td>
                  <td className="num muted">{r.salesShare != null ? r.salesShare.toFixed(1) + "%" : "—"}</td>
                  <td className="num">{man(r.incGross)}</td>
                  <td className="num muted">{man(r.genshiCost)}</td>
                  <td className="num">{man(r.media)}{r.mediaSet && <span className="muted" style={{ fontSize: 9.5, marginLeft: 3 }}>実</span>}</td>
                  <td className="num roi-final" style={{ color: r.roi >= 0 ? "var(--ok)" : "var(--crit)" }}>{sgnMan(r.roi)}</td>
                  <td className="num">{r.roiPerYen != null ? (r.roiPerYen >= 0 ? "+" : "") + r.roiPerYen.toFixed(2) : "—"}</td>
                  <td><span className={"roi-pill " + PILL[r.state]}>{ROI_LABEL[r.state]}</span></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={10} className="muted" style={{ padding: 16, textAlign: "center" }}>販促実績のある店舗がありません。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ 金額は税抜（万円）。関与売上のみ税込。<b>効率</b>＝粗利ROI÷媒体費（媒体費1円あたりの粗利ROI、+ほど投資効率が高い）。「止める」「赤字」は媒体費の見直しか原資設計の点検対象、「黒字」で効率が高い店は媒体投資を寄せる候補。媒体費が既定推計の店は<b>販促予算配分</b>・<b>媒体クーポン</b>で実額を入れると精度が上がります。
        </div>
      </div>
    </div>
  );
}

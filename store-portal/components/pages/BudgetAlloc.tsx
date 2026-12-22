"use client";
import { useEffect, useMemo, useState } from "react";
import { buildBudgetAlloc, type BaRow } from "@/lib/budgetAlloc";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const jp = (n: number) => Math.abs(Math.round(n)).toLocaleString();
const yen = (n: number) => "¥" + jp(n);
const sgnYen = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + "¥" + jp(n);
const man = (n: number) => (Math.abs(n) >= 1e4 ? Math.round(n / 1e4).toLocaleString() + "万" : Math.round(n).toLocaleString());
const TAG_CLS: Record<string, string> = { "客数−": "crit", "客数要因大": "crit", "大型": "blue", "低投資": "warn", "好調": "ok" };

export default function BudgetAlloc() {
  const [iniOnly, setIniOnly] = useState(false);
  const [alpha, setAlpha] = useState(0.5);
  const [budgetStr, setBudgetStr] = useState("");

  useEffect(() => {
    try {
      const a = localStorage.getItem("ba_alpha"); if (a != null && !Number.isNaN(+a)) setAlpha(+a);
      const b = localStorage.getItem("ba_budget"); if (b) setBudgetStr(b);
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { try { localStorage.setItem("ba_alpha", String(alpha)); } catch { /* ignore */ } }, [alpha]);
  useEffect(() => { try { budgetStr ? localStorage.setItem("ba_budget", budgetStr) : localStorage.removeItem("ba_budget"); } catch { /* ignore */ } }, [budgetStr]);

  const budgetNum = budgetStr.trim() !== "" ? Number(budgetStr.replace(/[^\d.]/g, "")) : null;
  const r = useMemo(() => buildBudgetAlloc({ iniOnly, alpha, budget: budgetNum && budgetNum > 0 ? budgetNum : null }), [iniOnly, alpha, budgetNum]);
  const custom = budgetNum != null && budgetNum > 0;
  const maxAlloc = Math.max(1, ...r.rows.map((x) => x.alloc));
  const open = (c: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: c }));
  const stance = alpha <= 0.34 ? "守り寄り" : alpha >= 0.66 ? "攻め寄り" : "バランス";

  const exportCsv = () => {
    const head = ["店舗", "現状媒体費", "推奨配分", "増減", "増減%", "スコア", "根拠"];
    const body = r.rows.map((x) => [nm(x.name), String(Math.round(x.curMedia)), String(Math.round(x.alloc)), String(Math.round(x.delta)), x.deltaPct != null ? x.deltaPct.toFixed(0) : "", x.score.toFixed(3), x.tags.join("・")]);
    downloadCsv(`販促予算配分_${todayTag()}`, [head, ...body]);
  };

  const Row = ({ x }: { x: BaRow }) => (
    <tr>
      <td className="ba-nm"><button className="ba-link" onClick={() => open(x.cd)} aria-label={`${nm(x.name)} の店舗360°を開く`}>{x.ini ? "◆ " : ""}{nm(x.name)}</button></td>
      <td className="ba-num">{yen(x.curMedia)}</td>
      <td className="ba-num ba-rec">{yen(x.alloc)}</td>
      <td className={`ba-num ${x.delta > 0 ? "fc-up" : x.delta < 0 ? "fc-down" : ""}`}>{sgnYen(x.delta)}{x.deltaPct != null && <em className="ba-pct">{x.deltaPct >= 0 ? "+" : ""}{x.deltaPct.toFixed(0)}%</em>}</td>
      <td className="ba-barc">
        <span className="ba-bar-wrap" aria-hidden="true">
          <span className="ba-bar" style={{ width: `${(x.alloc / maxAlloc) * 100}%` }} />
          <span className="ba-cur-tick" style={{ left: `${Math.min(100, (x.curMedia / maxAlloc) * 100)}%` }} title={`現状 ${yen(x.curMedia)}`} />
        </span>
      </td>
      <td className="ba-tags">{x.tags.map((t) => <span key={t} className={`ba-tag ${TAG_CLS[t] ?? ""}`}>{t}</span>)}</td>
    </tr>
  );

  return (
    <div className="pg">
      <div className="page-head">
        <h2>販促予算配分</h2>
        <span className="sp">媒体クーポン予算を<b>守り（客数奪還）×攻め（規模インパクト）</b>のスコア折衷で店舗へ配分提案。予算未入力なら<b>現状の媒体費合計</b>を既定予算に自動表示。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 14, marginBottom: 14, alignItems: "flex-end" }}>
          <span className="hm-seg" role="group" aria-label="対象">
            <button className={!iniOnly ? "on" : ""} onClick={() => setIniOnly(false)}>全社</button>
            <button className={iniOnly ? "on" : ""} onClick={() => setIniOnly(true)}>イニシエートのみ</button>
          </span>
          <div className="ba-stance">
            <div className="ba-stance-top"><span>スタンス</span><b>守り {Math.round((1 - alpha) * 100)} : {Math.round(alpha * 100)} 攻め</b><span className="ba-stance-tag">{stance}</span></div>
            <div className="ba-slider-row">
              <span className="ba-slider-end">守り</span>
              <input type="range" min={0} max={100} value={Math.round(alpha * 100)} onChange={(e) => setAlpha(+e.target.value / 100)} className="ba-slider" aria-label="守り攻めスタンス（0=守り〜100=攻め）" />
              <span className="ba-slider-end">攻め</span>
            </div>
          </div>
          <label className="abc-field"><span>総予算（円・任意）</span>
            <input type="text" inputMode="numeric" value={budgetStr} placeholder={`既定 ${jp(r.curTotal)}`} onChange={(e) => setBudgetStr(e.target.value)} style={{ width: 150 }} />
          </label>
          {custom && <button className="exp-btn" onClick={() => setBudgetStr("")} style={{ alignSelf: "center" }}><Icon name="RotateCcw" size={12} />既定に戻す</button>}
        </div>

        <div className="sh-summary">
          <div className="sh-sum-card">
            <span className="sh-sum-lab">対象店</span>
            <span className="sh-sum-v">{r.n}<em style={{ fontSize: 13 }}>店</em></span>
            <span className="sh-sum-sub">稼働店・媒体費実績あり</span>
          </div>
          <div className="sh-sum-card">
            <span className="sh-sum-lab">総予算{custom ? "（指定）" : "（＝現状媒体費）"}</span>
            <span className="sh-sum-v">¥{man(r.budget)}</span>
            <span className="sh-sum-sub">現状媒体費 計 ¥{man(r.curTotal)}</span>
          </div>
          <div className="sh-sum-card">
            <span className="sh-sum-lab">配分の方向</span>
            <span className="sh-sum-v" style={{ fontSize: 17 }}>{stance}</span>
            <span className="sh-sum-sub"><span className="fc-up">増 {r.upCount}店</span>／<span className="fc-down">減 {r.downCount}店</span></span>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>店舗別 推奨配分</h3>
        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="店舗別 推奨配分テーブル">
          <table className="ba-tbl">
            <thead><tr><th>店舗</th><th>現状媒体費</th><th>推奨配分</th><th>増減</th><th>配分（棒＝推奨／│＝現状）</th><th>根拠</th></tr></thead>
            <tbody>{r.rows.map((x) => <Row key={x.cd} x={x} />)}</tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ <b>優先度ベースの配分ガイドであり、実配布ROIの予測ではありません。</b>スコア＝(1−攻め比)×守りスコア＋攻め比×攻めスコア。守り＝客数前年割れ・客数要因マイナス額・媒体投資の少なさ。攻め＝売上規模・売上の勢い（前年比）。下限＝現状媒体費の25%、上限＝総予算の12%/店でウォーターフィル配分。根拠タグ：客数−＝客数前年割れ、客数要因大＝客数減で売上を大きく落とした、大型＝売上上位25%、好調＝売上前年比103%以上。A/Bや実配布の反応率が貯まれば重みを補正する前提。クリックで店舗360°。</div>
      </div>
    </div>
  );
}

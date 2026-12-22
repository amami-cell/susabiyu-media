"use client";
import { useMemo, useState } from "react";
import { simulateScenario, DEFAULT_SCEN, COST_FLOOR, NOMI_GP_PER_HEAD, type ScenParams, type ScenResult } from "@/lib/profitScenario";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const yen = (v: number) => {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
};
const signed = (v: number) => (v >= 0 ? "+" : "") + yen(v);

export default function ProfitScenario() {
  const [iniOnly, setIniOnly] = useState(true);
  const [p, setP] = useState<ScenParams>(DEFAULT_SCEN);
  const r: ScenResult = useMemo(() => simulateScenario(iniOnly, p), [iniOnly, p]);
  const active = p.costCutPt > 0 || p.tankaUpPct > 0 || p.nomiTargetPen > 0;
  const set = <K extends keyof ScenParams>(k: K, v: ScenParams[K]) => setP((q) => ({ ...q, [k]: v }));
  const uplift = r.curGp > 0 ? (r.dGp / r.curGp) * 100 : 0;

  const exportCsv = () => {
    const head = ["項目", "金額/値"];
    const rows: (string | number)[][] = [
      ["対象店数", r.n], ["現状 税抜売上", Math.round(r.curSales)], ["現状 粗利", Math.round(r.curGp)], ["現状 原価率%", r.curRate.toFixed(1)],
      ["① 原価率改善pt", p.costCutPt], ["① 粗利インパクト", Math.round(r.gpFromCost)],
      ["② 客単価+%", p.tankaUpPct], ["② 粗利インパクト", Math.round(r.gpFromTanka)],
      ["③ 飲放目標浸透%", p.nomiTargetPen], ["③ 追加利用(人)", Math.round(r.nomiAddHeads)], ["③ 粗利インパクト", Math.round(r.gpFromNomi)],
      ["合計 粗利インパクト", Math.round(r.dGp)], ["改定後 粗利", Math.round(r.newGp)], ["改定後 原価率%", r.newRate.toFixed(1)],
    ];
    downloadCsv(`粗利シナリオ試算_${iniOnly ? "ini" : "全店"}_${todayTag()}`, [head, ...rows]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>粗利インパクト・シナリオ試算</h2>
        <span className="sp">FW実測。<b>原価率改善・値上げ・飲み放題浸透</b>の打ち手を全社利益インパクトに換算。目標設定の優先順位づけに。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="yb-toggle"><input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />イニシエートのみ</label>
          <span className="muted" style={{ fontSize: 12 }}>対象 {r.n}店（売上3千万以上の稼働店）</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={() => setP(DEFAULT_SCEN)} disabled={!active}><Icon name="RotateCcw" size={12} />リセット</button>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>

        <div className="mr-levers">
          <div className="mr-lever">
            <div className="mr-lrow"><b>① 原価率を改善</b><span className="mr-lval">−{p.costCutPt.toFixed(1)}pt</span></div>
            <input type="range" min={0} max={5} step={0.5} value={p.costCutPt} onChange={(e) => set("costCutPt", +e.target.value)} aria-label="原価率改善pt" />
            <span className="mr-lhint">全店一律で原価率を X pt 改善（下限{COST_FLOOR}%）。粗利増＝改善pt × 税抜売上。仕入見直し・歩留・レシピ標準化。</span>
          </div>
          <div className="mr-lever">
            <div className="mr-lrow"><b>② 客単価を値上げ</b><span className="mr-lval">+{p.tankaUpPct}%</span></div>
            <input type="range" min={0} max={10} step={1} value={p.tankaUpPct} onChange={(e) => set("tankaUpPct", +e.target.value)} aria-label="客単価値上げ%" />
            <span className="mr-lhint">価格改定で客単価を +X%（数量維持の前提）。値上げ分はほぼ粗利に乗るため利益感度が高い。</span>
          </div>
          <div className="mr-lever">
            <div className="mr-lrow"><b>③ 飲み放題の浸透率</b><span className="mr-lval">目標 {p.nomiTargetPen}%</span></div>
            <input type="range" min={0} max={40} step={1} value={p.nomiTargetPen} onChange={(e) => set("nomiTargetPen", +e.target.value)} aria-label="飲み放題目標浸透率" />
            <span className="mr-lhint">飲放運用店で目標浸透率まで底上げ（未達分 × 客数 × 1名粗利{yen(NOMI_GP_PER_HEAD)}）。+{Math.round(r.nomiAddHeads).toLocaleString()}人想定。</span>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>全社利益インパクト <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{active ? "" : "（レバー未設定）"}</span></h3>
        <div className="hd-sum">
          <div className="hd-tile"><span className="hd-t-lab">改定後 粗利</span><span className="hd-t-big">{yen(r.newGp)}</span><span className="hd-t-sub">現状 {yen(r.curGp)}{r.dGp !== 0 && <b className="fc-up" style={{ marginLeft: 6 }}>{signed(r.dGp)}</b>}</span></div>
          <div className="hd-tile"><span className="hd-t-lab">粗利の伸び</span><span className="hd-t-big" style={{ color: r.dGp > 0 ? "var(--ok)" : undefined }}>{uplift >= 0 ? "+" : ""}{uplift.toFixed(1)}%</span><span className="hd-t-sub">現状粗利比</span></div>
          <div className="hd-tile"><span className="hd-t-lab">改定後 原価率</span><span className="hd-t-big">{r.newRate.toFixed(1)}%</span><span className="hd-t-sub">現状 {r.curRate.toFixed(1)}%</span></div>
        </div>

        <div className="mr-impact">
          <div className="mr-imp-h">粗利インパクトの内訳</div>
          <div className="mr-imp-row"><span>① 原価率改善（−{p.costCutPt.toFixed(1)}pt）</span><b className="fc-up">{signed(r.gpFromCost)}</b></div>
          <div className="mr-imp-row"><span>② 値上げ（+{p.tankaUpPct}%）</span><b className="fc-up">{signed(r.gpFromTanka)}</b></div>
          <div className="mr-imp-row"><span>③ 飲み放題浸透（目標{p.nomiTargetPen}%）</span><b className="fc-up">{signed(r.gpFromNomi)}</b></div>
          <div className="mr-imp-row mr-imp-total"><span>合計 粗利インパクト（年換算・年初来ベース）</span><b className="fc-up">{signed(r.dGp)}</b></div>
        </div>
        <div className="abc-note">※ 年初来（1〜11月）のFW実測を基準にした試算。①原価率改善は売上一定で改善pt分を粗利に加算（下限{COST_FLOOR}%）。②値上げは数量維持の前提で増分を粗利に加算（実際は弾力性で数量減の可能性）。③飲み放題は目標浸透率に対する未達分を1名あたり粗利{yen(NOMI_GP_PER_HEAD)}（平均¥1,000×粗利率50%想定）で換算。あくまで概算で、実行時は店舗・業態別の個別検証が必要です。</div>
      </div>
    </div>
  );
}

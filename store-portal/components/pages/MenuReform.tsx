"use client";
import { useMemo, useState } from "react";
import { menuStores, menuPeriod } from "@/lib/menuMatrix";
import { simulate, simulateAll, DEFAULT_PARAMS, type ReformParams, type ReformResult } from "@/lib/menuReform";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yen = (v: number) => {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  if (a >= 1e8) return `${sign}¥${(a / 1e8).toFixed(2)}億`;
  if (a >= 1e4) return `${sign}¥${Math.round(a / 1e4).toLocaleString()}万`;
  return `${sign}¥${Math.round(a).toLocaleString()}`;
};
const signed = (v: number) => (v >= 0 ? "+" : "") + yen(v);
const dcls = (v: number) => (v > 0 ? "fc-up" : v < 0 ? "fc-down" : "");

export default function MenuReform() {
  const STORES = useMemo(() => menuStores(), []);
  const [cd, setCd] = useState<string>("all");
  const [p, setP] = useState<ReformParams>(DEFAULT_PARAMS);

  const allCds = useMemo(() => STORES.map((s) => s.cd), [STORES]);
  const r: ReformResult = useMemo(() => (cd === "all" ? simulateAll(allCds, p) : simulate(cd, p)), [cd, p, allCds]);
  const scope = cd === "all" ? "全社" : nm(STORES.find((s) => s.cd === cd)?.name ?? "");
  const active = p.removeDogs || p.cashUpPct > 0 || p.puzzlePush > 0;

  const set = <K extends keyof ReformParams>(k: K, v: ReformParams[K]) => setP((q) => ({ ...q, [k]: v }));
  const reset = () => setP(DEFAULT_PARAMS);

  const exportCsv = () => {
    const head = ["対象", "指標", "現状", "改定後", "差分"];
    const rows: (string | number)[][] = [
      [scope, "売上(税抜)", Math.round(r.curSales), Math.round(r.newSales), Math.round(r.dSales)],
      [scope, "粗利", Math.round(r.curGp), Math.round(r.newGp), Math.round(r.dGp)],
      [scope, "粗利率%", r.curGpRate.toFixed(1), r.newGpRate.toFixed(1), (r.newGpRate - r.curGpRate).toFixed(1)],
      [scope, "品目数", r.curItems, r.newItems, r.dItems],
      [scope, "粗利寄与・負け犬削除", "", "", Math.round(r.gpFromRemove)],
      [scope, "粗利寄与・定番値上げ", "", "", Math.round(r.gpFromCashUp)],
      [scope, "粗利寄与・問題児販促", "", "", Math.round(r.gpFromPuzzle)],
    ];
    downloadCsv(`メニュー改定試算_${cd === "all" ? "全社" : cd}_${todayTag()}`, [head, ...rows]);
  };

  const Tile = ({ lab, cur, nw, fmt, better = "high", sub }: { lab: string; cur: number; nw: number; fmt: (v: number) => string; better?: "high" | "low"; sub?: string }) => {
    const d = nw - cur;
    const good = better === "high" ? d >= 0 : d <= 0;
    return (
      <div className="hd-tile">
        <span className="hd-t-lab">{lab}</span>
        <span className="hd-t-big">{fmt(nw)}</span>
        <span className="hd-t-sub">現状 {fmt(cur)}{d !== 0 && <b className={good ? "fc-up" : "fc-down"} style={{ marginLeft: 6 }}>{d > 0 ? "+" : ""}{fmt(d)}</b>}{sub ? ` ・${sub}` : ""}</span>
      </div>
    );
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>メニュー改定シミュレーター</h2>
        <span className="sp">ABC実測をベースに、<b>負け犬の削除・定番の値上げ・問題児の販促強化</b>を適用した時の粗利・品目数インパクトを試算。</span>
      </div>

      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="abc-field"><span>対象</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              <option value="all">全社（{STORES.length}店合算）</option>
              {STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
          <span className="muted" style={{ fontSize: 12 }}>{cd === "all" ? "ABC実測の全店合算" : menuPeriod(cd)}</span>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={reset} disabled={!active}><Icon name="RotateCcw" size={12} />リセット</button>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>

        {/* 改定レバー */}
        <div className="mr-levers">
          <div className="mr-lever">
            <label className="yb-toggle"><input type="checkbox" checked={p.removeDogs} onChange={(e) => set("removeDogs", e.target.checked)} /><b>①負け犬を削除</b></label>
            <span className="mr-lhint">売れない×低粗利の{r.dogN}品を撤去（粗利 {yen(r.dogGp)}/売上 {yen(r.dogSales)}を失うが、品目簡素化で回転・原価管理を改善）</span>
          </div>
          <div className="mr-lever">
            <div className="mr-lrow"><b>②定番（金のなる木）を値上げ</b><span className="mr-lval">+{p.cashUpPct}%</span></div>
            <input type="range" min={0} max={15} step={1} value={p.cashUpPct} onChange={(e) => set("cashUpPct", +e.target.value)} aria-label="定番の値上げ率" />
            <div className="mr-lrow mr-sub"><span>価格弾力性（値上げで数量が減る度合い）</span><span className="mr-lval">×{p.elasticity.toFixed(1)}</span></div>
            <input type="range" min={0} max={1.5} step={0.1} value={p.elasticity} onChange={(e) => set("elasticity", +e.target.value)} aria-label="価格弾力性" />
            <span className="mr-lhint">対象 {r.cashN}品。弾力性0＝数量維持、0.5＝+10%値上げで数量−5%。</span>
          </div>
          <div className="mr-lever">
            <div className="mr-lrow"><b>③問題児（隠れ高収益）の販促強化</b><span className="mr-lval">達成 {Math.round(p.puzzlePush * 100)}%</span></div>
            <input type="range" min={0} max={1} step={0.1} value={p.puzzlePush} onChange={(e) => set("puzzlePush", +e.target.value)} aria-label="問題児の出数引き上げ達成率" />
            <span className="mr-lhint">対象 {r.puzzleN}品。出数を店内中央値まで引き上げる達成率（100%＝全品を中央値まで）。高粗利なので売れれば粗利貢献大。</span>
          </div>
        </div>
      </div>

      {/* 結果 */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>改定後の試算 <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>{scope}{active ? "" : "（レバー未設定）"}</span></h3>
        <div className="hd-sum">
          <Tile lab="粗利" cur={r.curGp} nw={r.newGp} fmt={yen} />
          <Tile lab="売上(税抜)" cur={r.curSales} nw={r.newSales} fmt={yen} />
          <Tile lab="粗利率" cur={r.curGpRate} nw={r.newGpRate} fmt={(v) => v.toFixed(1) + "%"} />
          <Tile lab="品目数" cur={r.curItems} nw={r.newItems} fmt={(v) => Math.round(v).toLocaleString() + "品"} better="low" />
        </div>

        <div className="mr-impact">
          <div className="mr-imp-h">粗利インパクトの内訳（現状比）</div>
          <div className="mr-imp-row"><span>① 負け犬削除</span><b className={dcls(r.gpFromRemove)}>{signed(r.gpFromRemove)}</b></div>
          <div className="mr-imp-row"><span>② 定番の値上げ</span><b className={dcls(r.gpFromCashUp)}>{signed(r.gpFromCashUp)}</b></div>
          <div className="mr-imp-row"><span>③ 問題児の販促強化</span><b className={dcls(r.gpFromPuzzle)}>{signed(r.gpFromPuzzle)}</b></div>
          <div className="mr-imp-row mr-imp-total"><span>合計 粗利インパクト</span><b className={dcls(r.dGp)}>{signed(r.dGp)}</b></div>
        </div>
        <div className="abc-note">※ ABC実測（出数・売上・原価）に基づく試算。値上げは数量×価格弾力性で数量減を反映、問題児は出数を中央値へ引き上げた場合の粗利増（高粗利前提）。負け犬削除は粗利を失う代わりに品目簡素化で回転・在庫・オペ改善が狙い（金額外のメリット）。実運用では商品ごとの需要・業態を踏まえて個別判断してください。</div>
      </div>
    </div>
  );
}

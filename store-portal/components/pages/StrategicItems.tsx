"use client";
import { useMemo } from "react";
import { buildStrategicItems, SI_PERIOD, type StrategicItem } from "@/lib/strategicItems";
import { prevItem, hasPrevMenu, yoy, MENU_PREV_PERIOD } from "@/lib/menuPrev";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const man = (n: number) => "¥" + (n / 10000).toLocaleString(undefined, { maximumFractionDigits: 0 }) + "万";
const num = (n: number) => Math.round(n).toLocaleString();
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
// 戦略商品の前年同期比：前年実績のある導入店だけで当年/前年の出数を合算して比較
function itemYoy(it: StrategicItem): { prevTot: number; yoyPct: number | null } {
  let curM = 0, prevM = 0, prevTot = 0;
  for (const c of it.carriers) { const p = prevItem(c.cd, it.name); prevTot += p?.q || 0; if (hasPrevMenu(c.cd)) { curM += c.q; prevM += p?.q || 0; } }
  return { prevTot, yoyPct: yoy(curM, prevM) };
}

export default function StrategicItems() {
  const items = useMemo(() => buildStrategicItems(14), []);
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const exportCsv = () => {
    const head = ["戦略商品", "導入店数", "計出数", "粗利", `前年計出数(${ABC_PREV_YEAR})`, "出数前年比%", "浸透トップ店", "横展開先（未導入・浸透弱）"];
    const body = items.map((it) => { const yy = itemYoy(it); return [
      it.name, `${it.stores}/${it.totalStores}`, it.totalQ, Math.round(it.gari),
      yy.prevTot || "", yy.yoyPct != null ? yy.yoyPct.toFixed(0) : "",
      it.carriers.slice(0, 3).map((c) => nm(c.name)).join("・"),
      it.targets.map((t) => nm(t.name) + (t.state === "absent" ? "(未)" : "(弱)")).join("・"),
    ]; });
    downloadCsv(`戦略商品比較_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>戦略商品の店舗比較</h2>
        <span className="sp">FW実測（全メニュー出数）。多店舗共通の<b>高粗利の看板料理</b>を抽出し、店ごとの浸透度を比較。<b>未導入・浸透の弱い店＝横展開余地</b>。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {items.map((it: StrategicItem) => {
        const strong = it.carriers.filter((c) => c.state === "strong");
        const yy = itemYoy(it);
        return (
          <div key={it.name} className="card si-card">
            <div className="si-head">
              <span className="si-name">{it.name}</span>
              <span className="si-meta"><b>{it.stores}</b>/{it.totalStores}店導入</span>
              <span className="si-meta">計{num(it.totalQ)}食</span>
              <span className="si-meta">粗利{man(it.gari)}</span>
              {yy.yoyPct != null
                ? <span className="si-meta" title={`導入店（前年実績あり）での出数 前年同期比（前年計${num(yy.prevTot)}食・${MENU_PREV_PERIOD}）`}>前年比<b className={yoyCls(yy.yoyPct)}>{yy.yoyPct.toFixed(0)}%</b></span>
                : <span className="si-meta muted">前年比—</span>}
            </div>
            <div className="si-row">
              <span className="si-lab si-lab-ok">浸透◎</span>
              <span className="si-chips">
                {strong.slice(0, 8).map((c) => <button key={c.cd} className="si-chip ok" onClick={() => open(c.cd)}>{nm(c.name)}<em>{(c.share * 100).toFixed(1)}%</em></button>)}
              </span>
            </div>
            {it.targets.length > 0 && (
              <div className="si-row">
                <span className="si-lab si-lab-tg">展開余地</span>
                <span className="si-chips">
                  {it.targets.slice(0, 10).map((t) => <button key={t.cd} className={`si-chip ${t.state === "absent" ? "absent" : "weak"}`} onClick={() => open(t.cd)}>{nm(t.name)}<em>{t.state === "absent" ? "未導入" : (t.share * 100).toFixed(1) + "%"}</em></button>)}
                </span>
              </div>
            )}
          </div>
        );
      })}

      <div className="card" style={{ background: "transparent", border: "1px dashed var(--card-bd)" }}>
        <div className="tr-note" style={{ marginTop: 0 }}>※ 期間：{SI_PERIOD}。戦略商品＝8店以上で提供される高粗利の料理（ドリンク・お通し等は除外）。浸透度＝その店の全出数に占める比率。<b>展開余地</b>は「未導入」または浸透が中央値の6割未満の店。<b>業態により不向きな商品もある</b>ため、横展開は店舗の業態・コンセプトを踏まえて判断してください。効果は<b>施策効果測定</b>で検証できます。</div>
      </div>
    </div>
  );
}

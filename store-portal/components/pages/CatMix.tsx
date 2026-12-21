"use client";
import { useMemo, useState } from "react";
import {
  computeCatMix, groupCatStats, typeCounts, CM_CATS, CM_CAT_JP, CM_CAT_CLS, CM_TYPES,
  type CmCat, type CmType, type CmStore,
} from "@/lib/catmix";
import { ABC_PERIOD } from "@/lib/abcReal";
import { storeYoy, catSalesYoy, type YoyCat } from "@/lib/yoyAbc";
import { ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const yoyCls = (p: number) => (p >= 103 ? "fc-up" : p <= 97 ? "fc-down" : "");
const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + Math.round(n).toLocaleString();

type SortKey = "nonala" | "name" | CmCat;
type ViewMode = "all" | "nonala";

export default function CatMix() {
  const [sort, setSort] = useState<SortKey>("nonala");
  const [view, setView] = useState<ViewMode>("all");
  const [typeFilter, setTypeFilter] = useState<CmType | "all">("all");
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);

  const all = useMemo(() => computeCatMix(), []);
  const stats = useMemo(() => groupCatStats(all), [all]);
  const tc = useMemo(() => typeCounts(all), [all]);
  const yoyByName = useMemo(() => Object.fromEntries(all.map((s) => [s.name, storeYoy(s.name)])), [all]);

  const rows = useMemo(() => {
    let r = typeFilter === "all" ? all : all.filter((x) => x.type === typeFilter);
    r = [...r];
    if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name, "ja"));
    else if (sort === "nonala") r.sort((a, b) => b.nonAlaShare - a.nonAlaShare);
    else r.sort((a, b) => b.share[sort] - a.share[sort]);
    return r;
  }, [all, sort, typeFilter]);

  const open = (cd: string | null) => { if (cd) window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd })); };

  // 店の表示用セグメント（全体 or 非アラカルト内訳）
  const segOf = (s: CmStore): { cat: CmCat; pct: number }[] => {
    if (view === "all") return CM_CATS.map((c) => ({ cat: c, pct: s.share[c] }));
    const base = CM_CATS.filter((c) => c !== "arakaruto");
    const sum = base.reduce((a, c) => a + s.uriage[c], 0);
    return base.map((c) => ({ cat: c, pct: sum ? (s.uriage[c] / sum) * 100 : 0 }));
  };

  const genMax = Math.max(...stats.map((s) => s.genritsu));

  const exportCsv = () => {
    const head = ["店名", "イニシエート", "型", "総売上(税抜)", ...CM_CATS.map((c) => CM_CAT_JP[c] + "構成%"), ...CM_CATS.map((c) => CM_CAT_JP[c] + "原価率%"), "非アラカルト%", `総売上前年比%(${ABC_PREV_YEAR})`, ...CM_CATS.map((c) => CM_CAT_JP[c] + "売上前年比%")];
    const body = rows.map((s) => {
      const y = yoyByName[s.name];
      return [
        nm(s.name), s.ini ? "○" : "", s.type, Math.round(s.total),
        ...CM_CATS.map((c) => s.share[c].toFixed(1)),
        ...CM_CATS.map((c) => (s.uriage[c] ? (s.cost[c] / s.uriage[c] * 100).toFixed(1) : "")),
        s.nonAlaShare.toFixed(1),
        y?.salesYoY != null ? y.salesYoY.toFixed(0) : "",
        ...CM_CATS.map((c) => { const cy = catSalesYoy(s.name, c as YoyCat); return cy != null ? cy.toFixed(0) : ""; }),
      ];
    });
    downloadCsv(`カテゴリミックス_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>カテゴリミックス分析</h2>
        <span className="sp">イニシエート全{all.length}店・{ABC_PERIOD}／アラカルト・ランチ・宴会・食べ放題・飲み放題の売上構成と原価率、店舗タイプ分類</span>
      </div>

      {/* 全社サマリー */}
      <div className="card">
        <div className="cm-sum-h">🧩 全社のカテゴリ構成と原価率</div>
        <div className="cm-legend">
          {CM_CATS.map((c) => <span key={c} className="cm-leg-i"><i className={`cm-dot ${CM_CAT_CLS[c]}`} />{CM_CAT_JP[c]}</span>)}
        </div>
        <div className="cm-stack cm-stack-lg">
          {stats.map((s) => s.share >= 0.3 && (
            <div key={s.cat} className={`cm-seg ${CM_CAT_CLS[s.cat]}`} style={{ width: `${s.share}%` }}
              onMouseEnter={(e) => setTip({ x: e.clientX, y: e.clientY, lines: [`${CM_CAT_JP[s.cat]}`, `構成 ${s.share.toFixed(1)}%`, `原価率 ${s.genritsu.toFixed(1)}%`, `平均単価 ¥${Math.round(s.tanka).toLocaleString()}/点`] })}
              onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))} onMouseLeave={() => setTip(null)}>
              {s.share >= 6 ? `${CM_CAT_JP[s.cat]} ${s.share.toFixed(0)}%` : s.share >= 2.5 ? `${s.share.toFixed(0)}%` : ""}
            </div>
          ))}
        </div>

        <div className="cm-catstat">
          {stats.map((s) => (
            <div key={s.cat} className="cm-cs">
              <div className="cm-cs-h"><i className={`cm-dot ${CM_CAT_CLS[s.cat]}`} />{CM_CAT_JP[s.cat]}</div>
              <div className="cm-cs-row"><span>構成</span><b>{s.share.toFixed(1)}%</b></div>
              <div className="cm-cs-row"><span>原価率</span><b className={s.genritsu <= 15 ? "lo" : s.genritsu >= 32 ? "hi" : ""}>{s.genritsu.toFixed(1)}%</b></div>
              <div className="cm-cs-bar"><i style={{ width: `${(s.genritsu / genMax) * 100}%` }} className={s.genritsu <= 15 ? "lo" : s.genritsu >= 32 ? "hi" : ""} /></div>
            </div>
          ))}
        </div>
        <div className="cm-sum-read">
          <b>読み取り：</b>全社売上の約9割は<b>アラカルト</b>。粗利面では<b className="ok">飲み放題（原価率{stats.find((s) => s.cat === "nomihodai")!.genritsu.toFixed(1)}%）・宴会（{stats.find((s) => s.cat === "enkai")!.genritsu.toFixed(1)}%）が高粗利</b>、<b className="bad">ランチ（{stats.find((s) => s.cat === "lunch")!.genritsu.toFixed(1)}%）は集客商材で低粗利</b>。高粗利カテゴリ（宴会・飲み放題）の構成を伸ばせる店が利益改善の狙い目です。
        </div>
      </div>

      {/* タイプ分布 */}
      <div className="card">
        <div className="cm-sum-h" style={{ marginBottom: 10 }}>🏷️ 店舗タイプ分類</div>
        <div className="cm-types">
          <button className={`cm-type-chip${typeFilter === "all" ? " on" : ""}`} onClick={() => setTypeFilter("all")}>全て <b>{all.length}</b></button>
          {CM_TYPES.map((t) => (
            <button key={t} className={`cm-type-chip${typeFilter === t ? " on" : ""}`} onClick={() => setTypeFilter(typeFilter === t ? "all" : t)}>{t} <b>{tc[t]}</b></button>
          ))}
        </div>
        <div className="tr-note" style={{ marginTop: 8 }}>※ 非アラカルトが5%未満＝「アラカルト型」。それ以外は非アラカルトで最大構成のカテゴリで分類。</div>
      </div>

      {/* 店舗別カテゴリ構成 */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <label className="abc-field"><span>並び替え</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="nonala">非アラカルト比率</option>
              <option value="enkai">宴会構成</option>
              <option value="nomihodai">飲み放題構成</option>
              <option value="tabehodai">食べ放題構成</option>
              <option value="lunch">ランチ構成</option>
              <option value="name">店名</option>
            </select>
          </label>
          <div className="hm-seg">
            <button className={view === "all" ? "on" : ""} onClick={() => setView("all")}>全体構成</button>
            <button className={view === "nonala" ? "on" : ""} onClick={() => setView("nonala")}>非アラカルト内訳</button>
          </div>
          <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
        </div>

        <div className="cm-list">
          {rows.map((s) => {
            const segs = segOf(s);
            return (
              <button key={s.name} className="cm-row" onClick={() => open(s.cd)} title={s.cd ? "360°ドロワーを開く" : undefined}>
                <span className="cm-nm">{s.ini ? "◆ " : ""}{nm(s.name)}<small>{s.type}・非アラカルト {s.nonAlaShare.toFixed(0)}%{yoyByName[s.name]?.salesYoY != null ? <> ・<b className={yoyCls(yoyByName[s.name]!.salesYoY!)} style={{ fontWeight: 700 }} title={yoyByName[s.name]!.partial ? `前年は${yoyByName[s.name]!.months}ヶ月のみ・共通月で比較` : "前年同期比・1〜11月"}>前年{yoyByName[s.name]!.salesYoY!.toFixed(0)}%{yoyByName[s.name]!.partial ? "*" : ""}</b></> : ""}</small></span>
                <span className="cm-stack">
                  {segs.map((g) => g.pct >= 0.4 && (
                    <i key={g.cat} className={`cm-seg ${CM_CAT_CLS[g.cat]}`} style={{ width: `${g.pct}%` }}
                      onMouseEnter={(e) => { e.stopPropagation(); const cy = catSalesYoy(s.name, g.cat as YoyCat); setTip({ x: e.clientX, y: e.clientY, lines: [`${nm(s.name)}｜${CM_CAT_JP[g.cat]}`, `構成 ${g.pct.toFixed(1)}%`, `売上 ${man(s.uriage[g.cat])}`, `原価率 ${s.uriage[g.cat] ? (s.cost[g.cat] / s.uriage[g.cat] * 100).toFixed(1) : "—"}%`, `前年比 ${cy != null ? cy.toFixed(0) + "%" : "—"}（${ABC_PREV_YEAR}年比）`] }); }}
                      onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))} onMouseLeave={() => setTip(null)}>
                      {g.pct >= 9 ? `${g.pct.toFixed(0)}%` : ""}
                    </i>
                  ))}
                </span>
                {s.cd && <Icon name="Maximize2" size={13} />}
              </button>
            );
          })}
        </div>
        <div className="tr-note">※ {ABC_PERIOD}の累計。<b>全体構成</b>＝5カテゴリの売上シェア（アラカルト含む）。<b>非アラカルト内訳</b>＝アラカルトを除き残り4カテゴリで100%再正規化（型の違いを強調）。<b>前年○%</b>＝総売上の前年同期比（{ABC_PREV_YEAR}年1〜11月比・部門別／丼込み）、カテゴリ別の前年比はセグメントにマウスオーバーで表示。クリックで店舗360°ドロワー。カテゴリはFW部門（ABC・丼込み）ベース。</div>
      </div>

      {tip && <div className="hm-tip" style={{ left: tip.x + 14, top: tip.y + 14 }}>{tip.lines.map((l, i) => <div key={i} className={i === 0 ? "hm-tip-h" : ""}>{l}</div>)}</div>}
    </div>
  );
}

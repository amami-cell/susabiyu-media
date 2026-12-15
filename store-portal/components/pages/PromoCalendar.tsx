"use client";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { FW_STORES, FW_STORE_BY_CD } from "@/lib/fwStores";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";
import { downloadCsv, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const norm = (s: string) => s.replace(/[\s　]/g, "");
type Camp = { id: string; name: string; start?: string; end?: string; stores?: string; status?: string };

const toM = (s?: string) => { if (!s) return null; const m = /^(\d{4})-(\d{2})/.exec(s); return m ? +m[1] * 12 + +m[2] : null; };
const mLabel = (idx: number) => { const y = Math.floor((idx - 1) / 12), mo = ((idx - 1) % 12) + 1; return { y, mo, label: `${String(y).slice(2)}/${String(mo).padStart(2, "0")}` }; };
const INI = FW_STORES.filter((s) => s.ini);

// 施策の対象店（イニシエート）を解決
function coverStores(spec?: string): string[] {
  if (!spec) return [];
  if (/全店|全社/.test(spec)) return INI.map((s) => s.cd);
  const q = norm(spec);
  return INI.filter((s) => norm(s.name).includes(q) || q.includes(norm(s.name))).map((s) => s.cd);
}

export default function PromoCalendar() {
  const campaigns = (useStore((s) => s.collections.campaigns) ?? []) as Camp[];
  const open = (cd: string) => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));

  const { cols, bars, minM } = useMemo(() => {
    const starts = campaigns.map((c) => toM(c.start)).filter((x): x is number => x != null);
    const ends = campaigns.map((c) => toM(c.end)).filter((x): x is number => x != null);
    if (!starts.length) return { cols: [] as number[], bars: [], minM: 0 };
    const mn = Math.min(...starts), mx = Math.max(...ends, ...starts);
    const cols: number[] = []; for (let m = mn; m <= mx; m++) cols.push(m);
    const bars = campaigns.map((c) => { const s = toM(c.start), e = toM(c.end) ?? s; return { c, s, e }; }).filter((b) => b.s != null);
    return { cols, bars, minM: mn };
  }, [campaigns]);

  // 店舗カバレッジ：実施中/計画の施策に当たっている店
  const { covered, blank } = useMemo(() => {
    const active = campaigns.filter((c) => c.status !== "終了");
    const cov = new Map<string, string[]>(); // cd -> campaign names
    for (const c of active) for (const cd of coverStores(c.stores)) { const a = cov.get(cd) ?? []; a.push(c.name); cov.set(cd, a); }
    const covered: { cd: string; name: string; camps: string[] }[] = [];
    const blank: { cd: string; name: string; yoy: number | null; decline: boolean }[] = [];
    for (const s of INI) {
      const c = cov.get(s.cd);
      if (c && c.length) covered.push({ cd: s.cd, name: s.name, camps: c });
      else { const snap = FW_SNAPSHOTS[s.cd]; const yoy = snap?.yoySales ?? null; blank.push({ cd: s.cd, name: s.name, yoy, decline: yoy != null && yoy < 100 }); }
    }
    blank.sort((a, b) => (a.yoy ?? 999) - (b.yoy ?? 999));
    return { covered, blank };
  }, [campaigns]);

  const exportCsv = () => {
    const head = ["区分", "店名", "施策/前年比"];
    const body = [
      ...covered.map((c) => ["販促あり", nm(c.name), c.camps.join("・")]),
      ...blank.map((b) => ["販促空白", nm(b.name), b.yoy != null ? `前年比${b.yoy.toFixed(0)}%` : "—"]),
    ];
    downloadCsv(`販促カレンダー_カバレッジ_${todayTag()}`, [head, ...body]);
  };

  const statusCls = (st?: string) => (st === "実施中" ? "run" : st === "終了" ? "end" : "plan");

  return (
    <div className="pg">
      <div className="page-head">
        <h2>販促カレンダー</h2>
        <span className="sp">全施策を時間軸で俯瞰し、販促が当たっていない「空白店」を検知。前年割れの空白店は優先的に施策を。</span>
      </div>

      {/* ガント */}
      <div className="card">
        <div className="cm-sum-h" style={{ marginBottom: 10 }}>🗓️ 施策タイムライン</div>
        {cols.length ? (
          <div className="pcal-scroll" tabIndex={0} role="group" aria-label="販促カレンダー（横スクロール）">
            <div className="pcal" style={{ gridTemplateColumns: `180px repeat(${cols.length}, minmax(44px, 1fr))` }}>
              <div className="pcal-corner" />
              {cols.map((m) => <div key={m} className="pcal-colh">{mLabel(m).label}</div>)}
              {bars.map((b) => (
                <div key={b.c.id} className="pcal-row" style={{ display: "contents" }}>
                  <div className="pcal-nm">{b.c.name}<small>{b.c.stores ?? "—"}</small></div>
                  {cols.map((m) => {
                    const inBar = b.s != null && m >= b.s && m <= (b.e ?? b.s);
                    const isStart = m === b.s;
                    return <div key={m} className="pcal-cell">{inBar && <span className={`pcal-bar ${statusCls(b.c.status)}`}>{isStart ? b.c.status ?? "" : ""}</span>}</div>;
                  })}
                </div>
              ))}
            </div>
          </div>
        ) : <div className="muted" style={{ fontSize: 12 }}>施策台帳に期間付きの施策がありません。</div>}
        <div className="tr-note">※ 施策台帳の期間を月単位で表示。バー＝実施期間（色＝実施中/計画/終了）。</div>
      </div>

      {/* カバレッジ＋空白検知 */}
      <div className="card">
        <div className="abc-toolbar" style={{ marginBottom: 10 }}>
          <div className="cm-sum-h">🎯 販促カバレッジ（イニシエート{INI.length}店）</div>
          <span className="exp-bar" style={{ marginLeft: "auto" }}><button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button></span>
        </div>
        <div className="pcal-cov">
          <div className="pcal-cov-col">
            <div className="pcal-cov-h"><span className="pcal-badge ok">販促あり {covered.length}店</span></div>
            {covered.map((c) => (
              <button key={c.cd} className="pcal-cov-row" onClick={() => open(c.cd)}>
                <span className="pcal-cov-nm">{nm(c.name)}</span>
                <span className="pcal-cov-sub">{c.camps.join("・")}</span>
              </button>
            ))}
            {!covered.length && <div className="muted" style={{ fontSize: 12, padding: 8 }}>該当なし</div>}
          </div>
          <div className="pcal-cov-col">
            <div className="pcal-cov-h"><span className="pcal-badge warn">販促空白 {blank.length}店</span><span className="pcal-cov-note">前年割れは優先</span></div>
            {blank.map((b) => (
              <button key={b.cd} className={`pcal-cov-row${b.decline ? " alert" : ""}`} onClick={() => open(b.cd)}>
                <span className="pcal-cov-nm">{b.decline && <span className="pcal-dot" />}{nm(b.name)}</span>
                <span className={`pcal-cov-v${b.decline ? " bad" : ""}`}>{b.yoy != null ? `前年比 ${b.yoy.toFixed(0)}%` : "—"}</span>
              </button>
            ))}
            {!blank.length && <div className="muted" style={{ fontSize: 12, padding: 8 }}>空白店はありません</div>}
          </div>
        </div>
        <div className="tr-note">※ 実施中・計画中の施策に当たっている店＝「販促あり」、当たっていない店＝「販促空白」。前年割れ（前年比100%未満）の空白店は赤点で強調。クリックで店舗360°ドロワー。「全店」対象の施策は全イニシエート店をカバー扱い。</div>
      </div>
    </div>
  );
}

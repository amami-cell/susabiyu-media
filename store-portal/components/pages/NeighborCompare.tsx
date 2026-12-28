"use client";
import { useMemo, useState } from "react";
import { ABC_STORES } from "@/lib/abcReal";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS, type FwSnapshot } from "@/lib/fwSnapshots";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

// 近隣比較：対象店（イニシエート）× 近隣店（FW全社ディレクトリから手動複数選択）を比較。
// データは FWオンデマンド収集（scripts/fw-collect.mjs → lib/fwSnapshots）を正とする。
// ※アプリ既存の ABC分析データ(abcReal) とは集計元/期間が異なり乖離があるため、本比較では
//   混在させず「収集スナップショット（fn28/fn214/fn27・期間集計）」で統一している。

const CATS: [string, string][] = [
  ["arakaruto", "アラカルト"],
  ["lunch", "ランチ・定食"],
  ["enkai", "宴会・コース"],
  ["tabehodai", "食べ放題"],
  ["nomihodai", "飲み放題"],
];
const BANDS: [keyof FwSnapshot["bands"], string][] = [
  ["lunch", "ランチ(10-14)"],
  ["idle", "アイドル(14-17)"],
  ["dinner", "ディナー(17-22)"],
  ["late", "深夜・早朝(22-10)"],
];
const DOW = ["月", "火", "水", "木", "金", "土", "日"];

// 近隣自動提案用のエリア辞書（店名に含まれる地名トークン）
const AREAS = ["歌舞伎町", "新宿", "梅田", "北新地", "難波", "心斎橋", "天満橋", "天満", "堂山", "お初", "曽根崎", "門真", "京橋", "京都", "烏丸", "河原町", "三条", "四条", "祇園", "神戸", "三宮", "元町", "横浜", "札幌", "名古屋", "福岡", "天神", "博多", "仙台", "広島", "ルクア", "ポルタ", "ジョイナス", "小松原", "東通"];
const norm = (s: string) => s.replace(/[\s　]/g, "");
const CD_BY_NORM: Record<string, string> = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s.cd]));
const cdOf = (name: string) => CD_BY_NORM[norm(name)];
const snapOf = (name: string, cd?: string): FwSnapshot | null => {
  const c = cd || cdOf(name);
  const s = c ? FW_SNAPSHOTS[c] : null;
  return s && s.salesPretax > 0 ? s : null;
};

const man = (v: number) => "¥" + Math.round(v).toLocaleString();
const yoyColor = (v: number | null) => (v == null ? undefined : v >= 100 ? "var(--ok)" : "var(--crit)");
// 最良値のマーカー／セルclass（◎＝その指標で最良。原価率は最小が最良）
const bmark = (key: string, bestKey: string | null) => (bestKey && key === bestKey ? "◎ " : "");
const cls = (c: { key: string; isTarget: boolean }, bestKey: string | null) =>
  (c.isTarget ? "cur" : "") + (bestKey && c.key === bestKey ? " np-best" : "");

type Col = { key: string; name: string; isTarget: boolean; s: FwSnapshot | null };
type SortKey = "none" | "salesPretax" | "costRate" | "kyaku" | "kyakutanka";

export default function NeighborCompare() {
  // 媒体クーポン等から引き継いだ注目店舗を対象店の初期値にする
  const [target, setTarget] = useState(() => {
    const f = useStore.getState().takeFocusStore();
    return f && ABC_STORES.includes(f) ? f : (ABC_STORES[0] ?? "");
  });
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [iniOnly, setIniOnly] = useState(false);
  const [gotOnly, setGotOnly] = useState(false);     // 収集済のみ表示
  const [nSort, setNSort] = useState<SortKey>("none"); // 近隣店の並べ替え
  const [suggestBasis, setSuggestBasis] = useState(""); // 自動提案の根拠表示

  const list = useMemo(() => {
    const kw = norm(q);
    return FW_STORES.filter((s) => {
      if (iniOnly && !s.ini) return false;
      if (gotOnly && !snapOf(s.name, s.cd)) return false;
      if (kw && !norm(s.name).includes(kw)) return false;
      return true;
    });
  }, [q, iniOnly, gotOnly]);

  const toggle = (cd: string) =>
    setPicked((p) => (p.includes(cd) ? p.filter((x) => x !== cd) : [...p, cd]));

  const columns = useMemo(() => {
    const cols: Col[] = [];
    cols.push({ key: "T", name: target, isTarget: true, s: snapOf(target) });
    const neigh: Col[] = [];
    for (const cd of picked) {
      const st = FW_STORES.find((x) => x.cd === cd);
      if (!st) continue;
      neigh.push({ key: cd, name: st.name, isTarget: false, s: snapOf(st.name, cd) });
    }
    if (nSort !== "none") {
      const asc = nSort === "costRate"; // 原価率は低い順が良い
      neigh.sort((a, b) => {
        const av = a.s ? (a.s[nSort] as number) : (asc ? Infinity : -Infinity);
        const bv = b.s ? (b.s[nSort] as number) : (asc ? Infinity : -Infinity);
        return asc ? av - bv : bv - av;
      });
    }
    return [...cols, ...neigh];
  }, [target, picked, nSort]);

  // 各指標の最良列（総売上/客数/客単価/YoYは最大、原価率は最小）をハイライト用に算出
  const best = useMemo(() => {
    const dataCols = columns.filter((c) => c.s);
    const pickBest = (get: (s: FwSnapshot) => number | null, mode: "max" | "min") => {
      const vals = dataCols.map((c) => ({ k: c.key, v: get(c.s as FwSnapshot) }))
        .filter((x) => x.v != null && Number.isFinite(x.v as number)) as { k: string; v: number }[];
      if (vals.length < 2) return null;
      return vals.reduce((a, b) => (mode === "min" ? (b.v < a.v ? b : a) : (b.v > a.v ? b : a))).k;
    };
    return {
      salesPretax: pickBest((s) => s.salesPretax, "max"),
      costRate: pickBest((s) => s.costRate, "min"),
      kyaku: pickBest((s) => s.kyaku, "max"),
      kyakutanka: pickBest((s) => s.kyakutanka, "max"),
      yoyKyaku: pickBest((s) => s.yoyKyaku, "max"),
      yoySales: pickBest((s) => s.yoySales, "max"),
    };
  }, [columns]);

  const withData = columns.filter((c) => c.s);
  const missing = columns.length - withData.length;
  const snapCols = columns.filter((c) => c.s);
  const collectedCount = Object.values(FW_SNAPSHOTS).filter((s) => s.salesPretax > 0).length;
  const period = snapCols[0]?.s?.period ?? "2026/01/01〜2026/10/31";
  // 収集状況：最終収集日・未収集店・収集コマンドのコピー
  const missingStores = FW_STORES.filter((s) => !(s.cd in FW_SNAPSHOTS));       // スナップショット自体が無い＝真の未収集
  const zeroSales = Object.values(FW_SNAPSHOTS).filter((s) => s.salesPretax === 0).length; // 収集済だが売上0（休業/未稼働）
  const latestCollected = Object.values(FW_SNAPSHOTS).map((s) => s.collectedAt).filter(Boolean).sort().pop()?.slice(0, 10) ?? "—";
  const [copied, setCopied] = useState("");
  const copyCmd = (cds: string[], label: string) => {
    if (!cds.length) return;
    const cmd = `PW_MODULE=/opt/node-tools/node_modules/playwright FWID=<ID> FWPW=<PW> node scripts/fw-collect.mjs --cds ${cds.join(",")} --from 2026/01/01 --to 2026/10/31`;
    try { navigator.clipboard?.writeText(cmd); } catch { /* 非対応環境 */ }
    setCopied(label); setTimeout(() => setCopied(""), 2500);
  };

  const pct = (v: number, tot: number) => (tot > 0 ? (v / tot) * 100 : 0);

  // 近隣自動提案：対象店のエリア（店名の地名）が一致する収集済店を優先し、客単価の近い順に最大6店
  const suggest = () => {
    const tcd = cdOf(target);
    const tkt = (tcd ? FW_SNAPSHOTS[tcd]?.kyakutanka : 0) ?? 0;
    const toks = AREAS.filter((a) => norm(target).includes(norm(a)));
    const scored = FW_STORES
      .filter((s) => s.cd !== tcd && !!snapOf(s.name, s.cd))
      .map((s) => ({
        cd: s.cd,
        area: toks.some((t) => norm(s.name).includes(norm(t))) ? 1 : 0,
        ktDiff: tkt ? Math.abs((FW_SNAPSHOTS[s.cd]?.kyakutanka ?? 0) - tkt) : 1e9,
      }))
      .sort((a, b) => b.area - a.area || a.ktDiff - b.ktDiff);
    const hasArea = scored.slice(0, 6).some((x) => x.area === 1);
    setPicked(scored.slice(0, 6).map((x) => x.cd));
    setSuggestBasis(
      hasArea ? `同エリア（${toks.join("・")}）＋客単価が近い収集済店`
      : toks.length ? `同エリア（${toks.join("・")}）の収集済店が無いため、客単価が近い収集済店`
      : "客単価が近い収集済店（店名に地名なし）"
    );
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>近隣比較（対象店 × 近隣店）</h2>
        <span className="sp">
          FW収集データ（{period}・税抜/税込） · 対象＝イニシエート{ABC_STORES.length}店 · 近隣＝FW全社{FW_STORES.length}店 · 収集済{collectedCount}店
        </span>
      </div>

      {/* 選択ツールバー */}
      <div className="card abc-toolbar" style={{ flexWrap: "wrap", gap: 16 }}>
        <label className="abc-field">
          <span>対象店（イニシエート）</span>
          <select value={target} onChange={(e) => { setTarget(e.target.value); setSuggestBasis(""); }}>
            {ABC_STORES.map((n) => (
              <option key={n} value={n}>{n}{snapOf(n) ? "" : "（未収集）"}</option>
            ))}
          </select>
        </label>
        <Store360Button cd={cdOf(target)} />
        <span className="abc-hint">近隣店を下から<b>複数チェック</b>（グループ会社を含むFW全社）</span>
      </div>

      {/* 近隣店ピッカー */}
      <div className="card abc-detail">
        <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span><span className="emoji">🏙️</span>近隣店を選ぶ（FW全社ディレクトリ）</span>
          <button className="np-suggest" onClick={suggest}>✨近隣を自動提案</button>
          <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>選択中 <b style={{ color: "var(--fg)" }}>{picked.length}</b> 店</span>
          {picked.length > 0 && <button className="np-clear" onClick={() => { setPicked([]); setSuggestBasis(""); }}>クリア</button>}
          {suggestBasis && <span className="muted" style={{ fontWeight: 400, fontSize: 11.5, flexBasis: "100%" }}>自動提案：{suggestBasis}</span>}
        </h3>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="店名で検索（例：八銭／さざえ／小松原）"
            style={{ flex: "1 1 260px", padding: "7px 10px", border: "1px solid var(--line,#d9dee6)", borderRadius: 8, fontSize: 13 }}
          />
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
            <input type="checkbox" checked={iniOnly} onChange={(e) => setIniOnly(e.target.checked)} />
            イニシエートのみ
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
            <input type="checkbox" checked={gotOnly} onChange={(e) => setGotOnly(e.target.checked)} />
            収集済のみ
          </label>
          <span style={{ fontSize: 12, color: "var(--muted,#64748b)" }}>{list.length}店</span>
        </div>
        <div className="np-grid">
          {list.map((s) => {
            const on = picked.includes(s.cd);
            const got = !!snapOf(s.name, s.cd);
            return (
              <label key={s.cd} className={`np-item${on ? " on" : ""}`} title={s.cd}>
                <input type="checkbox" checked={on} onChange={() => toggle(s.cd)} />
                <span className="np-name">{s.name}</span>
                {s.ini && <span className="np-badge ini">INI</span>}
                {got ? (
                  <span className="np-badge" style={{ background: "var(--ok-bg)", color: "var(--ok)" }}>収集済</span>
                ) : (
                  <span className="np-badge miss">未取得</span>
                )}
              </label>
            );
          })}
        </div>
        <div className="np-collect">
          <span className="np-collect-stat">
            <b>収集状況</b>：実データ {collectedCount}／{FW_STORES.length}店（うち売上0 {zeroSales}店＝休業等）· 未収集 <b style={{ color: missingStores.length ? "var(--warn)" : "var(--ok)" }}>{missingStores.length}</b>店 · 最終収集 {latestCollected}
          </span>
          <button className="np-copy" disabled={!picked.length} onClick={() => copyCmd(picked, "sel")}>
            {copied === "sel" ? "✓ コピー済" : "選択店の収集コマンドをコピー"}
          </button>
          <button className="np-copy" disabled={!missingStores.length} onClick={() => copyCmd(missingStores.map((s) => s.cd), "miss")}>
            {copied === "miss" ? "✓ コピー済" : missingStores.length ? `未収集${missingStores.length}店の収集コマンドをコピー` : "未収集なし"}
          </button>
        </div>
        <div className="abc-note">
          ※ 近隣候補は<b>FWから取得できる全社店舗（グループ会社含む{FW_STORES.length}店）</b>。
          「収集済」＝FWオンデマンド収集済み。「未取得」＝未収集。上の<b>コピー</b>で収集コマンドが作れます
          （ターミナルで FWID/FWPW を実値に替えて実行→再読込で反映。店単位チェックポイント保存で途中失敗にも強い）。
        </div>
      </div>

      {/* 比較マトリクス */}
      <div className="card abc-detail">
        <h3 style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <span><span className="emoji">⚖️</span>比較マトリクス（{period}）</span>
          <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>
            対象＋近隣 {columns.length}店{missing > 0 ? `（うち${missing}店は未収集）` : ""}・◎＝各指標の最良
          </span>
          <label className="abc-field" style={{ marginLeft: "auto", fontWeight: 400 }}>
            <span>近隣を並べ替え</span>
            <select value={nSort} onChange={(e) => setNSort(e.target.value as SortKey)}>
              <option value="none">選択順</option>
              <option value="salesPretax">総売上↓</option>
              <option value="costRate">原価率↑(低い順)</option>
              <option value="kyaku">客数↓</option>
              <option value="kyakutanka">客単価↓</option>
            </select>
          </label>
          <span className="exp-bar" style={{ marginLeft: 0 }}>
            <button className="exp-btn" onClick={() => {
              const l = (label: string, get: (s: FwSnapshot) => number | null) => [label, ...columns.map((c) => (c.s ? (get(c.s) ?? "") : ""))];
              const data = [
                ["指標", ...columns.map((c) => c.name + (c.isTarget ? "(対象)" : ""))],
                l("総売上(税抜)", (s) => s.salesPretax), l("原価率%", (s) => s.costRate),
                l("客数", (s) => s.kyaku), l("客単価(税込)", (s) => s.kyakutanka),
                l("前年比客数%", (s) => s.yoyKyaku), l("前年比売上%", (s) => s.yoySales),
                ...CATS.map(([k, label]) => [label + "構成比%", ...columns.map((c) => (c.s && c.s.byCat ? pct(c.s.byCat[k] ?? 0, c.s.salesPretax).toFixed(1) : ""))]),
              ];
              downloadCsv(`近隣比較_${target}_${todayTag()}`, data);
            }}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </h3>
        <div className="np-scrollhint" aria-hidden="true"><span className="ar">⇄</span>横にスワイプで全店を表示（指標は固定）</div>
        <div className="tbl-wrap">
          <table className="abc-table np-matrix">
            <thead>
              <tr>
                <th className="rowh">指標</th>
                {columns.map((c) => (
                  <th key={c.key} className={c.isTarget ? "cur" : ""}>
                    {c.name}{c.isTarget && <span className="np-badge tgt">対象</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr><td className="rowh">総売上（税抜）</td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.salesPretax)}>{c.s ? bmark(c.key, best.salesPretax) + man(c.s.salesPretax) : "—"}</td>)}
              </tr>
              <tr><td className="rowh">原価率</td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.costRate)}>{c.s ? bmark(c.key, best.costRate) + c.s.costRate.toFixed(1) + "%" : "—"}</td>)}
              </tr>
              <tr className="sub"><td className="rowh">客数</td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.kyaku)}>{c.s ? bmark(c.key, best.kyaku) + c.s.kyaku.toLocaleString() : "—"}</td>)}
              </tr>
              <tr className="sub"><td className="rowh">客単価<span className="unit">（税込）</span></td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.kyakutanka)}>{c.s ? bmark(c.key, best.kyakutanka) + "¥" + c.s.kyakutanka.toLocaleString() : "—"}</td>)}
              </tr>
              <tr className="sub"><td className="rowh">前年比 客数<span className="unit">（YoY）</span></td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.yoyKyaku)} style={{ color: c.s ? yoyColor(c.s.yoyKyaku) : undefined, fontWeight: 700 }}>{c.s && c.s.yoyKyaku != null ? bmark(c.key, best.yoyKyaku) + c.s.yoyKyaku.toFixed(1) + "%" : "—"}</td>)}
              </tr>
              <tr className="sub"><td className="rowh">前年比 売上<span className="unit">（YoY）</span></td>
                {columns.map((c) => <td key={c.key} className={cls(c, best.yoySales)} style={{ color: c.s ? yoyColor(c.s.yoySales) : undefined, fontWeight: 700 }}>{c.s && c.s.yoySales != null ? bmark(c.key, best.yoySales) + c.s.yoySales.toFixed(1) + "%" : "—"}</td>)}
              </tr>
              {CATS.map(([k, label]) => (
                <tr key={k}><td className="rowh">{label}<span className="unit">（構成比）</span></td>
                  {columns.map((c) => {
                    const p = c.s && c.s.byCat ? pct(c.s.byCat[k] ?? 0, c.s.salesPretax) : null;
                    return <td key={c.key} className={c.isTarget ? "cur" : ""}>{p == null ? "—" : p.toFixed(1) + "%"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="abc-note">
          ※ 全てFWオンデマンド収集（ABC fn28＝総売上/原価率・税抜／日報 fn214＝客数/客単価/前年・税込／時間帯 fn27）。
          業態構成比は<b>FWに部門が設定された店舗のみ</b>（グループ会社は部門未設定が多く「—」）。「—」は未収集。
        </div>
      </div>

      {/* 時間帯構成 */}
      {snapCols.length > 0 && (
        <div className="card abc-detail">
          <h3><span className="emoji">🕒</span>時間帯構成（客数比・{period}）</h3>
          <div className="tbl-wrap">
            <table className="abc-table np-matrix">
              <thead>
                <tr><th className="rowh">時間帯</th>{snapCols.map((c) => <th key={c.key} className={c.isTarget ? "cur" : ""}>{c.name}</th>)}</tr>
              </thead>
              <tbody>
                {BANDS.map(([bk, label]) => (
                  <tr key={bk} className="sub"><td className="rowh">{label}</td>
                    {snapCols.map((c) => {
                      const b = c.s!.bands; const tot = b.lunch + b.idle + b.dinner + b.late;
                      return <td key={c.key} className={c.isTarget ? "cur" : ""}>{tot > 0 ? pct(b[bk], tot).toFixed(1) + "%" : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 時刻別客数(fn27)を4区分に集約した構成比。ディナー偏重／昼稼働の有無が店ごとに読み取れる。</div>
        </div>
      )}

      {/* 曜日別構成 */}
      {snapCols.length > 0 && (
        <div className="card abc-detail">
          <h3><span className="emoji">📅</span>曜日別構成（客数比・{period}）</h3>
          <div className="tbl-wrap">
            <table className="abc-table np-matrix">
              <thead>
                <tr><th className="rowh">曜日</th>{snapCols.map((c) => <th key={c.key} className={c.isTarget ? "cur" : ""}>{c.name}</th>)}</tr>
              </thead>
              <tbody>
                {DOW.map((w) => (
                  <tr key={w} className="sub">
                    <td className="rowh" style={{ color: w === "土" || w === "日" ? "var(--crit)" : undefined }}>{w}</td>
                    {snapCols.map((c) => {
                      const dw = c.s!.dow; const tot = Object.values(dw).reduce((a, b) => a + b, 0);
                      return <td key={c.key} className={c.isTarget ? "cur" : ""}>{tot > 0 ? pct(dw[w] ?? 0, tot).toFixed(1) + "%" : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 日報(fn214)の日別客数を曜日で集約した構成比。土日比率の高低・平日の谷が店ごとに読み取れる。</div>
        </div>
      )}

      {/* お通し・飲み放題・売れ筋 */}
      {snapCols.length > 0 && (
        <div className="card abc-detail">
          <h3><span className="emoji">🍶</span>お通し・飲み放題・売れ筋（{period}）</h3>
          <div className="tbl-wrap">
            <table className="abc-table np-matrix">
              <thead>
                <tr>
                  <th className="rowh">店舗</th><th>お通し（点）</th><th>飲み放題（点）</th>
                  <th className="rowh" style={{ textAlign: "left" }}>売れ筋トップ5（売上）</th>
                </tr>
              </thead>
              <tbody>
                {snapCols.map((c) => (
                  <tr key={c.key}>
                    <td className="rowh">{c.name}</td>
                    <td>{c.s!.otoshi.toLocaleString()}</td>
                    <td>{c.s!.nomi.toLocaleString()}</td>
                    <td className="rowh" style={{ textAlign: "left", fontWeight: 400, whiteSpace: "normal" }}>
                      {c.s!.top.slice(0, 5).map((t) => t.nm).join(" / ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ お通し・飲み放題は商品名から判定した期間の販売点数、売れ筋は税抜売上の上位。</div>
        </div>
      )}
    </div>
  );
}

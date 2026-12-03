"use client";
import { useMemo, useState } from "react";
import { ABC_REAL, ABC_STORES, ABC_PERIOD } from "@/lib/abcReal";
import { FW_STORES } from "@/lib/fwStores";
import { FW_SNAPSHOTS } from "@/lib/fwSnapshots";

// 近隣比較：対象店（イニシエート・アプリ内に詳細あり）＋ 近隣店（FW全社ディレクトリから手動複数選択）を
// サイドバイサイドで比較。データは2系統：
//  - イニシエート：アプリ取込済みのABC実データ（業態構成まで）
//  - グループ会社：scripts/fw-collect.mjs のオンデマンド収集スナップショット（総売上・原価率・お通し/飲放・売れ筋）
// 未収集の店は「未取得」。収集すれば比較に反映される。

const CATS: [string, string][] = [
  ["arakaruto", "アラカルト"],
  ["lunch", "ランチ・定食"],
  ["enkai", "宴会・コース"],
  ["tabehodai", "食べ放題"],
  ["nomihodai", "飲み放題"],
];

const norm = (s: string) => s.replace(/[\s　]/g, "");
const ABC_BY_NORM: Record<string, string> = Object.fromEntries(ABC_STORES.map((n) => [norm(n), n]));

type Metrics = {
  source: "ini" | "snap";
  sales: number;
  rate: number;
  byCat: Record<string, number> | null;
  otoshi?: number;
  nomi?: number;
  top?: { nm: string; q: number; sales: number }[];
};

// イニシエート（ABC実データ）の指標
function metricsFromAbc(abcName: string): Metrics | null {
  const sy = ABC_REAL[abcName];
  if (!sy) return null;
  let sales = 0,
    cost = 0;
  const byCat: Record<string, number> = {};
  for (const [k] of CATS) {
    let cs = 0;
    for (const r of sy[k] ?? []) {
      cs += r.uriage;
      cost += r.uriage * (r.genkaritsu / 100);
    }
    byCat[k] = cs;
    sales += cs;
  }
  return { source: "ini", sales, rate: sales > 0 ? Math.round((cost / sales) * 1000) / 10 : 0, byCat };
}

// 店舗(名前+cd)の指標を解決：イニシエート優先→収集スナップショット
function resolveMetrics(name: string, cd?: string): Metrics | null {
  const abcName = ABC_BY_NORM[norm(name)];
  if (abcName) return metricsFromAbc(abcName);
  if (cd) {
    const s = FW_SNAPSHOTS[cd];
    if (s && s.salesPretax > 0)
      return { source: "snap", sales: s.salesPretax, rate: s.costRate, byCat: s.byCat, otoshi: s.otoshi, nomi: s.nomi, top: s.top };
  }
  return null;
}

// 取得済みか（イニシエート or 収集スナップショット有）
function hasData(name: string, cd: string): boolean {
  if (ABC_BY_NORM[norm(name)]) return true;
  const s = FW_SNAPSHOTS[cd];
  return !!(s && s.salesPretax > 0);
}

const man = (v: number) => "¥" + Math.round(v / 1e4).toLocaleString() + "万";

export default function NeighborCompare() {
  const [target, setTarget] = useState(ABC_STORES[0] ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [iniOnly, setIniOnly] = useState(false);

  const list = useMemo(() => {
    const kw = norm(q);
    return FW_STORES.filter((s) => {
      if (iniOnly && !s.ini) return false;
      if (kw && !norm(s.name).includes(kw)) return false;
      return true;
    });
  }, [q, iniOnly]);

  const toggle = (cd: string) =>
    setPicked((p) => (p.includes(cd) ? p.filter((x) => x !== cd) : [...p, cd]));

  const columns = useMemo(() => {
    const cols: { key: string; name: string; ini: boolean; m: Metrics | null; isTarget: boolean }[] = [];
    cols.push({ key: "T:" + target, name: target, ini: true, m: resolveMetrics(target), isTarget: true });
    for (const cd of picked) {
      const s = FW_STORES.find((x) => x.cd === cd);
      if (!s) continue;
      cols.push({ key: cd, name: s.name, ini: s.ini, m: resolveMetrics(s.name, cd), isTarget: false });
    }
    return cols;
  }, [target, picked]);

  const snapCols = columns.filter((c) => c.m?.source === "snap" && c.m.top);
  const missing = columns.filter((c) => !c.m).length;
  const collectedCount = Object.values(FW_SNAPSHOTS).filter((s) => s.salesPretax > 0).length;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>近隣比較（対象店 × 近隣店）</h2>
        <span className="sp">
          {ABC_PERIOD} · 対象＝イニシエート{ABC_STORES.length}店 · 近隣＝FW全社{FW_STORES.length}店から手動選択 · 収集済{collectedCount}店
        </span>
      </div>

      {/* 選択ツールバー */}
      <div className="card abc-toolbar" style={{ flexWrap: "wrap", gap: 16 }}>
        <label className="abc-field">
          <span>対象店（イニシエート）</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {ABC_STORES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <span className="abc-hint">
          近隣店を下から<b>複数チェック</b>（グループ会社を含むFW全社が対象）。選択中 <b>{picked.length}</b> 店
          {picked.length > 0 && (
            <button className="np-clear" onClick={() => setPicked([])} style={{ marginLeft: 8 }}>クリア</button>
          )}
        </span>
      </div>

      {/* 近隣店ピッカー */}
      <div className="card abc-detail">
        <h3><span className="emoji">🏙️</span>近隣店を選ぶ（FW全社ディレクトリ）</h3>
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
          <span style={{ fontSize: 12, color: "var(--muted,#64748b)" }}>{list.length}店</span>
        </div>
        <div className="np-grid">
          {list.map((s) => {
            const on = picked.includes(s.cd);
            const got = hasData(s.name, s.cd);
            return (
              <label key={s.cd} className={`np-item${on ? " on" : ""}`} title={s.cd}>
                <input type="checkbox" checked={on} onChange={() => toggle(s.cd)} />
                <span className="np-name">{s.name}</span>
                {s.ini && <span className="np-badge ini">INI</span>}
                {!s.ini && got && <span className="np-badge" style={{ background: "var(--ok-bg)", color: "var(--ok)" }}>収集済</span>}
                {!got && <span className="np-badge miss">未取得</span>}
              </label>
            );
          })}
        </div>
        <div className="abc-note">
          ※ 近隣候補は<b>FWから取得できる全社店舗（グループ会社含む{FW_STORES.length}店）</b>。
          「INI」＝イニシエート（アプリ内に詳細データあり）、「収集済」＝FWオンデマンド収集済み、
          「未取得」＝未収集（<code>scripts/fw-collect.mjs --cds &lt;tenpoCd&gt;</code>で収集すると反映）。
        </div>
      </div>

      {/* 比較マトリクス */}
      <div className="card abc-detail">
        <h3>
          <span className="emoji">⚖️</span>比較マトリクス（{ABC_PERIOD}・税抜）
          <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>
            対象＋近隣 {columns.length}店{missing > 0 ? `（うち${missing}店はデータ未取得）` : ""}
          </span>
        </h3>
        <div className="tbl-wrap">
          <table className="abc-table np-matrix">
            <thead>
              <tr>
                <th className="rowh">指標</th>
                {columns.map((c) => (
                  <th key={c.key} className={c.isTarget ? "cur" : ""}>
                    {c.name}
                    {c.isTarget && <span className="np-badge tgt">対象</span>}
                    {c.m?.source === "snap" && <span className="np-badge" style={{ background: "var(--ok-bg)", color: "var(--ok)" }}>収集</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="rowh">総売上（税抜）</td>
                {columns.map((c) => (
                  <td key={c.key} className={c.isTarget ? "cur" : ""}>{c.m ? man(c.m.sales) : "—"}</td>
                ))}
              </tr>
              <tr>
                <td className="rowh">原価率</td>
                {columns.map((c) => (
                  <td key={c.key} className={c.isTarget ? "cur" : ""}>{c.m ? c.m.rate.toFixed(1) + "%" : "—"}</td>
                ))}
              </tr>
              {CATS.map(([k, label]) => (
                <tr key={k} className="sub">
                  <td className="rowh">{label}<span className="unit">（構成比）</span></td>
                  {columns.map((c) => {
                    const pct = c.m && c.m.byCat && c.m.sales > 0 ? (c.m.byCat[k] / c.m.sales) * 100 : null;
                    return (
                      <td key={c.key} className={c.isTarget ? "cur" : ""}>{pct == null ? "—" : pct.toFixed(1) + "%"}</td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="abc-note">
          ※ 総売上・原価率はFW「ABC分析」実データ（{ABC_PERIOD}・税抜）。業態構成比は<b>FWに部門が設定された店舗のみ</b>
          （グループ会社は部門未設定が多く「—」）。「—」はアプリに未取込の店舗。
        </div>
      </div>

      {/* お通し・飲み放題・売れ筋（収集店） */}
      {snapCols.length > 0 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🍶</span>お通し・飲み放題・売れ筋（収集店・{ABC_PERIOD}）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>部門非依存の実数</span>
          </h3>
          <div className="tbl-wrap">
            <table className="abc-table np-matrix">
              <thead>
                <tr>
                  <th className="rowh">店舗</th>
                  <th>お通し（点）</th>
                  <th>飲み放題（点）</th>
                  <th className="rowh" style={{ textAlign: "left" }}>売れ筋トップ5（売上）</th>
                </tr>
              </thead>
              <tbody>
                {snapCols.map((c) => (
                  <tr key={c.key}>
                    <td className="rowh">{c.name}</td>
                    <td>{(c.m!.otoshi ?? 0).toLocaleString()}</td>
                    <td>{(c.m!.nomi ?? 0).toLocaleString()}</td>
                    <td className="rowh" style={{ textAlign: "left", fontWeight: 400, whiteSpace: "normal" }}>
                      {(c.m!.top ?? []).slice(0, 5).map((t) => t.nm).join(" / ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="abc-note">
            ※ お通し・飲み放題は商品名から判定した期間の販売点数、売れ筋は税抜売上の上位。部門設定が無くても算出できる指標。
            <b>時間帯構成・曜日・客数/前年(YoY)・客単価内訳</b>は日報系(fn214)/時間帯(fn27)の収集で追加予定。
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { ABC_REAL, ABC_STORES, ABC_PERIOD } from "@/lib/abcReal";
import { FW_STORES } from "@/lib/fwStores";

// 近隣比較：対象店（イニシエート・アプリ内に詳細あり）＋ 近隣店（FW全社ディレクトリから手動複数選択）を
// サイドバイサイドで比較する。現状はアプリに取り込み済みのABC実データ（イニシエート）で比較。
// FW全社の任意店（グループ会社）はデータ未取得のため「未取得」表示＝オンデマンド収集(Phase2)で解消。

const CATS: [string, string][] = [
  ["arakaruto", "アラカルト"],
  ["lunch", "ランチ・定食"],
  ["enkai", "宴会・コース"],
  ["tabehodai", "食べ放題"],
  ["nomihodai", "飲み放題"],
];

const norm = (s: string) => s.replace(/[\s　]/g, "");
// FWディレクトリ名 → ABC実データのキー（店名）を正規化マッチで解決
const ABC_BY_NORM: Record<string, string> = Object.fromEntries(ABC_STORES.map((n) => [norm(n), n]));

type Metrics = { sales: number; rate: number; byCat: Record<string, number> };

function metricsFor(abcName: string | null): Metrics | null {
  if (!abcName) return null;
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
  return { sales, rate: sales > 0 ? Math.round((cost / sales) * 1000) / 10 : 0, byCat };
}

const yen = (v: number) => "¥" + Math.round(v).toLocaleString();
const man = (v: number) => "¥" + (Math.round(v / 1e4)).toLocaleString() + "万";

export default function NeighborCompare() {
  const [target, setTarget] = useState(ABC_STORES[0] ?? "");
  const [picked, setPicked] = useState<string[]>([]); // FWディレクトリの cd 配列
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

  // 比較対象＝対象店（イニシエート名）＋ 選択した近隣店（FWディレクトリ）
  const columns = useMemo(() => {
    const cols: { key: string; name: string; ini: boolean; m: Metrics | null; isTarget: boolean }[] = [];
    cols.push({ key: "T:" + target, name: target, ini: true, m: metricsFor(target), isTarget: true });
    for (const cd of picked) {
      const s = FW_STORES.find((x) => x.cd === cd);
      if (!s) continue;
      const abcName = ABC_BY_NORM[norm(s.name)] ?? null;
      cols.push({ key: cd, name: s.name, ini: s.ini, m: metricsFor(abcName), isTarget: false });
    }
    return cols;
  }, [target, picked]);

  const haveData = columns.filter((c) => c.m).length;
  const missing = columns.length - haveData;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>近隣比較（対象店 × 近隣店）</h2>
        <span className="sp">
          {ABC_PERIOD} · 対象＝イニシエート{ABC_STORES.length}店 · 近隣＝FW全社{FW_STORES.length}店から手動選択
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
            <button className="np-clear" onClick={() => setPicked([])} style={{ marginLeft: 8 }}>
              クリア
            </button>
          )}
        </span>
      </div>

      {/* 近隣店ピッカー（手動複数チェック） */}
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
            const hasData = !!ABC_BY_NORM[norm(s.name)];
            return (
              <label key={s.cd} className={`np-item${on ? " on" : ""}`} title={s.cd}>
                <input type="checkbox" checked={on} onChange={() => toggle(s.cd)} />
                <span className="np-name">{s.name}</span>
                {s.ini && <span className="np-badge ini">INI</span>}
                {!hasData && <span className="np-badge miss">未取得</span>}
              </label>
            );
          })}
        </div>
        <div className="abc-note">
          ※ 近隣候補は<b>FWから取得できる全社店舗（グループ会社含む{FW_STORES.length}店）</b>。
          「INI」＝イニシエート（アプリ内に詳細データあり）。「未取得」＝アプリに未取込＝下の比較では空欄。
          未取得店は<b>FWオンデマンド収集（Phase2）</b>で解消予定。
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
                    const pct = c.m && c.m.sales > 0 ? (c.m.byCat[k] / c.m.sales) * 100 : null;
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
          ※ 総売上・原価率・業態構成比はFW「ABC分析」実データ（{ABC_PERIOD}・税抜・販売点数ベース）から算出。
          「—」はアプリに未取込の店舗。<b>時間帯構成・曜日ヒートマップ・お通し／飲放件数・売れ筋・YoY影響・客単価内訳</b>は、
          FWオンデマンド収集（Phase2）で選択店ぶんを取得後に追加表示します。
        </div>
      </div>
    </div>
  );
}

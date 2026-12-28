"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  CATEGORIES,
  METRIC_LABELS,
  getStoreYear,
  fmtMetric,
  summarizeYear,
  type MetricKey,
} from "@/lib/abcData";
import { ABC_STORES, ABC_PERIOD, ABC_MONTHS_WITH_DATA, ABC_PERIOD_LABELS } from "@/lib/abcReal";
import { hasPrev, prevMonth, yoyPct, ABC_PREV_YEAR } from "@/lib/abcPrev";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "@/components/Icon";
import AbcTrendChart, { type TrendCat } from "@/components/AbcTrendChart";
import AbcCostRateChart from "@/components/AbcCostRateChart";
import AbcStoreCompare from "@/components/AbcStoreCompare";
import AbcScatter from "@/components/AbcScatter";
import AbcHeatmap from "@/components/AbcHeatmap";
import AbcHeatmapCorrected from "@/components/AbcHeatmapCorrected";
import AbcNomiTest from "@/components/AbcNomiTest";

// 業態別の固定配色（dataviz検証済みカテゴリパレット・固定順）
const CAT_COLORS: Record<string, string> = {
  arakaruto: "#257de0", // blue
  lunch: "#f47230",     // orange
  enkai: "#00b894",     // aqua
  tabehodai: "#f2a600", // yellow
  nomihodai: "#ee7fac", // magenta
};

const YEAR = 2026;
const CURRENT_MONTH = ABC_MONTHS_WITH_DATA; // 実データの最終月（2026年10月）

export default function AbcAnalysis() {
  // イニシエート実データのある店舗を優先。無ければアプリ内の店舗一覧にフォールバック。
  const stores = useStore((s) => s.collections.stores) ?? [];
  const storeNames = ABC_STORES.length ? ABC_STORES : (stores.length ? stores.map((s) => s.name) : []);

  // 他ページ（媒体クーポン等）から引き継いだ注目店舗があれば初期選択にする
  const [store, setStore] = useState(() => {
    const f = useStore.getState().takeFocusStore();
    return f && storeNames.includes(f) ? f : storeNames[0];
  });
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [activeCat, setActiveCat] = useState(CATEGORIES[0].key);
  // 期間（開始月〜終了月）：明細テーブルと合計/平均の集計範囲（既定＝全期間）
  const [fromM, setFromM] = useState(1);
  const [toM, setToM] = useState(ABC_MONTHS_WITH_DATA);
  const lo = Math.min(fromM, toM), hi = Math.max(fromM, toM);

  const year = useMemo(() => getStoreYear(store, YEAR), [store]);
  const mi = month - 1;

  const cat = CATEGORIES.find((c) => c.key === activeCat) ?? CATEGORIES[0];
  const rows = (year[cat.key] ?? []).slice(0, ABC_MONTHS_WITH_DATA); // 実データのある期間（グラフ・タイル用）
  const months = ABC_PERIOD_LABELS;
  // 明細テーブル用：選択期間でスライス
  const tblRows = rows.slice(lo - 1, hi);
  const tblMonths = months.slice(lo - 1, hi);
  const tblMi = month - lo; // スライス内での対象月インデックス（範囲外なら負＝ハイライトなし）
  const multiPeriod = months.length > 1;
  const trendCats: TrendCat[] = CATEGORIES.map((c) => ({ key: c.key, label: c.label, color: CAT_COLORS[c.key] ?? "#999" }));

  return (
    <div className="pg">
      <div className="page-head">
        <h2>ABC分析（店舗別・カテゴリ別）</h2>
        <span className="sp">{ABC_PERIOD} · イニシエート{storeNames.length}店 · メニューカテゴリ別の売上・原価・構成比</span>
      </div>

      <div className="card abc-toolbar">
        <label className="abc-field">
          <span>店舗</span>
          <select value={store} onChange={(e) => setStore(e.target.value)}>
            {storeNames.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        {multiPeriod && (
          <label className="abc-field">
            <span>対象月</span>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {months.map((m, i) => (
                <option key={m} value={i + 1}>{m}{i + 1 === CURRENT_MONTH ? "（最新）" : ""}</option>
              ))}
            </select>
          </label>
        )}
        {!multiPeriod && (
          <label className="abc-field">
            <span>期間</span>
            <span style={{ fontWeight: 700 }}>{ABC_PERIOD_LABELS[0]}</span>
          </label>
        )}
        {multiPeriod && (
          <label className="abc-field">
            <span>集計期間（明細表）</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <select value={lo} onChange={(e) => setFromM(Number(e.target.value))}>
                {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <span className="muted">〜</span>
              <select value={hi} onChange={(e) => setToM(Number(e.target.value))}>
                {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </span>
          </label>
        )}
        <span className="abc-hint">カテゴリを選ぶと、下に業態別の内訳が出ます</span>
        <span className="exp-bar">
          <button className="exp-btn" onClick={() => {
            const head = ["指標", ...months];
            const body: (string | number)[][] = cat.metrics.map((mk) => [METRIC_LABELS[mk].label, ...rows.map((r) => r[mk as MetricKey])]);
            body.push(["税抜売上", ...rows.map((r) => r.uriage)]);
            downloadCsv(`ABC分析_${store}_${cat.label}_${todayTag()}`, [["店舗", store], ["カテゴリ", cat.label], [], head, ...body]);
          }}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {/* カテゴリ別ボタン（選択月の内訳） */}
      <div className="abc-cats">
        {CATEGORIES.map((c) => {
          const r = year[c.key][mi];
          const on = c.key === activeCat;
          return (
            <button key={c.key} className={`abc-cat${on ? " active" : ""}`} onClick={() => setActiveCat(c.key)} aria-pressed={on}>
              <h4>{c.label}</h4>
              <div className="abc-metrics">
                {c.metrics.map((mk) => (
                  <div className="abc-metric" key={mk}>
                    <span className="mk">{METRIC_LABELS[mk].label}</span>
                    <span className="mv">{fmtMetric(r[mk as MetricKey], METRIC_LABELS[mk].kind)}</span>
                  </div>
                ))}
              </div>
              <span className="abc-cat-foot">{ABC_PERIOD_LABELS[mi]} 実績 ›</span>
            </button>
          );
        })}
      </div>

      {/* 年間（月別）詳細テーブル */}
      <div className="card abc-detail">
        <h3>
          <span className="emoji">📊</span>{cat.label}｜2026年 {tblMonths[0]}〜{tblMonths[tblMonths.length - 1]}（税抜）
          <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>{store}{lo === 1 && hi === ABC_MONTHS_WITH_DATA ? "" : "・期間指定中"}</span>
        </h3>
        <div className="tbl-wrap" tabIndex={0} role="group" aria-label="月別詳細テーブル（横スクロール可）">
          <table className="abc-table">
            <thead>
              <tr>
                <th className="rowh">指標</th>
                {tblMonths.map((m, i) => (
                  <th key={m} className={i === tblMi ? "cur" : ""}>{m}</th>
                ))}
                {multiPeriod && <th className="tot">合計／平均</th>}
              </tr>
            </thead>
            <tbody>
              {cat.metrics.map((mk) => (
                <tr key={mk}>
                  <td className="rowh">{METRIC_LABELS[mk].label}<span className="unit">（{METRIC_LABELS[mk].unit}）</span></td>
                  {tblRows.map((r, i) => (
                    <td key={i} className={i === tblMi ? "cur" : ""}>{fmtMetric(r[mk as MetricKey], METRIC_LABELS[mk].kind)}</td>
                  ))}
                  {multiPeriod && <td className="tot">{fmtMetric(summarizeYear(tblRows, mk as MetricKey), METRIC_LABELS[mk].kind)}</td>}
                </tr>
              ))}
              <tr className="sub">
                <td className="rowh">税抜売上</td>
                {tblRows.map((r, i) => (
                  <td key={i} className={i === tblMi ? "cur" : ""}>¥{Math.round(r.uriage / 1000).toLocaleString()}k</td>
                ))}
                {multiPeriod && <td className="tot">¥{Math.round(tblRows.reduce((s, r) => s + r.uriage, 0) / 1000).toLocaleString()}k</td>}
              </tr>
              {hasPrev(store) && (
                <tr className="sub">
                  <td className="rowh">前年税抜売上<span className="unit">（{ABC_PREV_YEAR}）</span></td>
                  {tblRows.map((_, i) => {
                    const pm = prevMonth(store, cat.key, lo + i);
                    return <td key={i} className={i === tblMi ? "cur" : ""}>{pm && pm.uriage > 0 ? `¥${Math.round(pm.uriage / 1000).toLocaleString()}k` : "—"}</td>;
                  })}
                  {multiPeriod && <td className="tot">{(() => { let s = 0; for (let i = 0; i < tblRows.length; i++) { const pm = prevMonth(store, cat.key, lo + i); if (pm) s += pm.uriage; } return s > 0 ? `¥${Math.round(s / 1000).toLocaleString()}k` : "—"; })()}</td>}
                </tr>
              )}
              {hasPrev(store) && (
                <tr className="sub">
                  <td className="rowh">前年比<span className="unit">（%）</span></td>
                  {tblRows.map((r, i) => {
                    const pm = prevMonth(store, cat.key, lo + i);
                    const y = yoyPct(r.uriage, pm?.uriage);
                    return <td key={i} className={i === tblMi ? "cur" : ""}>{y != null ? <b className={y >= 100 ? "fc-up" : "fc-down"}>{y.toFixed(0)}%</b> : "—"}</td>;
                  })}
                  {multiPeriod && <td className="tot">{(() => { let c = 0, p = 0; for (let i = 0; i < tblRows.length; i++) { const pm = prevMonth(store, cat.key, lo + i); c += tblRows[i].uriage; if (pm) p += pm.uriage; } const y = yoyPct(c, p); return y != null ? <b className={y >= 100 ? "fc-up" : "fc-down"}>{y.toFixed(0)}%</b> : "—"; })()}</td>}
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="abc-note">
          ※ FOODING JOURNAL「ABC分析」からの実データ（{ABC_PERIOD}）。金額は税抜。
          ABCレポートに客数が無いため「販売点数（点）」「商品単価＝売上÷点数」で表示しています（客数・客単価は日報系の別レポートが必要）。
          「1日平均点数」＝販売点数÷当月暦日数、「売上構成比」＝当月の全カテゴリ売上に占める割合。カテゴリはFW部門名から自動分類。
          対象月を切り替えると各カテゴリの選択月実績が上部に反映されます。11〜12月は未到来のため0表示。
          <b>⚠原価超過</b>＝原価率が100%超（原価が売上を上回る）。FW上で放題商品を¥0計上／大幅値引きで提供し原価だけ残る等が要因で、<b>FWの計上ルール見直しが必要なシグナル</b>です。
          <b>集計期間</b>は上部で開始月〜終了月を指定でき、合計／平均はその範囲で再計算されます（グラフは全期間）。<b>前年比</b>は各カテゴリの税抜売上について{ABC_PREV_YEAR}年同月のABC実データと比較（テーブル下部の「前年税抜売上／前年比」行、イニシエート店のみ）。新店など前年実績が無い月は「—」。
        </div>
      </div>

      {/* 月別 売上推移（業態別スタック） */}
      {multiPeriod && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">📈</span>月別 売上推移（業態別・税抜）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>{store}</span>
          </h3>
          <AbcTrendChart year={year} cats={trendCats} months={months} selected={mi} onSelect={(m) => setMonth(m + 1)} />
          <div className="abc-note">
            ※ 各月の税抜売上を業態別に積み上げ。バーをクリック（またはホバー）すると対象月・内訳が確認できます。選択中の月は枠線で強調。
          </div>
        </div>
      )}

      {/* 月別 原価率の推移（店舗全体・売上加重） */}
      {multiPeriod && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">📉</span>月別 原価率の推移（店舗全体・税抜）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>{store}</span>
          </h3>
          <AbcCostRateChart year={year} catKeys={CATEGORIES.map((c) => c.key)} months={months} selected={mi} onSelect={(m) => setMonth(m + 1)} />
          <div className="abc-note">
            ※ 店舗全体の月次原価率＝Σ原価÷Σ売上（税抜・全業態加重）。破線は期間平均。マーカーのクリック／ホバーで対象月を切替、売上0の月は線を分断。
          </div>
        </div>
      )}

      {/* 全店横断 原価率比較 */}
      {ABC_STORES.length > 1 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🏬</span>全店横断 原価率比較（{ABC_PERIOD}）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>イニシエート{storeNames.length}店・原価率が高い順</span>
          </h3>
          <AbcStoreCompare current={store} onSelectStore={(s) => setStore(s)} />
          <div className="abc-note">
            ※ 各店の期間原価率＝Σ原価÷Σ売上（税抜・全業態加重）を高い順に並べたもの。破線は全店平均。選択中の店舗は紫で強調。店名バーのクリックでその店舗に切替。
          </div>
        </div>
      )}

      {/* 売上規模 × 原価率 散布図 */}
      {ABC_STORES.length > 1 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🎯</span>売上規模 × 原価率（{ABC_PERIOD}）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>イニシエート{storeNames.length}店・1点＝1店舗</span>
          </h3>
          <AbcScatter current={store} onSelectStore={(s) => setStore(s)} />
          <div className="abc-note">
            ※ 横軸＝期間売上（税抜）、縦軸＝原価率。破線は全店平均で4象限に分割。右下（高売上・低原価）が優良、左上（低売上・高原価）が要注意ゾーン。点のクリックでその店舗に切替、ホバーで詳細。
          </div>
        </div>
      )}

      {/* 業態別 原価率ヒートマップ */}
      {ABC_STORES.length > 1 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🌡️</span>業態別 原価率ヒートマップ（{ABC_PERIOD}）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>行＝店舗（売上順）・列＝業態</span>
          </h3>
          <AbcHeatmap current={store} onSelectStore={(s) => setStore(s)} />
          <div className="abc-note">
            ※ 各セル＝その店舗×業態の期間原価率（税抜）。色が濃い（赤）ほど高原価。「—」は当該業態の取扱なし。行クリックでその店舗に切替、セルのホバーで売上も表示。
            飲み放題列は一部店舗で高くなります（下の補正版を参照）。
          </div>
        </div>
      )}

      {/* 業態別 原価率ヒートマップ（ドリンク補正版） */}
      {ABC_STORES.length > 1 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🧪</span>業態別 原価率ヒートマップ（ドリンク補正版）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>全ドリンク部門を統合・アラカルトは食事のみ</span>
          </h3>
          <AbcHeatmapCorrected current={store} onSelectStore={(s) => setStore(s)} />
          <div className="abc-note">
            ※ 補正版：ビール・サワー・ハイボール・ソフトドリンク・飲み放題パック等の<b>全ドリンク部門を「ドリンク(補正)」に統合</b>して原価率を再計算（アラカルトは食事のみ）。
            それでも <b>⚠（40%超）</b> の店舗は、飲み放題ドリンクを¥0計上しパック料金を別部門（お通し／コース等）に入れているため原価率が高止まりしています＝<b>FWの計上ルール見直しが必要</b>。部門名が設定されていない店舗は「—」。
          </div>
        </div>
      )}

      {/* 飲み放題パック料金 割り戻し試算 */}
      {ABC_STORES.length > 1 && (
        <div className="card abc-detail">
          <h3>
            <span className="emoji">🧮</span>飲み放題パック料金 割り戻し試算（⚠店舗）
            <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>推定パック売上を加算して原価率を再計算</span>
          </h3>
          <AbcNomiTest />
          <div className="abc-note">
            ※ ⚠店舗は飲み放題ドリンクを¥0計上しているため、別部門に入っているパック料金を<b>推定で割り戻した試算</b>です。
            推定パック売上＝<b>お通し客数 × 飲み放題利用率 × 想定パック単価</b>。スライダーで条件を変えられます（既定：単価¥1,650・利用率50%）。
            お通し部門が未計上の店舗（天満橋・大衆寿司・NagaGutsu）は客数が取れず試算不可。あくまで概算で、正確な値はFW側で飲み放題売上を正しい部門に計上することで得られます。
          </div>
        </div>
      )}
    </div>
  );
}

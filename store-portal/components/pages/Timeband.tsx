"use client";
import { useMemo, useState } from "react";
import {
  TB_STORES, TB_YEARS, BANDS, ALL_HOURS, monthsWithData, aggregate, hourly,
  kyakutankaNet, kyakutankaGross, kumitanka, costRate, grossProfit, yoyPct,
  periodLabel, type Agg, type BandKey,
} from "@/lib/timeband";
import { genderAgg, hasGender, usable as gUsable, manPct, womanPct, total as gTotal, coverage as gCoverage } from "@/lib/gender";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import { Store360Button } from "../Store360";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const num = (n: number) => Math.round(n).toLocaleString();
const hLabel = (h: number) => (h === 0 ? "0" : String(h)) + "時";

// 前年比バッジ
function Yoy({ cur, prev, label }: { cur: number; prev: number; label: string }) {
  const p = yoyPct(cur, prev);
  if (p == null) return <span className="tb-yoy muted">{label} —</span>;
  const up = p >= 100;
  return <span className={`tb-yoy ${up ? "up" : "down"}`}>{label} {up ? "▲" : "▼"}{p.toFixed(1)}%</span>;
}

export default function Timeband() {
  const [cd, setCd] = useState<string>(TB_STORES[0]?.cd ?? "");
  const [year, setYear] = useState<string>(TB_YEARS[TB_YEARS.length - 1] ?? "2026");
  const avail = useMemo(() => monthsWithData(cd, year), [cd, year]);
  const latest = avail[avail.length - 1] ?? 1;
  const [mFrom, setMFrom] = useState<number>(latest);
  const [mTo, setMTo] = useState<number>(latest);
  const [band, setBand] = useState<BandKey | "all" | "custom">("dinner");
  const [cFrom, setCFrom] = useState<number>(17);
  const [cTo, setCTo] = useState<number>(23);

  // 期間が変わったら範囲内に丸める
  const months = useMemo(() => {
    if (!avail.length) return [] as number[];
    const lo = Math.min(mFrom, mTo), hi = Math.max(mFrom, mTo);
    return avail.filter((m) => m >= lo && m <= hi);
  }, [avail, mFrom, mTo]);

  // 選択中の時刻集合
  const hourSet = useMemo(() => {
    if (band === "all") return new Set(ALL_HOURS);
    if (band === "custom") {
      const s = new Set<number>();
      if (cFrom <= cTo) { for (let h = cFrom; h <= cTo; h++) s.add(h); }
      else { for (let h = cFrom; h <= 23; h++) s.add(h); for (let h = 0; h <= cTo; h++) s.add(h); } // 日跨ぎ
      return s;
    }
    return new Set(BANDS.find((b) => b.key === band)!.hours);
  }, [band, cFrom, cTo]);

  const prevYear = String(+year - 1), prevYear2 = String(+year - 2);
  const cur = useMemo(() => aggregate(cd, year, months, hourSet), [cd, year, months, hourSet]);
  const py = useMemo(() => aggregate(cd, prevYear, months, hourSet), [cd, prevYear, months, hourSet]);
  const py2 = useMemo(() => aggregate(cd, prevYear2, months, hourSet), [cd, prevYear2, months, hourSet]);
  const allDay = useMemo(() => aggregate(cd, year, months, new Set(ALL_HOURS)), [cd, year, months]);

  // 時刻別（内訳チャート）
  const hb = useMemo(() => hourly(cd, year, months), [cd, year, months]);
  const hbMax = Math.max(1, ...hb.map((a) => a.net));
  // 時刻の並び（11時始まり→翌10時で営業日順）
  const hourOrder = useMemo(() => [...Array(24)].map((_, i) => (i + 11) % 24), []);

  // 帯別構成（全日に対する比率）
  const bandAgg = useMemo(() => BANDS.map((b) => ({ b, a: aggregate(cd, year, months, new Set(b.hours)) })), [cd, year, months]);
  const bandNetMax = Math.max(1, ...bandAgg.map((x) => x.a.net));

  // 客層（男女比）。POSで客層入力した店舗のみ記録。gyr=この店・年に男女データ有無。
  const gStoreYear = useMemo(() => hasGender(cd, year), [cd, year]);
  const gSel = useMemo(() => genderAgg(cd, year, months, hourSet), [cd, year, months, hourSet]);          // 選択帯
  const gSelOk = gUsable(gSel);
  const gBands = useMemo(() => BANDS.map((b) => ({ b, g: genderAgg(cd, year, months, new Set(b.hours)) })), [cd, year, months]);

  const storeName = TB_STORES.find((s) => s.cd === cd)?.name ?? cd;
  const bandLabel = band === "all" ? "全日" : band === "custom" ? `${hLabel(cFrom)}〜${hLabel(cTo === 23 ? 23 : cTo)}` : BANDS.find((b) => b.key === band)!.label;
  const bandRange = band === "all" ? "0–24時" : band === "custom" ? `${cFrom}–${cTo + 1}時` : BANDS.find((b) => b.key === band)!.range;
  const shareNet = allDay.net > 0 ? (cur.net / allDay.net) * 100 : 0;
  const shareKyaku = allDay.kyaku > 0 ? (cur.kyaku / allDay.kyaku) * 100 : 0;

  const exportCsv = () => {
    const head = ["時刻", "客数", "組数", "売上(税抜)", "売上(税込)", "客単価(税込)", "原価率%"];
    const body = hourOrder.map((h) => {
      const a = hb[h];
      return [hLabel(h), a.kyaku, a.kumi, Math.round(a.net), Math.round(a.gross), a.kyaku ? Math.round(a.gross / a.kyaku) : "", a.net ? (a.genka / a.net * 100).toFixed(1) : ""];
    });
    downloadCsv(`時間帯別_${storeName}_${year}年_${todayTag()}`, [head, ...body]);
  };

  const noData = !avail.length;

  return (
    <div className="pg">
      <div className="page-head">
        <h2>時間帯別売上</h2>
        <span className="sp">FW実測（fn27・時刻別）。ランチ/ディナー/深夜ボタンで即切替、期間指定・内訳・前年比に対応。</span>
      </div>

      {/* コントロール */}
      <div className="card">
        <div className="abc-toolbar" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <label className="abc-field"><span>店舗</span>
            <select value={cd} onChange={(e) => setCd(e.target.value)}>
              {TB_STORES.map((s) => <option key={s.cd} value={s.cd}>{s.name.replace(/[\s　]/g, " ")}</option>)}
            </select>
          </label>
          <Store360Button cd={cd} />
          <label className="abc-field"><span>年</span>
            <select value={year} onChange={(e) => { setYear(e.target.value); const a = monthsWithData(cd, e.target.value); const l = a[a.length - 1] ?? 1; setMFrom(l); setMTo(l); }}>
              {TB_YEARS.map((y) => <option key={y} value={y}>{y}年</option>)}
            </select>
          </label>
          <label className="abc-field"><span>期間（月）</span>
            <span style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <select value={mFrom} onChange={(e) => setMFrom(+e.target.value)} disabled={noData}>{avail.map((m) => <option key={m} value={m}>{m}月</option>)}</select>
              <span>〜</span>
              <select value={mTo} onChange={(e) => setMTo(+e.target.value)} disabled={noData}>{avail.map((m) => <option key={m} value={m}>{m}月</option>)}</select>
            </span>
          </label>
          <span className="exp-bar" style={{ marginLeft: "auto" }}>
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>

        {/* 帯ボタン */}
        <div className="tb-bands">
          <button className={`tb-band-btn${band === "all" ? " on" : ""}`} onClick={() => setBand("all")}>全日<em>0–24時</em></button>
          {BANDS.map((b) => (
            <button key={b.key} className={`tb-band-btn${band === b.key ? " on" : ""}`} onClick={() => setBand(b.key)}>{b.label}<em>{b.range}</em></button>
          ))}
          <button className={`tb-band-btn${band === "custom" ? " on" : ""}`} onClick={() => setBand("custom")}>カスタム</button>
          {band === "custom" && (
            <span className="tb-custom">
              <select value={cFrom} onChange={(e) => setCFrom(+e.target.value)}>{ALL_HOURS.map((h) => <option key={h} value={h}>{h}時</option>)}</select>
              <span>〜</span>
              <select value={cTo} onChange={(e) => setCTo(+e.target.value)}>{ALL_HOURS.map((h) => <option key={h} value={h}>{h === 23 ? "24" : h + 1}時</option>)}</select>
            </span>
          )}
        </div>
      </div>

      {noData ? (
        <div className="card"><div className="placeholder">この店舗・年の実測データがまだありません（収集中の可能性があります）。</div></div>
      ) : (
        <>
          {/* KPI */}
          <div className="card">
            <h3 style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span><span className="emoji">🕒</span>{storeName.replace(/[\s　]/g, " ")}｜{periodLabel(year, months)}・<b style={{ color: "var(--blue)" }}>{bandLabel}（{bandRange}）</b></span>
              <span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: "auto" }}>全日に占める割合：売上 {shareNet.toFixed(1)}% / 客数 {shareKyaku.toFixed(1)}%</span>
            </h3>
            <div className="kpis tb-kpis">
              <div className="kpi">
                <div className="k"><Icon name="Ticket" size={14} />売上（税抜）</div>
                <div className="v">{yen(cur.net)}</div>
                <div className="d"><Yoy cur={cur.net} prev={py.net} label={prevYear + "比"} /> <Yoy cur={cur.net} prev={py2.net} label={prevYear2 + "比"} /></div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Ticket" size={14} />売上（税込）</div>
                <div className="v">{yen(cur.gross)}</div>
                <div className="d muted">税込（内税10%込み）</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Target" size={14} />客数</div>
                <div className="v">{num(cur.kyaku)}<span className="muted" style={{ fontSize: 13 }}> 人</span></div>
                <div className="d"><Yoy cur={cur.kyaku} prev={py.kyaku} label={prevYear + "比"} /> <Yoy cur={cur.kyaku} prev={py2.kyaku} label={prevYear2 + "比"} /></div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="ClipboardCheck" size={14} />組数</div>
                <div className="v">{num(cur.kumi)}<span className="muted" style={{ fontSize: 13 }}> 組</span></div>
                <div className="d muted">1組あたり {cur.kumi > 0 ? (cur.kyaku / cur.kumi).toFixed(1) : "—"} 人</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Gauge" size={14} />客単価（税込）</div>
                <div className="v">{yen(kyakutankaGross(cur))}</div>
                <div className="d muted">税抜 {yen(kyakutankaNet(cur))} ／ <Yoy cur={kyakutankaGross(cur)} prev={kyakutankaGross(py)} label={prevYear + "比"} /></div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Gauge" size={14} />組単価（税込）</div>
                <div className="v">{yen(kumitanka(cur))}</div>
                <div className="d muted">1組あたり会計</div>
              </div>
              <div className="kpi">
                <div className="k"><Icon name="Scale" size={14} />原価率</div>
                <div className="v">{cur.net > 0 ? costRate(cur).toFixed(1) + "%" : "—"}</div>
                <div className="d muted">粗利 {yen(grossProfit(cur))}（税抜）</div>
              </div>
            </div>
          </div>

          {/* 客層（男女比） */}
          <div className="card">
            <h3><span className="emoji">👥</span>客層（男女比）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>FW実測・POS客層入力ベース</span></h3>
            {!gStoreYear ? (
              <div className="abc-note" style={{ marginTop: 2 }}>この店舗は客層（男女）データをPOSで記録していません（{year}年）。男女比は客層ボタンを運用している店舗のみ表示されます。</div>
            ) : (
              <>
                <div className="tb-gwrap">
                  <div className="tb-glead">
                    <span>{bandLabel}（{bandRange}）の男女比</span>
                    {!gSelOk && gTotal(gSel) > 0 && <span className="muted" style={{ fontSize: 11 }}>※この帯は客層入力が一部のみ（カバー率 {(gCoverage(gSel) * 100).toFixed(0)}%）参考値</span>}
                  </div>
                  {gTotal(gSel) > 0 ? (
                    <>
                      <div className="tb-gbar" role="img" aria-label={`男${manPct(gSel).toFixed(0)}% 女${womanPct(gSel).toFixed(0)}%`}>
                        <i className="man" style={{ width: `${manPct(gSel)}%` }} />
                        <i className="woman" style={{ width: `${womanPct(gSel)}%` }} />
                      </div>
                      <div className="tb-glabels">
                        <span className="tb-glab man"><i />男 {manPct(gSel).toFixed(0)}%<em>{num(gSel.man)}人</em></span>
                        <span className="tb-glab woman"><i />女 {womanPct(gSel).toFixed(0)}%<em>{num(gSel.woman)}人</em></span>
                      </div>
                    </>
                  ) : <div className="abc-note" style={{ marginTop: 2 }}>選択した時間帯の客層データがありません。</div>}
                </div>

                <div className="tb-gbands">
                  {gBands.map(({ b, g }) => {
                    const t = gTotal(g);
                    return (
                      <div key={b.key} className="tb-gband-row">
                        <span className="tb-gband-lab"><i className={`tb-dot ${b.cls}`} />{b.label}<em>{b.range}</em></span>
                        {t > 0 ? (
                          <>
                            <span className="tb-gband-bar" role="img" aria-label={`${b.label} 男${manPct(g).toFixed(0)}% 女${womanPct(g).toFixed(0)}%`}>
                              <i className="man" style={{ width: `${manPct(g)}%` }} />
                              <i className="woman" style={{ width: `${womanPct(g)}%` }} />
                            </span>
                            <span className="tb-gband-v">男{manPct(g).toFixed(0)}<em>/</em>女{womanPct(g).toFixed(0)}</span>
                          </>
                        ) : <span className="tb-gband-nd muted">データなし</span>}
                      </div>
                    );
                  })}
                </div>
                <div className="abc-note">※ 男女比はPOSの客層入力に基づく実測。入力カバー率が低い帯は参考値、無記録の帯は「データなし」。</div>
              </>
            )}
          </div>

          {/* 時刻別内訳 */}
          <div className="card">
            <h3><span className="emoji">📊</span>時刻別の内訳（売上・税抜）<span className="muted" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>選択帯（{bandLabel}）をハイライト</span></h3>
            <div className="tb-hours">
              {hourOrder.map((h) => {
                const a = hb[h]; const inBand = hourSet.has(h);
                const pct = (a.net / hbMax) * 100;
                return (
                  <div key={h} className={`tb-hbar${inBand ? " on" : ""}`} title={`${hLabel(h)}：売上(税抜)${yen(a.net)}・客数${a.kyaku}・客単価(税込)${a.kyaku ? yen(a.gross / a.kyaku) : "—"}`}>
                    <span className="tb-hbar-track"><i style={{ height: `${pct}%` }} /></span>
                    <span className="tb-hbar-x">{h}</span>
                  </div>
                );
              })}
            </div>
            <div className="abc-note">※ 横軸＝時刻（営業日順 11時〜翌10時）。バーは税抜売上。ホバーで客数・客単価。</div>
          </div>

          {/* 時間帯構成 */}
          <div className="card">
            <h3><span className="emoji">🧩</span>時間帯の構成（{periodLabel(year, months)}・全日）</h3>
            <div className="tb-comp">
              {bandAgg.map(({ b, a }) => {
                const shN = allDay.net > 0 ? (a.net / allDay.net) * 100 : 0;
                const py_b = aggregate(cd, prevYear, months, new Set(b.hours));
                return (
                  <div key={b.key} className="tb-comp-row">
                    <span className="tb-comp-lab"><i className={`tb-dot ${b.cls}`} />{b.label}<em>{b.range}</em></span>
                    <span className="tb-comp-bar"><i className={b.cls} style={{ width: `${(a.net / bandNetMax) * 100}%` }} /></span>
                    <span className="tb-comp-v">{yen(a.net)}<em>{" "}構成{shN.toFixed(0)}%</em></span>
                    <span className="tb-comp-kt">客単{a.kyaku ? yen(a.gross / a.kyaku) : "—"}</span>
                    <span className="tb-comp-yoy"><Yoy cur={a.net} prev={py_b.net} label={prevYear + "比"} /></span>
                  </div>
                );
              })}
            </div>
            <div className="abc-note">※ 売上は税抜。客単は税込。前年比＝同期間（{prevYear}年 {months[0]}〜{months[months.length - 1]}月）との売上比較。</div>
          </div>
        </>
      )}
    </div>
  );
}

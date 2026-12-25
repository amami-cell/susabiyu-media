"use client";
import { useMemo, useState } from "react";
import { Icon } from "../Icon";
import { buildResty, restyDates } from "@/lib/restyReserve";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const num = (n: number) => Math.round(n).toLocaleString();

// "2026-12-24T14:04:12+09:00" → "12/24 14:04"
const capLabel = (iso: string | null) => {
  if (!iso) return "—";
  const m = iso.match(/\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? `${+m[1]}/${+m[2]} ${m[3]}:${m[4]}` : iso;
};
const dateLabel = (ymd: string) => {
  const m = ymd.match(/^\d{4}-(\d{2})-(\d{2})$/);
  return m ? `${+m[1]}/${+m[2]}` : ymd;
};

export default function RestyReserve() {
  const dates = useMemo(() => restyDates(), []);
  const [idx, setIdx] = useState(dates.length - 1);
  const r = useMemo(() => buildResty(idx), [idx]);

  const maxHourCovers = Math.max(1, ...r.hours.map((h) => h.covers));

  const exportCsv = () => {
    const head = ["店舗", "予約組数", "来店見込み人数", "平均組人数", "ネット予約比率%", "ランチ人数", "ディナー人数", "深夜人数"];
    const body = r.stores.map((s) => {
      const chTot = s.channel.net + s.channel.staff + s.channel.self + s.channel.other;
      const netPct = chTot > 0 ? Math.round((s.channel.net / chTot) * 100) : 0;
      return [s.name, s.resCount, s.covers, s.avgParty, netPct, s.bandCovers.lunch, s.bandCovers.dinner, s.bandCovers.late];
    });
    downloadCsv(`予約来店見込み_${r.date}_${todayTag()}`, [head, ...body]);
  };

  const ch = r.totals;
  const chTotal = Math.max(1, ch.net + ch.staff + ch.self + ch.other);
  const channels = [
    { k: "net", lab: "ネット予約", v: ch.net, color: "var(--ok)" },
    { k: "staff", lab: "店・電話", v: ch.staff, color: "var(--blue)" },
    { k: "self", lab: "顧客自身", v: ch.self, color: "var(--purple)" },
  ];

  const netPctOf = (s: (typeof r.stores)[number]) => {
    const cTot = Math.max(1, s.channel.net + s.channel.staff + s.channel.self + s.channel.other);
    return Math.round((s.channel.net / cTot) * 100);
  };
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name,
    resCount: (s) => s.resCount,
    covers: (s) => s.covers,
    avgParty: (s) => s.avgParty,
    netPct: (s) => netPctOf(s),
    lunch: (s) => s.bandCovers.lunch,
    dinner: (s) => s.bandCovers.dinner,
    late: (s) => s.bandCovers.late,
  }, { text: (s) => s.name });

  return (
    <div className="pg">
      <div className="page-head">
        <h2>予約・来店見込み（レスティ）</h2>
        <span className="sp">
          レスティ予約台帳の<b>翌日（当日）予約</b>スナップショットを、店舗×時間帯×予約経路で集計（個人情報は除外）。
          明日の<b>来店見込み人数・時間帯の山・組人数</b>が分かるので、仕込み量・人員配置・前倒し連絡の判断に使えます。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      {dates.length > 1 && (
        <div className="abc-toolbar" style={{ marginBottom: 10 }}>
          <span className="muted" style={{ fontSize: 12 }}>対象日：</span>
          {dates.map((d, i) => (
            <button key={d} className={"na-btn" + (i === idx ? " roi-th-on" : "")} onClick={() => setIdx(i)} aria-pressed={i === idx}>
              {dateLabel(d)}
            </button>
          ))}
        </div>
      )}

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>対象日 {dateLabel(r.date)}（{r.dow}）・{r.totals.stores}店の予約 — 取得 {capLabel(r.capturedAt)} 時点</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>来店見込み {num(r.totals.covers)}名</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>予約 {num(r.totals.resCount)}組（うち子供 {num(r.totals.children)}名）</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.resCount)}</div><div className="roi-sum-k">予約組数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>{num(r.totals.covers)}</div><div className="roi-sum-k">来店見込み人数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.avgParty.toFixed(1)}</div><div className="roi-sum-k">平均組人数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.netShare.toFixed(0)}%</div><div className="roi-sum-k">ネット予約比率</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ レスティに入っている予約のみ（当日の飛び込み・電話直受けで未入力の分は含みません）。数字は「最低これだけは来る」見込みの下限として使い、天気・近隣イベントと合わせて仕込み・人員を上積みしてください。
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🔗</span>予約経路の内訳（組数）</h3>
          <div className="roi-sum" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
            {channels.map((c) => (
              <div key={c.k} className="roi-sum-c">
                <div className="roi-sum-v" style={{ color: c.color }}>{num(c.v)}</div>
                <div className="roi-sum-k">{c.lab}<br /><span className="muted">{Math.round((c.v / chTotal) * 100)}%</span></div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", height: 14, borderRadius: 4, overflow: "hidden", marginTop: 10, gap: 2 }}>
            {channels.map((c) => c.v > 0 && (
              <span key={c.k} title={`${c.lab} ${c.v}組`} style={{ width: `${(c.v / chTotal) * 100}%`, background: c.color }} />
            ))}
          </div>
          <div className="roi-note">※ ネット予約（媒体・自社ネット）比率が高い店ほど、席のネット開放・即時予約の磨き込みが効きます。店・電話が多い店は、ネット枠の拡大で取りこぼし削減の余地。</div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🕒</span>来店時刻の山（人数）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="時刻別来店見込み（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>時刻</th><th style={{ minWidth: 140 }}>来店見込み</th><th>人数</th><th>組数</th></tr></thead>
              <tbody>
                {r.hours.length === 0 && <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 16 }}>予約なし</td></tr>}
                {r.hours.map((h) => (
                  <tr key={h.h}>
                    <td className="rowh num" style={{ textAlign: "left" }}>{h.h}時{h.h === r.peakHour ? " ★" : ""}</td>
                    <td>
                      <span style={{ display: "block", height: 12, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 60 }}>
                        <span style={{ display: "block", height: "100%", width: `${(h.covers / maxHourCovers) * 100}%`, background: h.h === r.peakHour ? "var(--ok)" : "var(--blue)" }} />
                      </span>
                    </td>
                    <td className="num roi-final">{num(h.covers)}</td>
                    <td className="num muted">{num(h.res)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="roi-note">※ ★＝ピーク時刻。予約の山の30〜60分前に料理・ドリンクの立ち上げと人員のピークを合わせると、提供遅れとクレームを防げます。</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 来店見込み</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別来店見込み（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="予約組" k="resCount" sort={sort} toggle={toggle} /><ThSort label="来店見込み" k="covers" sort={sort} toggle={toggle} /><ThSort label="平均組" k="avgParty" sort={sort} toggle={toggle} /><ThSort label="ネット%" k="netPct" sort={sort} toggle={toggle} />
                <ThSort label="ランチ" k="lunch" sort={sort} toggle={toggle} /><ThSort label="ディナー" k="dinner" sort={sort} toggle={toggle} /><ThSort label="深夜" k="late" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((s) => {
                const cTot = Math.max(1, s.channel.net + s.channel.staff + s.channel.self + s.channel.other);
                const netPct = Math.round((s.channel.net / cTot) * 100);
                return (
                  <tr key={s.name + s.shopId}>
                    <td className="rowh" style={{ textAlign: "left" }}>{s.name}</td>
                    <td className="num muted">{num(s.resCount)}</td>
                    <td className="num roi-final" style={{ color: "var(--ok)" }}>{num(s.covers)}</td>
                    <td className="num muted">{s.avgParty.toFixed(1)}</td>
                    <td className="num muted">{netPct}%</td>
                    <td className="num muted">{s.bandCovers.lunch ? num(s.bandCovers.lunch) : "–"}</td>
                    <td className="num">{s.bandCovers.dinner ? num(s.bandCovers.dinner) : "–"}</td>
                    <td className="num muted">{s.bandCovers.late ? num(s.bandCovers.late) : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="roi-note">
          ※ 来店見込み＝予約人数の合計。ディナー偏重の店は夕方のピーク対応、ランチ予約がある店は昼の体制づくりに。
          データ元：レスティ予約台帳（毎朝/夕に自動取得）。取得できるのは当日・翌日分のみで、個人情報は保存していません。
        </div>
      </div>
    </div>
  );
}

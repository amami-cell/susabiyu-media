"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildBillMetrics } from "@/lib/billMetrics";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const num = (n: number) => Math.round(n).toLocaleString();

function Hist({ labels, values, color }: { labels: string[]; values: number[]; color: string }) {
  const total = values.reduce((s, x) => s + x, 0) || 1;
  const max = Math.max(1, ...values);
  return (
    <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="分布（横スクロール可）" style={{ overflowX: "auto" }}>
      <table className="roi-tbl">
        <tbody>
          {labels.map((lab, i) => (
            <tr key={lab}>
              <td className="rowh" style={{ textAlign: "left", minWidth: 72 }}>{lab}</td>
              <td style={{ minWidth: 150 }}>
                <span style={{ display: "block", height: 13, background: "var(--surface2)", borderRadius: 3, overflow: "hidden", minWidth: 80 }}>
                  <span style={{ display: "block", height: "100%", width: `${(values[i] / max) * 100}%`, background: color }} />
                </span>
              </td>
              <td className="num roi-final">{Math.round((values[i] / total) * 100)}%</td>
              <td className="num muted">{num(values[i])}組</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BillSpend() {
  const r = useMemo(() => buildBillMetrics(), []);
  const t = r.totals;
  const { q, setQ, sort, toggle, view } = useTableSort(r.stores, {
    name: (s) => s.name, receipts: (s) => s.receipts, covers: (s) => s.covers, avgGroupSpend: (s) => s.avgGroupSpend,
    avgPerCover: (s) => s.avgPerCover, avgParty: (s) => s.avgParty, itemsPerCover: (s) => s.itemsPerCover,
  }, { text: (s) => s.name });

  const exportCsv = () => {
    const head = ["店舗", "組数", "客数", "組単価", "客単価", "平均組人数", "品数/客"];
    const body = r.stores.map((s) => [s.name, s.receipts, s.covers, s.avgGroupSpend, s.avgPerCover, s.avgParty, s.itemsPerCover]);
    downloadCsv(`会計明細_客単価分布_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>客単価の分布（会計明細）</h2>
        <span className="sp">
          FWの<b>会計明細</b>（{r.period}・レシート単位・{t.stores}店・税込）から集計。平均だけでなく<b>客単価の分布・組人数・組単価</b>が分かるので、
          「平均客単価」では見えない<b>どの価格帯のお客様が多いか</b>と、単価を上げる打ち所が見えます。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div style={{ textAlign: "center", padding: "2px 0 10px" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>全社 客単価（税込・{r.period}・{num(t.receipts)}組/{num(t.covers)}名）</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--fg)", lineHeight: 1.1 }}>{yen(t.avgPerCover)}</div>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{yen(t.avgGroupSpend)}</div><div className="roi-sum-k">組単価<br /><span className="muted">1組あたり</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{yen(t.avgPerCover)}</div><div className="roi-sum-k">客単価<br /><span className="muted">1名あたり</span></div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{t.avgParty.toFixed(1)}</div><div className="roi-sum-k">平均組人数</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{t.itemsPerCover.toFixed(1)}</div><div className="roi-sum-k">品数/客<br /><span className="muted">注文点数</span></div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 会計（レシート）単位の実データ。組単価＝1組あたり、客単価＝1名あたりの会計額（税込）。品数/客が少ない店は<b>＋1品・セット提案</b>、低単価帯の組が多い店は<b>価格帯の底上げ</b>の余地。
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">💴</span>客単価の分布（全社・組数）</h3>
          <Hist labels={r.tankaLabels} values={t.tanka} color="var(--blue)" />
          <div className="roi-note">※ 1名あたり会計額の帯別の組数割合。山が低単価側に偏る店はセット・コース・＋1品で中単価帯へ引き上げる余地。</div>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">👥</span>組人数の分布（全社・組数）</h3>
          <Hist labels={r.partyLabels} values={t.party} color="var(--purple)" />
          <div className="roi-note">※ 2名組が多い店は2名向けセット/コース、4名以上が多い店は宴会・大皿の訴求が効きます。</div>
        </div>
      </div>

      {r.bandAgg.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🕒</span>時間帯別 客単価・組数</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="時間帯別（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>時間帯</th><th>組数</th><th>客数</th><th>客単価</th><th>売上構成</th></tr></thead>
              <tbody>
                {(() => { const tot = r.bandAgg.reduce((s, b) => s + b.sales, 0) || 1; return r.bandAgg.map((b) => (
                  <tr key={b.name}>
                    <td className="rowh" style={{ textAlign: "left" }}>{b.name}</td>
                    <td className="num muted">{num(b.receipts)}</td>
                    <td className="num muted">{num(b.covers)}</td>
                    <td className="num roi-final">{yen(b.perCover)}</td>
                    <td className="num muted">{Math.round((b.sales / tot) * 100)}%</td>
                  </tr>
                )); })()}
              </tbody>
            </table>
          </div>
          <div className="roi-note">※ 時間帯（深夜・ディナー等）別の客単価。高単価帯の時間にプレミアム・ボトル・〆の訴求を集中させると単価が上がります。</div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🏢</span>店舗別 客単価・組単価（客単価順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.stores.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別客単価（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="組数" k="receipts" sort={sort} toggle={toggle} /><ThSort label="客数" k="covers" sort={sort} toggle={toggle} /><ThSort label="組単価" k="avgGroupSpend" sort={sort} toggle={toggle} /><ThSort label="客単価" k="avgPerCover" sort={sort} toggle={toggle} /><ThSort label="平均組" k="avgParty" sort={sort} toggle={toggle} /><ThSort label="品数/客" k="itemsPerCover" sort={sort} toggle={toggle} /></tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={s.cd} name={s.name} /></td>
                  <td className="num muted">{num(s.receipts)}</td>
                  <td className="num muted">{num(s.covers)}</td>
                  <td className="num muted">{yen(s.avgGroupSpend)}</td>
                  <td className="num roi-final">{yen(s.avgPerCover)}</td>
                  <td className="num muted">{s.avgParty.toFixed(1)}</td>
                  <td className="num muted">{s.itemsPerCover.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 客単価＝会計総額÷客数（税込）。組単価が高く客単価が低い店＝大人数で割り勘＝客単価アップより<b>組数（集客）</b>を、客単価が高い店＝<b>単価維持・プレミアム</b>を軸に。期間：{r.period}。</div>
      </div>
    </div>
  );
}

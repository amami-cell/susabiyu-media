"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildHappyHour } from "@/lib/happyHour";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function HappyHour() {
  const r = useMemo(() => buildHappyHour(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "coupon"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.active, {
    name: (x) => x.name, hq: (x) => x.hq, hu: (x) => x.hu,
    hhShare: (x) => x.hhShare ?? -Infinity, idleShare: (x) => x.idleShare ?? -Infinity,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["区分", "店舗", "HH件数", "HH実売上", "対売上%", "アイドル帯構成%"];
    const body: (string | number)[][] = [];
    for (const x of r.active) body.push(["実施", x.name, x.hq, Math.round(x.hu), x.hhShare != null ? x.hhShare.toFixed(2) : "", x.idleShare != null ? x.idleShare.toFixed(1) : ""]);
    for (const x of r.notAdopted) body.push(["未導入", x.name, 0, 0, "", x.idleShare != null ? x.idleShare.toFixed(1) : ""]);
    downloadCsv(`ハッピーアワー最適化_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>ハッピーアワー最適化</h2>
        <span className="sp">FW実測のHH件数・実売上を全社集計。<b>対売上比</b>と<b>アイドル帯構成</b>から活用度を評価し、HH未導入でアイドル帯に余地のあるイニシ店を抽出。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Beer" size={15} />HHサマリー</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.hq)}</div><div className="roi-sum-k">HH件数 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{man(r.totals.hu)}</div><div className="roi-sum-k">HH実売上 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{r.totals.activeStores}</div><div className="roi-sum-k">実施店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.medianShare.toFixed(2)}%</div><div className="roi-sum-k">実施店 対売上比 中央値</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ ハッピーアワー＝FWのHHメニューの実売上（税込・期間合計）。対売上比＝HH実売上÷店総売上。アイドル帯＝ランチとディナーの間の時間帯で、客数が薄い＝HHで埋める余地。HHは原資（割引）がかかるため、アイドル帯の空き×来店効果で採算を判断。
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">🍺</span>HH実施店（実売上 大きい順）</h3>
          <TableFilter q={q} setQ={setQ} count={view.length} total={r.active.length} />
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="HH実施店（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} /><ThSort label="HH件数" k="hq" sort={sort} toggle={toggle} /><ThSort label="HH実売上" k="hu" sort={sort} toggle={toggle} /><ThSort label="対売上" k="hhShare" sort={sort} toggle={toggle} /><ThSort label="アイドル帯" k="idleShare" sort={sort} toggle={toggle} /></tr></thead>
              <tbody>
                {view.map((x) => (
                  <tr key={x.cd}>
                    <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button>{!x.ini && <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>G</span>}</td>
                    <td className="num muted">{num(x.hq)}</td>
                    <td className="num roi-final">{man(x.hu)}</td>
                    <td className="num">{x.hhShare != null ? x.hhShare.toFixed(2) + "%" : "—"}</td>
                    <td className="num muted">{x.idleShare != null ? x.idleShare.toFixed(1) + "%" : "—"}</td>
                  </tr>
                ))}
                {r.active.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 14, textAlign: "center" }}>HH実績なし。</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ 対売上比が低くアイドル帯が厚い店は、HHメニュー・時間帯の見直しで伸ばせる余地。</div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 2 }}><span className="emoji">💡</span>HH未導入（アイドル帯 余地大の順）</h3>
          <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="HH未導入店（横スクロール可）" style={{ overflowX: "auto" }}>
            <table className="roi-tbl">
              <thead><tr><th className="rowh" style={{ textAlign: "left" }}>店舗</th><th>アイドル帯構成</th><th>総売上</th></tr></thead>
              <tbody>
                {r.notAdopted.map((x) => (
                  <tr key={x.cd}>
                    <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{x.name}</button></td>
                    <td className="num" style={{ color: (x.idleShare ?? 0) >= 18 ? "var(--warn)" : undefined }}>{x.idleShare != null ? x.idleShare.toFixed(1) + "%" : "—"}</td>
                    <td className="num muted">{man(x.salesTaxIncl)}</td>
                  </tr>
                ))}
                {r.notAdopted.length === 0 && <tr><td colSpan={3} className="muted" style={{ padding: 14, textAlign: "center" }}>未導入のイニシ店はありません。</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="abc-note">※ アイドル帯構成が高い（目安18%以上＝橙）のにHH未導入＝HH導入で空き時間を集客に変える余地。稼働ヒートマップで該当時間帯を確認。</div>
        </div>
      </div>
    </div>
  );
}

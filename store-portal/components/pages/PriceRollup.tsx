"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildPriceRollup } from "@/lib/priceRollup";
import { useStore } from "@/lib/store";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { useTableSort, TableFilter, ThSort } from "../TableControls";

const nm = (s: string) => s.replace(/[\s　]/g, " ");
const man = (n: number) => (Math.abs(n) >= 1e8 ? (n / 1e8).toFixed(2) + "億" : "¥" + Math.round(n / 1e4).toLocaleString() + "万");
const num = (n: number) => Math.round(n).toLocaleString();

export default function PriceRollup() {
  const r = useMemo(() => buildPriceRollup(), []);
  const goStore = (name: string) => { useStore.getState().setFocusStore(name); if (typeof location !== "undefined") location.hash = "pricepoint"; };
  const { q, setQ, sort, toggle, view } = useTableSort(r.rows, {
    name: (x) => x.name, vzQ: (x) => x.vzQ, vzShare: (x) => x.vzShare, avgPrice: (x) => x.avgPrice,
    up50: (x) => x.up50, up100: (x) => x.up100,
  }, { text: (x) => x.name });

  const exportCsv = () => {
    const head = ["店舗", "値ごろ帯", "値ごろ帯出数", "出数構成比%", "平均単価", "+¥50粗利増", "+¥100粗利増", "全出数"];
    const body = r.rows.map((x) => [nm(x.name), x.vzLabel + "円", x.vzQ, x.vzShare.toFixed(1), Math.round(x.avgPrice), x.up50, x.up100, x.totalQ]);
    body.push(["全社 合計", "", r.totals.vzQ, "", "", r.totals.up50, r.totals.up100, ""]);
    downloadCsv(`全社値上げロールアップ_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>全社値上げロールアップ</h2>
        <span className="sp">各イニシ店の<b>値ごろ帯（最多出数の価格帯）</b>をチェーン一括で+¥50／+¥100値上げした場合の<b>粗利増</b>を全店集約。原価不変のため値上げ分は全額粗利（需要一定の短期試算）。</span>
      </div>

      <div className="card roi-card">
        <div className="roi-head">
          <span className="roi-title"><Icon name="Coins" size={15} />チェーン一括値上げの粗利インパクト</span>
          <span className="exp-bar">
            <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
            <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
          </span>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{r.totals.stores}</div><div className="roi-sum-k">対象店（イニシ）</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v">{num(r.totals.vzQ)}</div><div className="roi-sum-k">値ごろ帯 出数合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.up50)}</div><div className="roi-sum-k">+¥50 全社粗利増</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--ok)" }}>+{man(r.totals.up100)}</div><div className="roi-sum-k">+¥100 全社粗利増</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
          ※ 値ごろ帯＝各店で最も出数が集まる価格帯（客が受け入れやすい帯）。粗利増＝値上げ幅×その帯の出数。期間：{r.period}。実際は価格弾力性で出数が減る可能性がありますが、値ごろ帯は受容性が高く小幅値上げの影響が出にくいため最有力候補。店別の帯構成は<b>プライスポイント分析</b>で確認。
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">📊</span>店舗別 値上げ余地ランキング（+¥50 粗利増 大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={r.rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="店舗別 値上げ余地（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <th>値ごろ帯<small>円</small></th>
                <ThSort label="出数" k="vzQ" sort={sort} toggle={toggle} />
                <ThSort label="構成比%" k="vzShare" sort={sort} toggle={toggle} />
                <ThSort label="平均単価" k="avgPrice" sort={sort} toggle={toggle} />
                <ThSort label="+¥50粗利増" k="up50" sort={sort} toggle={toggle} />
                <ThSort label="+¥100粗利増" k="up100" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((x) => (
                <tr key={x.cd}>
                  <td className="rowh"><button className="roi-store" onClick={() => goStore(x.name)}>{nm(x.name)}</button></td>
                  <td className="num">{x.vzLabel}</td>
                  <td className="num">{num(x.vzQ)}</td>
                  <td className="num muted">{x.vzShare.toFixed(1)}%</td>
                  <td className="num muted">¥{num(x.avgPrice)}</td>
                  <td className="num roi-final" style={{ color: "var(--ok)" }}>+{man(x.up50)}</td>
                  <td className="num" style={{ color: "var(--ok)" }}>+{man(x.up100)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid var(--card-bd)", fontWeight: 800 }}>
                <td className="rowh">全社 合計</td>
                <td className="num muted">—</td>
                <td className="num">{num(r.totals.vzQ)}</td>
                <td className="num muted">—</td>
                <td className="num muted">—</td>
                <td className="num" style={{ color: "var(--ok)" }}>+{man(r.totals.up50)}</td>
                <td className="num" style={{ color: "var(--ok)" }}>+{man(r.totals.up100)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="roi-note">※ 金額は税抜。店名クリックでその店のプライスポイント分析へ。値上げは値ごろ帯に限定した短期試算で、実運用では主力商品の据え置き・松竹梅設計と併用を推奨。</div>
      </div>
    </div>
  );
}

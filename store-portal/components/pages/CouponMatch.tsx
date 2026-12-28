"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { FW_STORE_BY_CD } from "@/lib/fwStores";
import { FW_PROMO } from "@/lib/promoFw";
import { FW_PROMO_RCPT } from "@/lib/promoReceipt";
import { latestPromoMonth } from "@/lib/roi";
import { StoreName } from "../StoreName";
import { useTableSort, TableFilter, ThSort } from "../TableControls";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { Icon } from "../Icon";
import type { CouponPromo } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();

type Row = {
  cd: string; name: string; ini: boolean;
  claimed: number; actual: number; diff: number; cu: number;
  discS: number; discN: number;
  status: "一致" | "申告漏れ" | "過大申告" | "過少申告" | "実績なし";
};
const ST_COLOR: Record<Row["status"], string> = {
  "一致": "var(--ok)", "申告漏れ": "var(--crit)", "過大申告": "var(--warn)", "過少申告": "var(--warn)", "実績なし": "var(--muted)",
};

// 全社でFW_PROMOが持つ月の一覧（新しい順）
const ALL_MONTHS = Array.from(new Set(Object.values(FW_PROMO).flatMap((s) => Object.keys(s.months)))).sort().reverse();

export default function CouponMatch() {
  const coupons = (useStore((s) => s.collections.couponPromo) ?? []) as CouponPromo[];
  const months = ALL_MONTHS.length ? ALL_MONTHS : [latestPromoMonth()];
  const [month, setMonth] = useState<string>(latestPromoMonth && ALL_MONTHS.includes(latestPromoMonth()) ? latestPromoMonth() : months[0]);

  const rows = useMemo<Row[]>(() => {
    const byCd = new Map(coupons.map((c) => [c.cd, c]));
    // 申告 or 実績 or 割引 のいずれかがある店を対象
    const cds = new Set<string>([...Object.keys(FW_PROMO), ...coupons.map((c) => c.cd)]);
    const out: Row[] = [];
    for (const cd of cds) {
      const c = byCd.get(cd);
      const claimed = c?.counts?.[month] ?? 0;
      const pm = FW_PROMO[cd]?.months?.[month];
      const actual = pm?.cq ?? 0;
      const cu = pm?.cu ?? 0;
      const rc = FW_PROMO_RCPT[cd]?.months?.[month];
      const discS = rc?.discS ?? 0;
      const discN = rc?.discN ?? 0;
      if (claimed === 0 && actual === 0 && discS === 0) continue;
      const diff = claimed - actual;
      let status: Row["status"];
      if (actual > 0 && claimed === 0) status = "申告漏れ";
      else if (claimed > 0 && actual === 0) status = "実績なし";
      else if (claimed > actual * 1.1 && diff >= 3) status = "過大申告";
      else if (actual > claimed * 1.1 && diff <= -3) status = "過少申告";
      else status = "一致";
      const name = FW_STORE_BY_CD[cd]?.name ?? c?.store ?? cd;
      const ini = !!FW_STORE_BY_CD[cd]?.ini;
      out.push({ cd, name, ini, claimed, actual, diff, cu, discS, discN, status });
    }
    return out;
  }, [coupons, month]);

  const { q, setQ, sort, toggle, view } = useTableSort(rows, {
    name: (r) => r.name, claimed: (r) => r.claimed, actual: (r) => r.actual, diff: (r) => r.diff, discS: (r) => r.discS, status: (r) => r.status,
  }, { text: (r) => r.name, initialKey: "diff", initialDir: -1 });

  const sum = useMemo(() => {
    const tClaimed = rows.reduce((a, r) => a + r.claimed, 0);
    const tActual = rows.reduce((a, r) => a + r.actual, 0);
    const tDisc = rows.reduce((a, r) => a + r.discS, 0);
    const mismatch = rows.filter((r) => r.status !== "一致").length;
    const missing = rows.filter((r) => r.status === "申告漏れ").length;
    return { tClaimed, tActual, tDisc, mismatch, missing };
  }, [rows]);

  const exportCsv = () => {
    const head = ["店舗", "申告件数", "FW実績件数", "差", "クーポン実売上", "レシート割引額", "割引件数", "状態"];
    const body = view.map((r) => [r.name, r.claimed, r.actual, r.diff, r.cu, r.discS, r.discN, r.status]);
    downloadCsv(`クーポン実績突合_${month}_${todayTag()}`, [head, ...body]);
  };

  return (
    <div className="pg">
      <div className="page-head">
        <h2>クーポン実績の自動突合</h2>
        <span className="sp">本部が手入力した<b>申告クーポン件数</b>と、FWレジの<b>実績件数（cq）</b>・レシートの<b>割引額（discS）</b>を月次で突合。<b>申告漏れ・過大/過少申告</b>を自動検出します。</span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="abc-toolbar no-print" style={{ marginBottom: 10 }}>
          <label className="abc-field"><span>対象月</span>
            <select value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{m}</option>)}</select>
          </label>
        </div>
        <div className="roi-sum">
          <div className="roi-sum-c"><div className="roi-sum-v">{sum.tClaimed.toLocaleString()}</div><div className="roi-sum-k">申告件数 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--blue)" }}>{sum.tActual.toLocaleString()}</div><div className="roi-sum-k">FW実績件数 合計</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: sum.missing ? "var(--crit)" : "var(--ok)" }}>{sum.missing}</div><div className="roi-sum-k">申告漏れの店</div></div>
          <div className="roi-sum-c"><div className="roi-sum-v" style={{ color: "var(--warn)" }}>{yen(sum.tDisc)}</div><div className="roi-sum-k">レシート割引額 合計</div></div>
        </div>
        <div className="roi-note" style={{ marginTop: 8 }}>※ 申告＝媒体クーポン台帳の手入力件数、実績＝FWレジのクーポン計上件数（cq）。<b>申告漏れ</b>＝実績があるのに申告0。<b>過大/過少申告</b>＝件数差が±10%かつ3件以上。割引額はレシート上の割引原資（discS）で、原資管理・ROIの点検に。媒体別の内訳まではFW側で持たないため件数・割引額ベースの突合です。</div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎫</span>店舗別 突合（{month}・差の大きい順）</h3>
        <TableFilter q={q} setQ={setQ} count={view.length} total={rows.length} />
        <div className="roi-tblwrap" tabIndex={0} role="group" aria-label="クーポン突合（横スクロール可）" style={{ overflowX: "auto" }}>
          <table className="roi-tbl">
            <thead>
              <tr>
                <ThSort label="店舗" k="name" sort={sort} toggle={toggle} className="rowh" style={{ textAlign: "left" }} />
                <ThSort label="申告件数" k="claimed" sort={sort} toggle={toggle} />
                <ThSort label="FW実績件数" k="actual" sort={sort} toggle={toggle} />
                <ThSort label="差" k="diff" sort={sort} toggle={toggle} />
                <th>クーポン実売上</th>
                <ThSort label="レシート割引額" k="discS" sort={sort} toggle={toggle} />
                <ThSort label="状態" k="status" sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {view.map((r) => (
                <tr key={r.cd}>
                  <td className="rowh" style={{ textAlign: "left" }}><StoreName cd={r.cd} name={r.name} ini={r.ini} /></td>
                  <td className="num muted">{r.claimed.toLocaleString()}</td>
                  <td className="num" style={{ color: "var(--blue)" }}>{r.actual.toLocaleString()}</td>
                  <td className="num" style={{ color: Math.abs(r.diff) >= 3 ? "var(--crit)" : "var(--muted)" }}>{(r.diff > 0 ? "+" : "") + r.diff.toLocaleString()}</td>
                  <td className="num muted">{r.cu ? yen(r.cu) : "—"}</td>
                  <td className="num" style={{ color: "var(--warn)" }}>{r.discS ? yen(r.discS) : "—"}</td>
                  <td className="num"><span className="roi-pill" style={{ color: ST_COLOR[r.status] }}>{r.status}</span></td>
                </tr>
              ))}
              {!view.length && <tr><td colSpan={7} className="muted" style={{ padding: 16, textAlign: "center" }}>この月はクーポン申告・実績のある店舗がありません。</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="roi-note">店名クリックで店舗360°。申告漏れは媒体クーポン台帳（媒体クーポン）での件数入力を、過大申告は計上条件・媒体別の内訳を点検してください。</div>
      </div>
    </div>
  );
}

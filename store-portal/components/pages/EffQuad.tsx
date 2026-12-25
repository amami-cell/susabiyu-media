"use client";
import { useMemo } from "react";
import { Icon } from "../Icon";
import { buildEffQuad, type EqQuad } from "@/lib/effQuad";
import { downloadCsv, printPage, todayTag } from "@/lib/exportUtil";
import { StoreName } from "../StoreName";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const QUAD_LABEL: Record<EqQuad, string> = { good: "優等（原価◎・人時◎）", costOnly: "原価◎・人時△", laborOnly: "人時◎・原価△", bad: "最優先（両方△）" };
const QUAD_COLOR: Record<EqQuad, string> = { good: "var(--ok)", costOnly: "var(--blue)", laborOnly: "var(--purple)", bad: "var(--crit)" };

export default function EffQuad() {
  const r = useMemo(() => buildEffQuad(), []);

  const exportCsv = () => {
    const head = ["店舗", "イニ", "実原価率%", "人時売上高", "象限"];
    const body = r.rows.map((s) => [s.name, s.ini ? "○" : "", s.costRate, s.jiUriage, QUAD_LABEL[s.quad]]);
    downloadCsv(`原価効率x人時効率_${todayTag()}`, [head, ...body]);
  };

  // プロット座標：X=原価率（低い=左=良い）, Y=人時売上高（高い=上=良い）。余白10%。
  const padX = (r.xMax - r.xMin) * 0.1 || 1, padY = (r.yMax - r.yMin) * 0.1 || 1;
  const x0 = r.xMin - padX, x1 = r.xMax + padX, y0 = r.yMin - padY, y1 = r.yMax + padY;
  const px = (c: number) => ((c - x0) / (x1 - x0)) * 100;
  const py = (j: number) => (1 - (j - y0) / (y1 - y0)) * 100;
  const medX = px(r.medCost), medY = py(r.medJi);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>原価効率 × 人時効率 四象限</h2>
        <span className="sp">
          横軸＝<b>実原価率</b>（Infomart実仕入／左ほど低く良い）、縦軸＝<b>人時売上高</b>（FW／上ほど高く良い）で全店を4象限に配置。
          両方良い<b style={{ color: "var(--ok)" }}>優等</b>、両方悪い<b style={{ color: "var(--crit)" }}>最優先</b>を一目で分類（{r.periodLabel}・{r.rows.length}店）。
        </span>
        <span className="exp-bar" style={{ marginLeft: "auto" }}>
          <button className="exp-btn" onClick={exportCsv}><Icon name="Download" size={12} />CSV</button>
          <button className="exp-btn" onClick={printPage}><Icon name="Printer" size={12} />印刷</button>
        </span>
      </div>

      <div className="card roi-card">
        <div className="roi-sum" style={{ marginBottom: 10 }}>
          {(["good", "laborOnly", "costOnly", "bad"] as EqQuad[]).map((q) => (
            <div key={q} className="roi-sum-c"><div className="roi-sum-v" style={{ color: QUAD_COLOR[q] }}>{r.counts[q]}</div><div className="roi-sum-k">{QUAD_LABEL[q]}</div></div>
          ))}
        </div>
        <div style={{ position: "relative", width: "100%", maxWidth: 680, margin: "0 auto", aspectRatio: "1.2 / 1", background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--card-bd)" }}>
          {/* 中央値ライン */}
          <div style={{ position: "absolute", left: `${medX}%`, top: 0, bottom: 0, width: 1, background: "var(--muted)", opacity: 0.5 }} />
          <div style={{ position: "absolute", top: `${medY}%`, left: 0, right: 0, height: 1, background: "var(--muted)", opacity: 0.5 }} />
          {/* 象限ラベル */}
          <span style={{ position: "absolute", left: 6, top: 4, fontSize: 10, color: "var(--ok)" }}>優等 ◎◎</span>
          <span style={{ position: "absolute", right: 6, top: 4, fontSize: 10, color: "var(--purple)" }}>人時◎・原価△</span>
          <span style={{ position: "absolute", left: 6, bottom: 4, fontSize: 10, color: "var(--blue)" }}>原価◎・人時△</span>
          <span style={{ position: "absolute", right: 6, bottom: 4, fontSize: 10, color: "var(--crit)" }}>最優先 △△</span>
          {/* ドット */}
          {r.rows.map((s) => (
            <span key={s.cd}
              title={`${s.name}：原価率${s.costRate}% / 人時売上高${yen(s.jiUriage)}`}
              style={{ position: "absolute", left: `${px(s.costRate)}%`, top: `${py(s.jiUriage)}%`, transform: "translate(-50%,-50%)", width: 11, height: 11, borderRadius: "50%", background: QUAD_COLOR[s.quad], border: "2px solid var(--card)", boxShadow: "0 0 0 1px var(--card-bd)" }} />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", maxWidth: 680, margin: "6px auto 0", fontSize: 11, color: "var(--muted)" }}>
          <span>← 原価率 低い（良い）　中央値 {r.medCost}%　原価率 高い →</span>
          <span>人時売上高 中央値 {yen(r.medJi)}</span>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 2 }}><span className="emoji">🎯</span>象限別 店舗リスト</h3>
        <div className="grid2">
          {(["bad", "laborOnly", "costOnly", "good"] as EqQuad[]).map((q) => (
            <div key={q} className="sp-card">
              <div style={{ fontWeight: 700, color: QUAD_COLOR[q], marginBottom: 6 }}>{QUAD_LABEL[q]}（{r.counts[q]}店）</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {r.rows.filter((s) => s.quad === q).sort((a, b) => a.costRate - b.costRate).map((s) => (
                  <div key={s.cd} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><StoreName cd={s.cd} name={s.name} ini={s.ini} /></span>
                    <span style={{ color: "var(--muted)", whiteSpace: "nowrap", marginLeft: 8 }}>原価{s.costRate}% / 人時{yen(s.jiUriage)}</span>
                  </div>
                ))}
                {r.counts[q] === 0 ? <span style={{ fontSize: 12, color: "var(--faint)" }}>該当なし</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="roi-note">
          <b style={{ color: "var(--crit)" }}>最優先（右下）</b>＝原価率が高く人時売上高も低い店。原価改善と人員配置の両面で着手。<b style={{ color: "var(--ok)" }}>優等（左上）</b>の運用を横展開のお手本に。
          ※ 区分は<b>中央値での相対分類</b>です。全店が優秀でも定義上ほぼ1/4が「最優先」に入るため、<b>絶対的な赤字店の意味ではありません</b>（絶対水準は損益分岐点・P&Lで確認を）。実原価率は飲放の酒類仕入を含み高め。
          ※ profitmap(理論原価×客単価)とは別軸で、実仕入ベースの原価効率×労働生産性を見ます。
        </div>
      </div>
    </div>
  );
}

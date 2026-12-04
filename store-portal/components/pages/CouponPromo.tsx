"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useMutate } from "@/lib/useMutate";
import { Icon } from "../Icon";
import { COUPON_MONTHS } from "@/lib/couponData";
import { ABC_REAL } from "@/lib/abcReal";
import type { CouponPromo as CP } from "@/lib/types";

const yen = (n: number) => "¥" + Math.round(n).toLocaleString();
const man = (n: number) => "¥" + (Math.round(n / 1e3) / 10).toLocaleString() + "万";
const mLabel = (m: string) => parseInt(m.slice(5), 10) + "月";

// 宴会関与売上(税抜) = ABC分析の「宴会・コース」＋「飲み放題」当月売上（FW部門未設定のためメニュー名分類ベース）
function enkaiSales(store: string, monthIdx: number): number {
  const y = ABC_REAL[store];
  if (!y) return 0;
  const e = y.enkai?.[monthIdx]?.uriage ?? 0;
  const n = y.nomihodai?.[monthIdx]?.uriage ?? 0;
  return e + n;
}

const MEDIA: { key: keyof CP; label: string }[] = [
  { key: "tabelog", label: "食べログ" },
  { key: "gnavi", label: "ぐるなび" },
  { key: "hotpepper", label: "ホットペッパー" },
  { key: "google", label: "Google／その他" },
];

export default function CouponPromo() {
  const rows = (useStore((s) => s.collections.couponPromo) ?? []) as CP[];
  const mutate = useMutate();
  const [month, setMonth] = useState(COUPON_MONTHS[COUPON_MONTHS.length - 1]);
  const monthIdx = COUPON_MONTHS.indexOf(month);
  const [editId, setEditId] = useState<string | null>(null);

  // 当月サマリー（全店合計）
  const sum = useMemo(() => {
    let coupon = 0, enkai = 0, uses = 0, filled = 0;
    for (const r of rows) {
      const u = r.counts?.[month] ?? 0;
      coupon += u * (r.kyakutanka || 0);
      enkai += enkaiSales(r.store, monthIdx);
      uses += u;
      if (r.tabelog || r.gnavi || r.hotpepper || r.google || r.enkaiPlan) filled++;
    }
    return { coupon, enkai, uses, filled };
  }, [rows, month, monthIdx]);

  return (
    <div className="pg">
      <div className="page-head">
        <h2>媒体クーポン</h2>
        <span className="sp">イニシエート全{rows.length}店 · 媒体クーポン／宴会の打ち出しと、月別の関与売上</span>
      </div>

      {/* ツールバー：対象月 */}
      <div className="abc-toolbar" style={{ marginBottom: 12 }}>
        <label className="abc-field">
          <span>対象月</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            {COUPON_MONTHS.map((m) => <option key={m} value={m}>{mLabel(m)}</option>)}
          </select>
        </label>
        <span className="muted" style={{ fontSize: 12.5, alignSelf: "center" }}>
          2026年（FW実データ連動）
        </span>
      </div>

      {/* 当月サマリー */}
      <div className="cp-kpis">
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Ticket" size={14} />クーポン関与売上（{mLabel(month)}・全店）</div>
          <div className="cp-kpi-v">{man(sum.coupon)}</div>
          <div className="cp-kpi-s">利用 {sum.uses.toLocaleString()} 件 × 各店客単価</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="Presentation" size={14} />宴会関与売上（{mLabel(month)}・全店・税抜）</div>
          <div className="cp-kpi-v">{man(sum.enkai)}</div>
          <div className="cp-kpi-s">FW「宴会・コース＋飲み放題」当月売上</div>
        </div>
        <div className="card cp-kpi">
          <div className="cp-kpi-h"><Icon name="ClipboardCheck" size={14} />打ち出し登録済み</div>
          <div className="cp-kpi-v">{sum.filled}<span style={{ fontSize: 15, color: "var(--muted)" }}> / {rows.length} 店</span></div>
          <div className="cp-kpi-s">クーポン・宴会いずれか登録済み</div>
        </div>
      </div>

      <p className="cp-note">
        ※ <b>クーポン関与売上＝当月のクーポン利用件数（手入力）× 各店の客単価（FW税込・期間平均）</b>。
        <b>宴会関与売上＝ABC分析の「宴会・コース」＋「飲み放題」当月売上（税抜）</b>を自動参照。
        FW部門が未設定のため宴会はメニュー名で分類しており、宴会をコース/飲み放題メニューで登録している店のみ数字が出ます。
        打ち出し文・利用件数は各店カードの「編集」から更新できます（保存すると全員に反映）。
      </p>

      {/* 店舗カード */}
      <div className="cp-list">
        {rows.map((r) => {
          const uses = r.counts?.[month] ?? 0;
          const couponSales = uses * (r.kyakutanka || 0);
          const enkai = enkaiSales(r.store, monthIdx);
          const editing = editId === r.id;
          return (
            <div key={r.id} className="card cp-card">
              <div className="cp-card-h">
                <div>
                  <span className="cp-store">{r.store}</span>
                  <span className="cp-cd">cd {r.cd} · 客単価 {yen(r.kyakutanka)}</span>
                </div>
                <button className="cp-edit" onClick={() => setEditId(editing ? null : r.id)}>
                  <Icon name={editing ? "ClipboardCheck" : "FilePenLine"} size={13} />{editing ? "閉じる" : "編集"}
                </button>
              </div>

              {/* 当月の関与売上 */}
              <div className="cp-metrics">
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン利用件数（{mLabel(month)}）</span>
                  <input
                    type="number" min={0} className="cp-num" value={uses}
                    onChange={(e) => {
                      const v = Math.max(0, parseInt(e.target.value || "0", 10) || 0);
                      const counts = { ...(r.counts || {}), [month]: v };
                      mutate("couponPromo", r.id, { counts, updatedAt: new Date().toISOString().slice(0, 10) });
                    }}
                  />
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">クーポン関与売上（{mLabel(month)}）</span>
                  <span className="cp-metric-v" style={{ color: "var(--purple)" }}>{yen(couponSales)}</span>
                </div>
                <div className="cp-metric">
                  <span className="cp-metric-l">宴会関与売上（{mLabel(month)}・税抜）</span>
                  <span className="cp-metric-v" style={{ color: "var(--blue)" }}>{enkai > 0 ? yen(enkai) : "—"}</span>
                </div>
              </div>

              {/* 打ち出し内容 */}
              {!editing ? (
                <div className="cp-body">
                  <div className="cp-sub">クーポン打ち出し</div>
                  {MEDIA.map((m) => {
                    const val = (r[m.key] as string) || "";
                    return (
                      <div key={m.key} className="cp-line">
                        <span className="cp-tag">{m.label}</span>
                        <span className={"cp-val" + (val ? "" : " muted")}>{val || "未登録"}</span>
                      </div>
                    );
                  })}
                  <div className="cp-sub" style={{ marginTop: 8 }}>宴会打ち出し</div>
                  <div className="cp-line">
                    <span className="cp-tag">宴会・コース</span>
                    <span className={"cp-val" + (r.enkaiPlan ? "" : " muted")}>{r.enkaiPlan || "未登録"}</span>
                  </div>
                  {r.sources && <div className="cp-src">出典: {r.sources}</div>}
                </div>
              ) : (
                <EditForm row={r} onSave={(patch) => { mutate("couponPromo", r.id, { ...patch, updatedAt: new Date().toISOString().slice(0, 10) }); setEditId(null); }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EditForm({ row, onSave }: { row: CP; onSave: (patch: Partial<CP>) => void }) {
  const [f, setF] = useState({
    tabelog: row.tabelog, gnavi: row.gnavi, hotpepper: row.hotpepper,
    google: row.google, enkaiPlan: row.enkaiPlan, sources: row.sources,
  });
  const upd = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  return (
    <div className="cp-form">
      {MEDIA.map((m) => (
        <label key={m.key} className="cp-fld">
          <span>{m.label} クーポン</span>
          <input value={(f as never)[m.key] as string} onChange={(e) => upd(m.key as keyof typeof f, e.target.value)} placeholder="例：ご来店で生ビール1杯無料 / 10%OFF" />
        </label>
      ))}
      <label className="cp-fld">
        <span>宴会・コース打ち出し</span>
        <textarea rows={2} value={f.enkaiPlan} onChange={(e) => upd("enkaiPlan", e.target.value)} placeholder="例：忘年会コース 飲み放題120分付 4,000円〜" />
      </label>
      <label className="cp-fld">
        <span>出典URL・メモ</span>
        <input value={f.sources} onChange={(e) => upd("sources", e.target.value)} placeholder="確認した媒体ページのURL等" />
      </label>
      <div className="cp-form-foot">
        <button className="cp-save" onClick={() => onSave(f)}><Icon name="ClipboardCheck" size={13} />保存</button>
      </div>
    </div>
  );
}

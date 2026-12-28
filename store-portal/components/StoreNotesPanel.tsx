"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useCreate, useMutate } from "@/lib/useMutate";
import { FW_STORES, FW_STORE_BY_CD } from "@/lib/fwStores";
import { Icon } from "./Icon";
import type { StoreNote } from "@/lib/types";

const KINDS: StoreNote["kind"][] = ["メモ", "申し送り", "依頼"];
const nm = (s: string) => s.replace(/[\s　]/g, " ");
const fmtDate = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? iso : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

// 店舗メモ・申し送りの共有パネル。cd 指定時はその店に固定（店舗360°/カルテ埋め込み用）、
// 未指定時は店舗選択つきの共有ボード（スタンドアロンページ用）。永続化は collections.storeNotes（サーバー共有）。
export function StoreNotesPanel({ cd, compact = false }: { cd?: string; compact?: boolean }) {
  const notesAll = (useStore((s) => s.collections.storeNotes) ?? []) as StoreNote[];
  const user = useStore((s) => s.collections.user);
  const create = useCreate();
  const mutate = useMutate();

  const [text, setText] = useState("");
  const [kind, setKind] = useState<StoreNote["kind"]>("メモ");
  const [pickCd, setPickCd] = useState<string>(cd ?? "");
  const [onlyOpen, setOnlyOpen] = useState(false);

  const targetCd = cd ?? pickCd;
  const list = useMemo(() => {
    let r = cd ? notesAll.filter((n) => n.cd === cd) : [...notesAll];
    if (onlyOpen) r = r.filter((n) => !n.done);
    return r.sort((a, b) => (Number(b.pinned ?? 0) - Number(a.pinned ?? 0)) || (b.date < a.date ? -1 : 1));
  }, [notesAll, cd, onlyOpen]);

  const add = async () => {
    const t = text.trim();
    if (!t || !targetCd) return;
    const store = FW_STORE_BY_CD[targetCd]?.name ?? targetCd;
    const note: StoreNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cd: targetCd, store, text: t, kind, author: user?.name ?? "本部", date: new Date().toISOString(),
    };
    const ok = await create("storeNotes", note);
    if (ok) setText("");
  };

  return (
    <div className="sn-panel">
      <div className="sn-form">
        {!cd && (
          <select className="sn-sel" value={pickCd} onChange={(e) => setPickCd(e.target.value)} aria-label="店舗を選択">
            <option value="">店舗を選択…</option>
            {FW_STORES.map((s) => <option key={s.cd} value={s.cd}>{nm(s.name)}</option>)}
          </select>
        )}
        <select className="sn-sel sn-kind" value={kind} onChange={(e) => setKind(e.target.value as StoreNote["kind"])} aria-label="種別">
          {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <input
          className="sn-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add(); }}
          placeholder={targetCd ? "メモ・申し送りを入力（⌘+Enterで追加）" : "先に店舗を選択してください"}
          aria-label="メモ入力"
          disabled={!targetCd}
        />
        <button className="exp-btn sn-add" onClick={add} disabled={!text.trim() || !targetCd}><Icon name="Plus" size={12} />追加</button>
      </div>

      <div className="sn-filter">
        <label className="sn-chk"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />未対応のみ</label>
        <span className="sn-cnt">{list.length}件</span>
      </div>

      <div className={`sn-list${compact ? " sn-compact" : ""}`}>
        {list.map((n) => (
          <div key={n.id} className={`sn-item${n.done ? " sn-done" : ""}${n.pinned ? " sn-pinned" : ""}`}>
            <div className="sn-it-head">
              <span className={`sn-kindtag sn-k-${n.kind ?? "メモ"}`}>{n.kind ?? "メモ"}</span>
              {!cd && <span className="sn-it-store">{nm(n.store)}</span>}
              <span className="sn-it-meta">{n.author}・{fmtDate(n.date)}</span>
              <span className="sn-it-acts">
                <button className="sn-ibtn" title="ピン留め" aria-label="ピン留め" onClick={() => mutate("storeNotes", n.id, { pinned: !n.pinned })}>{n.pinned ? "📌" : "📍"}</button>
                <button className="sn-ibtn" title={n.done ? "未対応に戻す" : "対応済みにする"} aria-label="対応済み切替" onClick={() => mutate("storeNotes", n.id, { done: !n.done })}>{n.done ? "↩︎" : "✓"}</button>
              </span>
            </div>
            <div className="sn-it-text">{n.text}</div>
          </div>
        ))}
        {!list.length && <div className="muted" style={{ fontSize: 12, padding: "6px 2px" }}>{cd ? "この店舗のメモはまだありません。" : "メモはまだありません。"}</div>}
      </div>
    </div>
  );
}

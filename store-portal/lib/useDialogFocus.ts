"use client";
import { useEffect, type RefObject } from "react";

// ダイアログ/ドロワー共通のフォーカス制御（アクセシビリティ）。
// active になったら ref 内へフォーカスを移し（Esc 等がダイアログに届くように）、
// Tab を端で巡回させて外へ出さず（フォーカストラップ）、非 active に戻ったら
// 開く直前のフォーカス要素（トリガー）へ復帰する。
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useDialogFocus(ref: RefObject<HTMLElement>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    const restore = (document.activeElement as HTMLElement | null) ?? null;

    const focusables = () =>
      Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );

    // 開いたらフォーカスを中へ：フォーム入力があればその先頭、無ければ最初のフォーカス可能要素、
    // それも無ければダイアログ本体（×ボタンよりも入力を優先してすぐ記入できるように）
    const t = window.setTimeout(() => {
      if (!root) return;
      const field = Array.from(root.querySelectorAll<HTMLElement>("input:not([disabled]),select:not([disabled]),textarea:not([disabled])"))
        .find((el) => el.offsetParent !== null);
      (field ?? focusables()[0] ?? root).focus();
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !root) return;
      const f = focusables();
      if (!f.length) { e.preventDefault(); root.focus(); return; }
      const first = f[0], last = f[f.length - 1], act = document.activeElement as HTMLElement;
      if (e.shiftKey && (act === first || act === root)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
    };
    root?.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(t);
      root?.removeEventListener("keydown", onKey);
      // 閉じたらトリガーへフォーカスを戻す
      if (restore && restore !== document.body && typeof restore.focus === "function") {
        window.setTimeout(() => restore.focus(), 0);
      }
    };
  }, [ref, active]);
}

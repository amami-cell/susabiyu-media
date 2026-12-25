"use client";
import { Icon } from "./Icon";

// 選択中/対象の店舗を、どのページからでも統一の店舗360°ドロワーで開くための小さな横断ボタン。
// cd が未指定・空・"all" のときは何も描画しない（全社表示などで誤作動させない）。
export function Store360Button({
  cd,
  label = "店舗360°",
  title,
}: {
  cd?: string | null;
  label?: string;
  title?: string;
}) {
  if (!cd || cd === "all") return null;
  return (
    <button
      type="button"
      className="s360-btn no-print"
      title={title ?? "この店舗の360°分析（集客/客単価/原価/曜日/ROI/実FL/メモ）を開く"}
      onClick={() => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }))}
    >
      <Icon name="Search" size={12} />
      {label}
    </button>
  );
}

"use client";
// CSVダウンロード／印刷の共通ユーティリティ（会議資料化・エクスポート E）。

// 2次元配列をCSVにしてダウンロード。Excelで文字化けしないよう BOM 付き・CRLF。
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    let s = String(v ?? "");
    // CSVインジェクション対策：数式として解釈されうる先頭文字(= + - @ TAB CR)を無効化
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : filename + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 印刷（ブラウザの印刷ダイアログ。@media print でサイドバー等を隠す）
export function printPage() {
  if (typeof window !== "undefined") window.print();
}

// 日付サフィックス（ファイル名用）
export const todayTag = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");

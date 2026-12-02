"use client";
import { downloadCsv, type CsvCell } from "@/lib/csv";
import { Icon } from "./Icon";

// テーブル右上などに置くCSV書き出しボタン。rows は呼び出し時に評価（最新の並び/絞り込みを反映）。
export default function ExportCsv({ filename, rows, label = "CSV" }: { filename: string; rows: () => CsvCell[][]; label?: string }) {
  return (
    <button className="csv-btn" onClick={() => downloadCsv(filename, rows())} title="表をCSVでダウンロード（Excelで開けます）">
      <Icon name="Download" size={13} />{label}
    </button>
  );
}

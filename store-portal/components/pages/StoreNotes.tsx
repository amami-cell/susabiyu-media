"use client";
import { StoreNotesPanel } from "../StoreNotesPanel";

// 店舗メモ・申し送りの共有ボード（本部⇄店舗）。店舗360°ドロワーからも同じデータを編集できる。
export default function StoreNotes() {
  return (
    <div className="pg">
      <div className="page-head">
        <h2>店舗メモ・申し送り</h2>
        <span className="sp">店舗ごとの<b>メモ・申し送り・依頼</b>を本部と店舗で共有。ピン留め・対応済みの管理ができます。店舗360°ドロワーからも同じメモを編集できます。</span>
      </div>
      <div className="card">
        <StoreNotesPanel />
      </div>
    </div>
  );
}

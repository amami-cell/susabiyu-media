"use client";
// 分析テーブルの店名をクリックで店舗360°（Spotlightドロワー）を開く共通ボタン。
// どのページのランキング／表からでも、店名クリックでその店の原因究明（集客/客単価/原価/曜日/ROI）へ即ジャンプできる。
export function StoreName({ cd, name, ini, badge = "ini" }: { cd: string; name: string; ini?: boolean; badge?: string }) {
  const open = () => window.dispatchEvent(new CustomEvent("spotlight:store", { detail: cd }));
  return (
    <button type="button" className="roi-store" onClick={open} aria-label={`${name} の店舗360°を開く`}>
      {name}
      {ini ? <span className="roi-badge" style={{ marginLeft: 5 }}>{badge}</span> : null}
    </button>
  );
}

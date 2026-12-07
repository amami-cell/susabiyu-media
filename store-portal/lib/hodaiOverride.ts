// 独自タグ運用の店舗の放題経済性を手動定義（FW明細から算出・要再集計時に更新）。
// 一般店（放）/飲) or 原価内包）は hodaiCalc.ts が自動算出するため不要。ここは例外のみ。
//
// 税抜。costPerHead=一人原価, costRatio=原価率(%)。null=FW上は判別不可（要店長/FW確認）。
export type OverridePlan = {
  nm: string; kind: string; uses: number;
  priceX: number; costPerHead: number | null; costRatio: number | null;
};
export type HodaiOverride = {
  plans: OverridePlan[];
  food?: number | null; drink?: number | null;
  foodQtyPerHead?: number | null; foodUnitCost?: number | null;   // 一人出品数(皿) / 一皿原価
  drinkQtyPerHead?: number | null; drinkUnitCost?: number | null; // 一人出杯数(杯) / 一杯原価
  note: string;
};

export const HODAI_OVERRIDE: Record<string, HodaiOverride> = {
  // CRAFTMAN UMAMI (0001131) … 1店舗で複数の放題。独自タグ運用:
  //   ☆=食べ放題スタンダード料理 / ★=プレミアム料理 / F)=飲み放題ドリンク / ア)ケ)=アフタヌーン。
  //   【ランチ】パン食べ放題（プラン行に原価内包 cr50%/37.5%）。
  //   【ディナー】食べ放題＝スタンダード＋プレミアムを合算で原価算出（店長方針）。
  //     合算: 料理原価(☆1,687,137＋★556,693)=2,243,830 ÷ 利用(2,019＋773)=2,792 → 一人¥804
  //     売価(税抜) (6,662,700＋3,323,900)÷2,792=¥3,577 → 原価率22.5% ／ 出品13,133皿=4.7皿/人・¥171/皿
  //   ドリンクは別売の飲み放題: F)原価1,854,913÷利用5,736=¥323/人（19,859杯=3.5杯/人・¥93/杯）。
  "0001131": {
    plans: [
      { nm: "【ディナー】食べ放題（スタンダード＋プレミアム合算・料理）", kind: "tabe", uses: 2792, priceX: 3577, costPerHead: 804, costRatio: 22.5 },
      { nm: "【ランチ】60分 パン食べ放題＆ドリンクバー", kind: "pan", uses: 3428, priceX: 500, costPerHead: 250, costRatio: 50.0 },
      { nm: "【ランチ】無制限 パン食べ放題＆ドリンクバー", kind: "pan", uses: 1611, priceX: 800, costPerHead: 300, costRatio: 37.5 },
      { nm: "飲み放題（各種・別売）", kind: "nomi", uses: 5736, priceX: 1089, costPerHead: 323, costRatio: 29.7 },
    ],
    food: 804, drink: 323,
    foodQtyPerHead: 4.7, foodUnitCost: 171,
    drinkQtyPerHead: 3.5, drinkUnitCost: 93,
    note:
      "UMAMIは1店舗に【ランチ】パン食べ放題と【ディナー】食べ放題が併存。" +
      "パン食べ放題はプラン行に原価内包(FW原価率50%/37.5%)。" +
      "ディナー食べ放題はスタンダード＋プレミアムを合算で算出（一人原価¥804・原価率22.5%・4.7皿/人）。" +
      "ドリンクは別売の飲み放題(¥323/人・3.5杯/人)。※一人原価の見出しは食べ放題(料理)のみ、飲み放題は別売。",
  },
};

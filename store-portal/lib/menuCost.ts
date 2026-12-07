// 自動生成: FW メニュー明細＋原価（scripts/fw-menu-cost-collect.mjs）。手動編集しない。
// 期間通算の fn28 ABC明細から、放題プラン／料理原価(放）)／ドリンク原価(飲）)／0円原価商品 を抽出。
// kind: tabenomi=食べ飲み放題, nomi=単品飲み放題, tabe=食べ放題(食事), pan=パン食べ放題, ext=放題延長。
// foodCost/drinkCost=原価合計(税抜), zeroCost=原価0かつ売上>0の商品(原価未設定の疑い・料金行は除外)。
export type HodaiPlan = { nm: string; uses: number; salesIn: number; cost: number; cr: number; kind: string };
export type ZeroCostItem = { nm: string; q: number; u: number; dept: string };
export type MenuCostStore = { period: string; plans: HodaiPlan[]; foodCost: number; foodQty: number; drinkCost: number; drinkQty: number; consumedCost: number; consumedQty: number; zeroCostCount: number; zeroCostSum: number; zeroCost: ZeroCostItem[]; collectedAt: string };
export const FW_MENU_COST: Record<string, MenuCostStore> = {
 "0001006": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題1000円",
    "uses": 4514,
    "salesIn": 4107740,
    "cost": 213227,
    "cr": 5.19,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題1000円",
    "uses": 4077,
    "salesIn": 4045230,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "CP）飲み放題800円",
    "uses": 1565,
    "salesIn": 1139320,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題800円",
    "uses": 294,
    "salesIn": 214032,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 4077295,
  "consumedQty": 53610,
  "zeroCostCount": 26,
  "zeroCostSum": 996637,
  "zeroCost": [
   {
    "nm": "忘年会(刺身)4500円",
    "q": 59,
    "u": 187738,
    "dept": ""
   },
   {
    "nm": "インバウンド2500円",
    "q": 75,
    "u": 170475,
    "dept": ""
   },
   {
    "nm": "ふぐ皮ポン酢",
    "q": 209,
    "u": 110352,
    "dept": ""
   },
   {
    "nm": "インバウンド2200円",
    "q": 55,
    "u": 110000,
    "dept": ""
   },
   {
    "nm": "インバウンド2750円",
    "q": 44,
    "u": 110000,
    "dept": ""
   },
   {
    "nm": "インバウンド1800円",
    "q": 66,
    "u": 108042,
    "dept": ""
   },
   {
    "nm": "インバウンド1950",
    "q": 28,
    "u": 49644,
    "dept": ""
   },
   {
    "nm": "はもの天ぷら",
    "q": 46,
    "u": 40480,
    "dept": ""
   },
   {
    "nm": "インバウンド2990円",
    "q": 15,
    "u": 24555,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボールニッカフロンティア",
    "q": 56,
    "u": 19880,
    "dept": ""
   },
   {
    "nm": "なみだ巻き",
    "q": 55,
    "u": 14025,
    "dept": ""
   },
   {
    "nm": "イカきゅう巻き",
    "q": 40,
    "u": 13235,
    "dept": ""
   },
   {
    "nm": "にごりもも酒",
    "q": 57,
    "u": 9690,
    "dept": ""
   },
   {
    "nm": "蟹みそ軍艦",
    "q": 17,
    "u": 5882,
    "dept": ""
   },
   {
    "nm": "茜霧島",
    "q": 27,
    "u": 4590,
    "dept": ""
   },
   {
    "nm": "ISAINA",
    "q": 24,
    "u": 4080,
    "dept": ""
   },
   {
    "nm": "持込料",
    "q": 4,
    "u": 4000,
    "dept": ""
   },
   {
    "nm": "TG同食975",
    "q": 2,
    "u": 1774,
    "dept": ""
   },
   {
    "nm": "レモン冷酒",
    "q": 6,
    "u": 1740,
    "dept": ""
   },
   {
    "nm": "社氏鑑",
    "q": 5,
    "u": 1730,
    "dept": ""
   },
   {
    "nm": "山田錦ワンカップ",
    "q": 4,
    "u": 1384,
    "dept": ""
   },
   {
    "nm": "白鶴大吟醸ワンカップ",
    "q": 4,
    "u": 1384,
    "dept": ""
   },
   {
    "nm": "ガイド同食 900円",
    "q": 1,
    "u": 819,
    "dept": ""
   },
   {
    "nm": "白鶴まる純米酒ワンカップ",
    "q": 2,
    "u": 692,
    "dept": ""
   },
   {
    "nm": "白鶴しぼりたて新酒ワンカップ",
    "q": 1,
    "u": 346,
    "dept": ""
   },
   {
    "nm": "炙り",
    "q": 2,
    "u": 100,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001015": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "飲み放題",
    "uses": 2472,
    "salesIn": 2249520,
    "cost": 907224,
    "cr": 40.32,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 737,
    "salesIn": 0,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 2924742,
  "consumedQty": 97047,
  "zeroCostCount": 22,
  "zeroCostSum": 11335196,
  "zeroCost": [
   {
    "nm": "ツアー",
    "q": 4230,
    "u": 9677434,
    "dept": ""
   },
   {
    "nm": "ツアー1800円",
    "q": 566,
    "u": 926542,
    "dept": ""
   },
   {
    "nm": "◆ダブル",
    "q": 2035,
    "u": 345950,
    "dept": ""
   },
   {
    "nm": "ツアー1650円",
    "q": 168,
    "u": 252000,
    "dept": ""
   },
   {
    "nm": "添乗員半額",
    "q": 57,
    "u": 57453,
    "dept": ""
   },
   {
    "nm": "ジムビーム",
    "q": 199,
    "u": 33830,
    "dept": ""
   },
   {
    "nm": "◆ダブル",
    "q": 19,
    "u": 13300,
    "dept": ""
   },
   {
    "nm": "◆ダブル",
    "q": 8,
    "u": 8000,
    "dept": ""
   },
   {
    "nm": "にごりもも酒",
    "q": 21,
    "u": 3570,
    "dept": ""
   },
   {
    "nm": "いちごサワー",
    "q": 19,
    "u": 3230,
    "dept": ""
   },
   {
    "nm": "ピンクグレープサワー",
    "q": 15,
    "u": 2550,
    "dept": ""
   },
   {
    "nm": "メロンサワー",
    "q": 14,
    "u": 2380,
    "dept": ""
   },
   {
    "nm": "柚子サワー",
    "q": 13,
    "u": 2210,
    "dept": ""
   },
   {
    "nm": "にごり酒",
    "q": 12,
    "u": 2040,
    "dept": ""
   },
   {
    "nm": "他 逸品料理",
    "q": 2,
    "u": 1500,
    "dept": ""
   },
   {
    "nm": "他 酒の肴",
    "q": 2,
    "u": 1090,
    "dept": ""
   },
   {
    "nm": "他 寿司",
    "q": 3,
    "u": 840,
    "dept": ""
   },
   {
    "nm": "他 日本酒",
    "q": 2,
    "u": 479,
    "dept": ""
   },
   {
    "nm": "他 カクテル",
    "q": 2,
    "u": 258,
    "dept": ""
   },
   {
    "nm": "他 ソフトドリンク",
    "q": 1,
    "u": 200,
    "dept": ""
   },
   {
    "nm": "他 ビール",
    "q": 3,
    "u": 170,
    "dept": ""
   },
   {
    "nm": "他 サワー",
    "q": 1,
    "u": 170,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001069": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題",
    "uses": 937,
    "salesIn": 1022267,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 285,
    "salesIn": 310935,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "TR飲み放題",
    "uses": 220,
    "salesIn": 215600,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題980円",
    "uses": 214,
    "salesIn": 209720,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題980円",
    "uses": 187,
    "salesIn": 183260,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "TR飲み放題",
    "uses": 55,
    "salesIn": 53900,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題３時間",
    "uses": 51,
    "salesIn": 55641,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "HP飲み放題",
    "uses": 49,
    "salesIn": 48020,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "GN飲み放題",
    "uses": 8,
    "salesIn": 7840,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "HP飲み放題",
    "uses": 6,
    "salesIn": 5880,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 602022,
  "consumedQty": 8223,
  "zeroCostCount": 4,
  "zeroCostSum": 128653,
  "zeroCost": [
   {
    "nm": "その他フード",
    "q": 9,
    "u": 76156,
    "dept": ""
   },
   {
    "nm": "フードフリー",
    "q": 9,
    "u": 50046,
    "dept": ""
   },
   {
    "nm": "その他ドリンク",
    "q": 5,
    "u": 2014,
    "dept": ""
   },
   {
    "nm": "幸蝦",
    "q": 1,
    "u": 437,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001097": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題",
    "uses": 8478,
    "salesIn": 7714980,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コースプレミアム飲み放題",
    "uses": 2960,
    "salesIn": 3768080,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1280円飲み放題",
    "uses": 2809,
    "salesIn": 3269676,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "500円飲み放題",
    "uses": 2218,
    "salesIn": 1009190,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1680円プレミアム飲み放題",
    "uses": 275,
    "salesIn": 420200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "800円飲み放題",
    "uses": 246,
    "salesIn": 179088,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題延長300円",
    "uses": 12,
    "salesIn": 3276,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "1980当日プレミアム飲み放題",
    "uses": 7,
    "salesIn": 12600,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 6199781,
  "consumedQty": 66387,
  "zeroCostCount": 13,
  "zeroCostSum": 757274,
  "zeroCost": [
   {
    "nm": "ドリンク",
    "q": 156,
    "u": 265493,
    "dept": ""
   },
   {
    "nm": "1580円当日単品飲放",
    "q": 97,
    "u": 139389,
    "dept": ""
   },
   {
    "nm": "前菜盛り合わせ",
    "q": 78,
    "u": 121680,
    "dept": ""
   },
   {
    "nm": "コロナ セロ（ノンアルコール）",
    "q": 141,
    "u": 84600,
    "dept": ""
   },
   {
    "nm": "プロジェクター貸出3000",
    "q": 16,
    "u": 42284,
    "dept": ""
   },
   {
    "nm": "フード",
    "q": 36,
    "u": 33289,
    "dept": ""
   },
   {
    "nm": "前菜盛り合わせ",
    "q": 13,
    "u": 30420,
    "dept": ""
   },
   {
    "nm": "持ち込み料",
    "q": 9,
    "u": 12279,
    "dept": ""
   },
   {
    "nm": "ジンジャー割り",
    "q": 109,
    "u": 10900,
    "dept": ""
   },
   {
    "nm": "トニック割り",
    "q": 84,
    "u": 8400,
    "dept": ""
   },
   {
    "nm": "ジンジャーエール割り",
    "q": 39,
    "u": 3900,
    "dept": ""
   },
   {
    "nm": "マイク貸出",
    "q": 4,
    "u": 3640,
    "dept": ""
   },
   {
    "nm": "コーラ割り",
    "q": 10,
    "u": 1000,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001111": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "単品飲み放題￥800",
    "uses": 4076,
    "salesIn": 3260800,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題800円",
    "uses": 2651,
    "salesIn": 2120800,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題500円",
    "uses": 449,
    "salesIn": 224500,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題500円",
    "uses": 306,
    "salesIn": 153306,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "【コスパ最強！】超満足食べ飲み放題！",
    "uses": 278,
    "salesIn": 728082,
    "cost": 0,
    "cr": 0,
    "kind": "tabenomi"
   },
   {
    "nm": "【禁断の解禁】超プレミアム食べ飲み放題！",
    "uses": 186,
    "salesIn": 571578,
    "cost": 0,
    "cr": 0,
    "kind": "tabenomi"
   },
   {
    "nm": "飲み放題30分延長￥400円",
    "uses": 72,
    "salesIn": 28800,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "単品飲み放題800円",
    "uses": 19,
    "salesIn": 13832,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題30分延長400円",
    "uses": 8,
    "salesIn": 3200,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   }
  ],
  "foodCost": 293339,
  "foodQty": 3011,
  "drinkCost": 2283765,
  "drinkQty": 34197,
  "consumedCost": 2593760,
  "consumedQty": 38735,
  "zeroCostCount": 10,
  "zeroCostSum": 58510,
  "zeroCost": [
   {
    "nm": "バター醤油",
    "q": 538,
    "u": 26900,
    "dept": ""
   },
   {
    "nm": "のり塩",
    "q": 332,
    "u": 16600,
    "dept": ""
   },
   {
    "nm": "明太子粉",
    "q": 96,
    "u": 4800,
    "dept": ""
   },
   {
    "nm": "その他フード",
    "q": 30,
    "u": 3556,
    "dept": ""
   },
   {
    "nm": "ジンジャー",
    "q": 47,
    "u": 2350,
    "dept": ""
   },
   {
    "nm": "カンジャンケジャン",
    "q": 3,
    "u": 1200,
    "dept": ""
   },
   {
    "nm": "ドリンクフリー",
    "q": 6,
    "u": 1138,
    "dept": ""
   },
   {
    "nm": "その他フード",
    "q": 9,
    "u": 868,
    "dept": ""
   },
   {
    "nm": "コーラ",
    "q": 15,
    "u": 750,
    "dept": ""
   },
   {
    "nm": "フードフリー",
    "q": 5,
    "u": 348,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001131": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "【60分】パン食べ放題＆ドリンクバー",
    "uses": 3428,
    "salesIn": 1714000,
    "cost": 857000,
    "cr": 50,
    "kind": "pan"
   },
   {
    "nm": "☆食べ放題スタンダード",
    "uses": 2019,
    "salesIn": 6662700,
    "cost": 0,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "無制限パン食べ放題＆ドリンクバー",
    "uses": 1611,
    "salesIn": 1288800,
    "cost": 483300,
    "cr": 37.5,
    "kind": "pan"
   },
   {
    "nm": "1870円飲み放題",
    "uses": 950,
    "salesIn": 1615000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "限定クーポン ソフトドリンク飲み放題無料",
    "uses": 848,
    "salesIn": 0,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "★食べ放題プレミアム",
    "uses": 773,
    "salesIn": 3323900,
    "cost": 0,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "770円ソフトドリンク飲み放題",
    "uses": 646,
    "salesIn": 452200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "食）アルコール付き飲み放題",
    "uses": 503,
    "salesIn": 603600,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1320円飲み放題",
    "uses": 350,
    "salesIn": 420000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "食）クラフトビール付き飲み放題",
    "uses": 314,
    "salesIn": 533800,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "食）ソフトドリンク飲み放題",
    "uses": 206,
    "salesIn": 144200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "★コース飲み放題(サントリ生 クラフト)",
    "uses": 158,
    "salesIn": 154676,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "★コース飲み放題(サントリー生付き)",
    "uses": 153,
    "salesIn": 83265,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "限定クーポン ソフトドリンク飲み放題無料",
    "uses": 60,
    "salesIn": 0,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "小)385円ｿﾌﾄﾄﾞﾘﾝｸ飲み放題",
    "uses": 19,
    "salesIn": 6650,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "☆小)食べ放題ｽﾀﾝﾀﾞｰﾄﾞ(半額)",
    "uses": 6,
    "salesIn": 9900,
    "cost": 0,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "★小)食べ放題ﾌﾟﾚﾐｱﾑ(半眼)",
    "uses": 5,
    "salesIn": 10750,
    "cost": 0,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "【ｳﾏﾐ】忘年会特典 飲み放題880円",
    "uses": 4,
    "salesIn": 3200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "OZ）スタンダード食べ放題",
    "uses": 2,
    "salesIn": 7260,
    "cost": 0,
    "cr": 0,
    "kind": "tabe"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 5505401,
  "consumedQty": 81703,
  "zeroCostCount": 23,
  "zeroCostSum": 5753844,
  "zeroCost": [
   {
    "nm": "飲み比べ3種",
    "q": 2006,
    "u": 2206600,
    "dept": ""
   },
   {
    "nm": "アフタヌーンセット【土日祝】",
    "q": 1098,
    "u": 1647000,
    "dept": ""
   },
   {
    "nm": "アフタヌーンセット【平日】",
    "q": 823,
    "u": 1037600,
    "dept": ""
   },
   {
    "nm": "HAZYフルーツペールエール M",
    "q": 327,
    "u": 221456,
    "dept": ""
   },
   {
    "nm": "ハーフ＆ハーフ(ピザ)",
    "q": 1346,
    "u": 134600,
    "dept": ""
   },
   {
    "nm": "ラ)ランチビール",
    "q": 611,
    "u": 122200,
    "dept": ""
   },
   {
    "nm": "シュバルツ Mサイズ",
    "q": 140,
    "u": 99360,
    "dept": ""
   },
   {
    "nm": "HAZYフルーツペールエール S",
    "q": 628,
    "u": 76562,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボール",
    "q": 97,
    "u": 48500,
    "dept": ""
   },
   {
    "nm": "箕面ヴァイツェン(瓶)",
    "q": 47,
    "u": 40500,
    "dept": ""
   },
   {
    "nm": "箕面スタウト(瓶)",
    "q": 31,
    "u": 27000,
    "dept": ""
   },
   {
    "nm": "シュバルツ- Sサイズ",
    "q": 357,
    "u": 26570,
    "dept": ""
   },
   {
    "nm": "ア）+110円 ケーキ変更",
    "q": 183,
    "u": 18300,
    "dept": ""
   },
   {
    "nm": "パパざるラガー (瓶）",
    "q": 12,
    "u": 13752,
    "dept": ""
   },
   {
    "nm": "箕面こざるIPA (瓶）",
    "q": 11,
    "u": 12606,
    "dept": ""
   },
   {
    "nm": "ポップオーバー専用 ハニークリーム",
    "q": 25,
    "u": 5000,
    "dept": ""
   },
   {
    "nm": "食べ残し550円",
    "q": 10,
    "u": 5000,
    "dept": ""
   },
   {
    "nm": "スモーキーコークハイ",
    "q": 6,
    "u": 3300,
    "dept": ""
   },
   {
    "nm": "OZ）土日祝アフタヌーン1815",
    "q": 2,
    "u": 3300,
    "dept": ""
   },
   {
    "nm": "OZ）平日アフタヌーン1573",
    "q": 2,
    "u": 2860,
    "dept": ""
   },
   {
    "nm": "量り売り ベルギークラシックエール",
    "q": 266,
    "u": 1064,
    "dept": ""
   },
   {
    "nm": "スモーキージンジャハイ",
    "q": 1,
    "u": 550,
    "dept": ""
   },
   {
    "nm": "その他",
    "q": 29,
    "u": 164,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001137": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "飲み放題980円",
    "uses": 1394,
    "salesIn": 1366120,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "宴会飲み放題",
    "uses": 496,
    "salesIn": 451360,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題500円",
    "uses": 462,
    "salesIn": 231462,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "看板90分飲み放題1078円",
    "uses": 330,
    "salesIn": 323400,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題980円",
    "uses": 217,
    "salesIn": 212660,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題500円",
    "uses": 132,
    "salesIn": 66000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "宴会飲み放題",
    "uses": 96,
    "salesIn": 87360,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン1h飲み放題500円",
    "uses": 78,
    "salesIn": 35490,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1h飲み放題",
    "uses": 42,
    "salesIn": 30576,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "看板60分飲み放題550円",
    "uses": 41,
    "salesIn": 20500,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1h飲み放題800円",
    "uses": 19,
    "salesIn": 13832,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1h飲み放題500円",
    "uses": 19,
    "salesIn": 8645,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン1h飲み放題800円",
    "uses": 15,
    "salesIn": 10920,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題980円",
    "uses": 11,
    "salesIn": 7461,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題500円",
    "uses": 4,
    "salesIn": 1820,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題 ３時間席(１時間延長）",
    "uses": 2,
    "salesIn": 1820,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 1141653,
  "consumedQty": 18532,
  "zeroCostCount": 25,
  "zeroCostSum": 291792,
  "zeroCost": [
   {
    "nm": "ミノ湯引き",
    "q": 221,
    "u": 132600,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボール",
    "q": 152,
    "u": 44080,
    "dept": ""
   },
   {
    "nm": "フリーフード",
    "q": 95,
    "u": 24687,
    "dept": ""
   },
   {
    "nm": "翠ジンソーダ",
    "q": 109,
    "u": 20710,
    "dept": ""
   },
   {
    "nm": "フードフリー",
    "q": 15,
    "u": 11180,
    "dept": ""
   },
   {
    "nm": "フリードリンク",
    "q": 65,
    "u": 10032,
    "dept": ""
   },
   {
    "nm": "翠ジンジンジャ",
    "q": 46,
    "u": 8740,
    "dept": ""
   },
   {
    "nm": "昼呑み用480円飲放",
    "q": 19,
    "u": 8303,
    "dept": ""
   },
   {
    "nm": "熱燗",
    "q": 19,
    "u": 5510,
    "dept": ""
   },
   {
    "nm": "緑茶割り",
    "q": 80,
    "u": 4000,
    "dept": ""
   },
   {
    "nm": "翠ジンコーラ",
    "q": 21,
    "u": 3990,
    "dept": ""
   },
   {
    "nm": "メガスモーキーハイボール",
    "q": 6,
    "u": 2640,
    "dept": ""
   },
   {
    "nm": "ミノ湯引き",
    "q": 4,
    "u": 2404,
    "dept": ""
   },
   {
    "nm": "スモーキージンジャハイ",
    "q": 8,
    "u": 2320,
    "dept": ""
   },
   {
    "nm": "スモーキーコークハイ",
    "q": 8,
    "u": 2320,
    "dept": ""
   },
   {
    "nm": "メガスモーキージンジャハイ",
    "q": 5,
    "u": 2200,
    "dept": ""
   },
   {
    "nm": "芋 焼酎",
    "q": 37,
    "u": 1850,
    "dept": ""
   },
   {
    "nm": "メガスモーキーコークハイ",
    "q": 3,
    "u": 1320,
    "dept": ""
   },
   {
    "nm": "あじわい梅酒",
    "q": 13,
    "u": 650,
    "dept": ""
   },
   {
    "nm": "芋 焼酎",
    "q": 11,
    "u": 550,
    "dept": ""
   },
   {
    "nm": "芋 焼酎",
    "q": 10,
    "u": 500,
    "dept": ""
   },
   {
    "nm": "ドリンクフリー",
    "q": 5,
    "u": 456,
    "dept": ""
   },
   {
    "nm": "あじわい梅酒",
    "q": 7,
    "u": 350,
    "dept": ""
   },
   {
    "nm": "ほうじ茶割",
    "q": 6,
    "u": 300,
    "dept": ""
   },
   {
    "nm": "あじわい梅酒",
    "q": 2,
    "u": 100,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001151": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "予約サムギョプサル食べ放題",
    "uses": 572,
    "salesIn": 1393964,
    "cost": 205920,
    "cr": 14.77,
    "kind": "tabe"
   },
   {
    "nm": "追加飲み放題",
    "uses": 505,
    "salesIn": 459550,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "看板飲み放題980",
    "uses": 373,
    "salesIn": 365540,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 297,
    "salesIn": 270270,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 181,
    "salesIn": 164710,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "看板サムギョプサル食べ放題",
    "uses": 138,
    "salesIn": 361422,
    "cost": 49680,
    "cr": 13.74,
    "kind": "tabe"
   },
   {
    "nm": "看板飲み放題1280",
    "uses": 123,
    "salesIn": 157440,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "エンドレス食べ飲み放題",
    "uses": 119,
    "salesIn": 238000,
    "cost": 42840,
    "cr": 18,
    "kind": "tabenomi"
   },
   {
    "nm": "コースプレミアム飲み放題",
    "uses": 80,
    "salesIn": 109120,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 70,
    "salesIn": 63700,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ALCエンドレス食べ飲み放題",
    "uses": 66,
    "salesIn": 178200,
    "cost": 23760,
    "cr": 13.33,
    "kind": "tabenomi"
   },
   {
    "nm": "予約飲み放題980",
    "uses": 57,
    "salesIn": 55860,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コースプレミアム飲み放題",
    "uses": 55,
    "salesIn": 75020,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "食べ放題延長+1時間",
    "uses": 53,
    "salesIn": 14469,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "飲み放題30分延長300円",
    "uses": 39,
    "salesIn": 10647,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "予約飲み放題1280",
    "uses": 26,
    "salesIn": 33280,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品スタンダード飲み放題",
    "uses": 23,
    "salesIn": 20930,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品プレミアム飲み放題",
    "uses": 8,
    "salesIn": 10912,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題30分延長300円",
    "uses": 5,
    "salesIn": 2275,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "(L)食べ放題小人",
    "uses": 2,
    "salesIn": 2328,
    "cost": 720,
    "cr": 30.92,
    "kind": "tabe"
   },
   {
    "nm": "エンドレス食べ放題(小人)",
    "uses": 2,
    "salesIn": 2328,
    "cost": 720,
    "cr": 30.92,
    "kind": "tabe"
   },
   {
    "nm": "CP)単品プレミアム飲み放題",
    "uses": 2,
    "salesIn": 1820,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "サムギョプサル食飲み放題（小人）",
    "uses": 1,
    "salesIn": 1219,
    "cost": 360,
    "cr": 29.53,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 2383342,
  "consumedQty": 32204,
  "zeroCostCount": 35,
  "zeroCostSum": 2094156,
  "zeroCost": [
   {
    "nm": "1000円スタンダード飲放",
    "q": 1275,
    "u": 1160250,
    "dept": ""
   },
   {
    "nm": "1500円プレミアム飲放",
    "q": 176,
    "u": 240064,
    "dept": ""
   },
   {
    "nm": "1000円スタンダード飲放",
    "q": 212,
    "u": 192920,
    "dept": ""
   },
   {
    "nm": "ヒトトキ",
    "q": 56,
    "u": 127288,
    "dept": ""
   },
   {
    "nm": "CP)500円1Hスタンダード飲放",
    "q": 204,
    "u": 92820,
    "dept": ""
   },
   {
    "nm": "1500円プレミアム飲放",
    "q": 39,
    "u": 53196,
    "dept": ""
   },
   {
    "nm": "その他フード",
    "q": 15,
    "u": 34095,
    "dept": ""
   },
   {
    "nm": "CP)1000円1Hプレミアム飲放",
    "q": 32,
    "u": 29120,
    "dept": ""
   },
   {
    "nm": "フードフリー",
    "q": 19,
    "u": 17195,
    "dept": ""
   },
   {
    "nm": "その他メニュー",
    "q": 28,
    "u": 16646,
    "dept": ""
   },
   {
    "nm": "CP)500円1Hスタンダード飲放",
    "q": 34,
    "u": 15470,
    "dept": ""
   },
   {
    "nm": "ドリンクフリー",
    "q": 8,
    "u": 14623,
    "dept": ""
   },
   {
    "nm": "L)チーズナン(1枚)",
    "q": 52,
    "u": 11856,
    "dept": ""
   },
   {
    "nm": "CP)800円スタンダード飲放",
    "q": 13,
    "u": 9464,
    "dept": ""
   },
   {
    "nm": "CP)800円スタンダード飲放",
    "q": 13,
    "u": 9464,
    "dept": ""
   },
   {
    "nm": "1500円プレミアム飲放",
    "q": 10,
    "u": 9100,
    "dept": ""
   },
   {
    "nm": "アンチョビマヨ",
    "q": 109,
    "u": 8720,
    "dept": ""
   },
   {
    "nm": "CP)1300円プレミアム飲放",
    "q": 7,
    "u": 8274,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボール（ニッカフロンティア",
    "q": 17,
    "u": 8160,
    "dept": ""
   },
   {
    "nm": "CP)1000円1Hプレミアム飲放",
    "q": 6,
    "u": 5460,
    "dept": ""
   },
   {
    "nm": "W(B)ﾘﾄﾙｼﾝｸﾞｽ ｼｬﾙﾄﾞﾈ",
    "q": 2,
    "u": 4800,
    "dept": ""
   },
   {
    "nm": "チリソース",
    "q": 46,
    "u": 3680,
    "dept": ""
   },
   {
    "nm": "追加 ナン(1枚)",
    "q": 10,
    "u": 3500,
    "dept": ""
   },
   {
    "nm": "追加 チーズナン(1枚)",
    "q": 5,
    "u": 2642,
    "dept": ""
   },
   {
    "nm": "R(B)ﾘﾄﾙｼﾝｸﾞｽ ｶﾍﾞﾙﾈ",
    "q": 1,
    "u": 2400,
    "dept": ""
   },
   {
    "nm": "CP)1300円プレミアム飲放",
    "q": 2,
    "u": 2364,
    "dept": ""
   },
   {
    "nm": "その他",
    "q": 12,
    "u": 2159,
    "dept": ""
   },
   {
    "nm": "追加 ガーリックナン(1枚)",
    "q": 4,
    "u": 1360,
    "dept": ""
   },
   {
    "nm": "ジンジャー割",
    "q": 28,
    "u": 1288,
    "dept": ""
   },
   {
    "nm": "(持)ヤンニョムチキン4個",
    "q": 2,
    "u": 1280,
    "dept": ""
   },
   {
    "nm": "#NAME?",
    "q": 12,
    "u": 1092,
    "dept": ""
   },
   {
    "nm": "コーラ割",
    "q": 22,
    "u": 1012,
    "dept": ""
   },
   {
    "nm": "ウーロン割",
    "q": 34,
    "u": 952,
    "dept": ""
   },
   {
    "nm": "バニラアイス",
    "q": 4,
    "u": 800,
    "dept": ""
   },
   {
    "nm": "(持)ヤンニョムチキン2個",
    "q": 2,
    "u": 642,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001154": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "飲み放題",
    "uses": 1352,
    "salesIn": 2459288,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 1227,
    "salesIn": 2231913,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "OD)飲み放題",
    "uses": 604,
    "salesIn": 823856,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 2805414,
  "consumedQty": 34600,
  "zeroCostCount": 13,
  "zeroCostSum": 1865483,
  "zeroCost": [
   {
    "nm": "単品飲放",
    "q": 954,
    "u": 1735326,
    "dept": ""
   },
   {
    "nm": "フリーフード",
    "q": 103,
    "u": 53730,
    "dept": ""
   },
   {
    "nm": "にごりもも酒",
    "q": 55,
    "u": 27500,
    "dept": ""
   },
   {
    "nm": "フリードリンク",
    "q": 30,
    "u": 16537,
    "dept": ""
   },
   {
    "nm": "にごりゆず酒",
    "q": 17,
    "u": 8500,
    "dept": ""
   },
   {
    "nm": "マンゴー酒",
    "q": 16,
    "u": 8000,
    "dept": ""
   },
   {
    "nm": "にごり梅酒",
    "q": 10,
    "u": 5000,
    "dept": ""
   },
   {
    "nm": "みかん酒",
    "q": 8,
    "u": 4000,
    "dept": ""
   },
   {
    "nm": "角×へべす",
    "q": 5,
    "u": 2750,
    "dept": ""
   },
   {
    "nm": "【単】名古屋コーチン つゆだく肝",
    "q": 2,
    "u": 1740,
    "dept": ""
   },
   {
    "nm": "【単】名古屋コーチン ささみ",
    "q": 1,
    "u": 800,
    "dept": ""
   },
   {
    "nm": "【単】名古屋コーチン 丸ハツ",
    "q": 1,
    "u": 800,
    "dept": ""
   },
   {
    "nm": "【単】名古屋コーチン 首皮",
    "q": 1,
    "u": 800,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001160": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 4097648,
  "consumedQty": 46808,
  "zeroCostCount": 8,
  "zeroCostSum": 8894783,
  "zeroCost": [
   {
    "nm": "TOジェラートダブル",
    "q": 5675,
    "u": 3155300,
    "dept": ""
   },
   {
    "nm": "【セット300円ドリンク】",
    "q": 6499,
    "u": 1774227,
    "dept": ""
   },
   {
    "nm": "TOジェラートシングル",
    "q": 3234,
    "u": 1497342,
    "dept": ""
   },
   {
    "nm": "ケーキプレート",
    "q": 376,
    "u": 957296,
    "dept": ""
   },
   {
    "nm": "TOジェラートトリプル",
    "q": 1496,
    "u": 942480,
    "dept": ""
   },
   {
    "nm": "ペッシュエエールドラフェ",
    "q": 180,
    "u": 360000,
    "dept": ""
   },
   {
    "nm": "【ランチのみ】セットドリンク",
    "q": 2282,
    "u": 207662,
    "dept": ""
   },
   {
    "nm": "レモン",
    "q": 17,
    "u": 476,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001162": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題",
    "uses": 723,
    "salesIn": 723000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "プレミアム飲み放題",
    "uses": 532,
    "salesIn": 798000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題",
    "uses": 484,
    "salesIn": 484000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 475,
    "salesIn": 475475,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "880円プレミアム飲み放題",
    "uses": 395,
    "salesIn": 316000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "880円プレミアム飲み放題",
    "uses": 290,
    "salesIn": 232000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "食べ飲み放題　4000円",
    "uses": 247,
    "salesIn": 651339,
    "cost": 0,
    "cr": 0,
    "kind": "tabenomi"
   },
   {
    "nm": "1,430円プレミアム飲み放題",
    "uses": 184,
    "salesIn": 239200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1,430円スタンダード飲み放題",
    "uses": 175,
    "salesIn": 227500,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "550円スタンダード飲み放題",
    "uses": 150,
    "salesIn": 75000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "550円スタンダード飲み放題",
    "uses": 132,
    "salesIn": 66132,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1,100円スタンダード飲み放題",
    "uses": 100,
    "salesIn": 100100,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1,100円スタンダード飲み放題",
    "uses": 66,
    "salesIn": 66000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "1,430円プレミアム飲み放題",
    "uses": 6,
    "salesIn": 7800,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 6,
    "salesIn": 6006,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 2087857,
  "consumedQty": 23903,
  "zeroCostCount": 9,
  "zeroCostSum": 74597,
  "zeroCost": [
   {
    "nm": "キャベツ",
    "q": 358,
    "u": 35800,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボール（ニッカフロンティア",
    "q": 62,
    "u": 29760,
    "dept": ""
   },
   {
    "nm": "・おでん出汁割",
    "q": 76,
    "u": 3800,
    "dept": ""
   },
   {
    "nm": "ウーロン割り",
    "q": 40,
    "u": 2000,
    "dept": ""
   },
   {
    "nm": "日本酒用出汁割",
    "q": 26,
    "u": 1300,
    "dept": ""
   },
   {
    "nm": "緑茶割り",
    "q": 23,
    "u": 1150,
    "dept": ""
   },
   {
    "nm": "ドリンクフリー",
    "q": 2,
    "u": 337,
    "dept": ""
   },
   {
    "nm": "ウーロン割り",
    "q": 5,
    "u": 250,
    "dept": ""
   },
   {
    "nm": "緑茶割り",
    "q": 4,
    "u": 200,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001163": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "飲み放題1500",
    "uses": 1760,
    "salesIn": 2400640,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題",
    "uses": 1731,
    "salesIn": 2361084,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "18時まで単品飲み放題980",
    "uses": 986,
    "salesIn": 878526,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題1280",
    "uses": 725,
    "salesIn": 843900,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題",
    "uses": 646,
    "salesIn": 751944,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題",
    "uses": 502,
    "salesIn": 584328,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "18時まで単品飲み放題980",
    "uses": 374,
    "salesIn": 333234,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "忘新年会飲み放題",
    "uses": 240,
    "salesIn": 327360,
    "cost": 108240,
    "cr": 33.06,
    "kind": "nomi"
   },
   {
    "nm": "忘新年会飲み放題",
    "uses": 232,
    "salesIn": 316448,
    "cost": 104632,
    "cr": 33.06,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題",
    "uses": 223,
    "salesIn": 304172,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "18時まで単品プレミアム飲み放題1480",
    "uses": 215,
    "salesIn": 289390,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "プレミアム飲み放題2000",
    "uses": 177,
    "salesIn": 321963,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品プレミアム飲み放題1780",
    "uses": 171,
    "salesIn": 276849,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品プレミアム飲み放題",
    "uses": 138,
    "salesIn": 223422,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "18時まで単品プレミアム飲み放題1480",
    "uses": 81,
    "salesIn": 109026,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "プレミアム飲み放題",
    "uses": 73,
    "salesIn": 132787,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "プレミアム飲み放題",
    "uses": 67,
    "salesIn": 121873,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン30分飲み放題",
    "uses": 64,
    "salesIn": 29120,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "忘新年会飲み放題1500",
    "uses": 56,
    "salesIn": 76384,
    "cost": 25256,
    "cr": 33.06,
    "kind": "nomi"
   },
   {
    "nm": "単品プレミアム飲み放題",
    "uses": 39,
    "salesIn": 63141,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン30分飲み放題",
    "uses": 19,
    "salesIn": 8645,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポンプレミアム30分飲み放題",
    "uses": 4,
    "salesIn": 3094,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポンプレミアム90分飲み放題",
    "uses": 2,
    "salesIn": 3820,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン飲み放題プレミアム200UP",
    "uses": 2,
    "salesIn": 2692,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 4229469,
  "drinkQty": 42015,
  "consumedCost": 4792558,
  "consumedQty": 43124,
  "zeroCostCount": 17,
  "zeroCostSum": 187996,
  "zeroCost": [
   {
    "nm": "スモーキーハイボール",
    "q": 177,
    "u": 88500,
    "dept": ""
   },
   {
    "nm": "ハイボール80円",
    "q": 471,
    "u": 37680,
    "dept": ""
   },
   {
    "nm": "ボジョレーG",
    "q": 46,
    "u": 28474,
    "dept": ""
   },
   {
    "nm": "ボジョレーB",
    "q": 4,
    "u": 17092,
    "dept": ""
   },
   {
    "nm": "翠ジンソーダ",
    "q": 9,
    "u": 3780,
    "dept": ""
   },
   {
    "nm": "LINEなみスパ赤100円",
    "q": 36,
    "u": 3600,
    "dept": ""
   },
   {
    "nm": "LINEなみスパ白100円",
    "q": 20,
    "u": 2000,
    "dept": ""
   },
   {
    "nm": "LINEビール100円",
    "q": 16,
    "u": 1600,
    "dept": ""
   },
   {
    "nm": "ドリンク",
    "q": 33,
    "u": 1392,
    "dept": ""
   },
   {
    "nm": "アイム シャルドネ",
    "q": 3,
    "u": 840,
    "dept": ""
   },
   {
    "nm": "LINE半額洋梨とローズマリーのサワー",
    "q": 3,
    "u": 828,
    "dept": ""
   },
   {
    "nm": "その他50円",
    "q": 13,
    "u": 650,
    "dept": ""
   },
   {
    "nm": "クラブ カベルネ ソーヴィニヨン",
    "q": 1,
    "u": 434,
    "dept": ""
   },
   {
    "nm": "LINEハイボール60円",
    "q": 7,
    "u": 420,
    "dept": ""
   },
   {
    "nm": "レグアス ドウロ レゼルヴァ",
    "q": 1,
    "u": 280,
    "dept": ""
   },
   {
    "nm": "LINE半額角ハイボール",
    "q": 1,
    "u": 226,
    "dept": ""
   },
   {
    "nm": "その他100円",
    "q": 2,
    "u": 200,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001168": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題",
    "uses": 350,
    "salesIn": 477400,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "90分飲み放題",
    "uses": 326,
    "salesIn": 444664,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 186,
    "salesIn": 253754,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "90分飲み放題",
    "uses": 169,
    "salesIn": 230516,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "60分飲み放題",
    "uses": 117,
    "salesIn": 106470,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ｸｰﾎﾟﾝ90分飲み放題",
    "uses": 87,
    "salesIn": 94917,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "60分飲み放題",
    "uses": 75,
    "salesIn": 68250,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ｸｰﾎﾟﾝ60分飲み放題",
    "uses": 60,
    "salesIn": 43680,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "30分飲み放題",
    "uses": 37,
    "salesIn": 16835,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "30分飲み放題",
    "uses": 33,
    "salesIn": 15015,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ｸｰﾎﾟﾝ30分飲み放題",
    "uses": 18,
    "salesIn": 6552,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 992786,
  "drinkQty": 8623,
  "consumedCost": 2788751,
  "consumedQty": 38017,
  "zeroCostCount": 8,
  "zeroCostSum": 1325503,
  "zeroCost": [
   {
    "nm": "和牛肩ロースのグリル ～ソースぺリグ～",
    "q": 187,
    "u": 482460,
    "dept": ""
   },
   {
    "nm": "和牛パイ包み焼き ～栗と赤ワインソース～",
    "q": 170,
    "u": 421600,
    "dept": ""
   },
   {
    "nm": "牛タンのロースト～レモンバター～",
    "q": 129,
    "u": 242520,
    "dept": ""
   },
   {
    "nm": "魚介とグリル野菜のマリネ",
    "q": 118,
    "u": 115640,
    "dept": ""
   },
   {
    "nm": "特製ビーフシチュー",
    "q": 30,
    "u": 53400,
    "dept": ""
   },
   {
    "nm": "角 / 余市(ｼﾝｸ",
    "q": 57,
    "u": 5700,
    "dept": ""
   },
   {
    "nm": "角 / 余市(ｼﾝｸ",
    "q": 30,
    "u": 3000,
    "dept": ""
   },
   {
    "nm": "追加バター",
    "q": 13,
    "u": 1183,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001169": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題1000円",
    "uses": 3560,
    "salesIn": 3239600,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品90分飲み放題800円",
    "uses": 1503,
    "salesIn": 1202400,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題1,280円",
    "uses": 1225,
    "salesIn": 1550716,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題幹事無料",
    "uses": 136,
    "salesIn": 0,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題800円",
    "uses": 135,
    "salesIn": 108000,
    "cost": 43200,
    "cr": 40,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題1280円",
    "uses": 49,
    "salesIn": 62720,
    "cost": 18620,
    "cr": 29.68,
    "kind": "nomi"
   },
   {
    "nm": "120分飲み放題 2200円",
    "uses": 28,
    "salesIn": 56000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ソフト飲み放題500円",
    "uses": 27,
    "salesIn": 12285,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "120分飲み放題付き♪忘年会お造りコース",
    "uses": 18,
    "salesIn": 73638,
    "cost": 22086,
    "cr": 29.99,
    "kind": "nomi"
   },
   {
    "nm": "120分飲み放題付き♪忘年会お造りコース",
    "uses": 7,
    "salesIn": 31366,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "＋３０分飲み放題延長400円",
    "uses": 5,
    "salesIn": 2000,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 2800108,
  "consumedQty": 41636,
  "zeroCostCount": 33,
  "zeroCostSum": 1265836,
  "zeroCost": [
   {
    "nm": "さつまいもバター",
    "q": 711,
    "u": 341280,
    "dept": ""
   },
   {
    "nm": "馬肉ユッケ",
    "q": 479,
    "u": 325720,
    "dept": ""
   },
   {
    "nm": "牡蠣ポン酢",
    "q": 379,
    "u": 295620,
    "dept": ""
   },
   {
    "nm": "牛陶板焼きセット1650",
    "q": 62,
    "u": 93000,
    "dept": ""
   },
   {
    "nm": "2000",
    "q": 38,
    "u": 69122,
    "dept": ""
   },
   {
    "nm": "初鰹 造り",
    "q": 34,
    "u": 29920,
    "dept": ""
   },
   {
    "nm": "わらび餅",
    "q": 85,
    "u": 23800,
    "dept": ""
   },
   {
    "nm": "鮨）初鰹",
    "q": 66,
    "u": 18480,
    "dept": ""
   },
   {
    "nm": "戻り鰹 造り",
    "q": 16,
    "u": 14080,
    "dept": ""
   },
   {
    "nm": "鮨）戻り鰹",
    "q": 44,
    "u": 12320,
    "dept": ""
   },
   {
    "nm": "入れ物",
    "q": 30,
    "u": 5460,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 49,
    "u": 4410,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 47,
    "u": 4230,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 37,
    "u": 3330,
    "dept": ""
   },
   {
    "nm": "ふぐかわポン酢",
    "q": 6,
    "u": 2880,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 31,
    "u": 2790,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 30,
    "u": 2700,
    "dept": ""
   },
   {
    "nm": "炙り",
    "q": 49,
    "u": 2254,
    "dept": ""
   },
   {
    "nm": "持ち込み料",
    "q": 2,
    "u": 2000,
    "dept": ""
   },
   {
    "nm": "(CP)お寿司1貫80円",
    "q": 25,
    "u": 2000,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 19,
    "u": 1710,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 19,
    "u": 1710,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 32,
    "u": 1600,
    "dept": ""
   },
   {
    "nm": "レモン",
    "q": 22,
    "u": 1100,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 11,
    "u": 990,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 10,
    "u": 900,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 16,
    "u": 800,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 6,
    "u": 540,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 9,
    "u": 450,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 4,
    "u": 360,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 2,
    "u": 100,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 1,
    "u": 90,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 1,
    "u": 90,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001712": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題2000",
    "uses": 2416,
    "salesIn": 4394704,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "コースプレミアム飲み放題2500",
    "uses": 586,
    "salesIn": 1331978,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題2000★",
    "uses": 343,
    "salesIn": 623917,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン飲み放題1500",
    "uses": 216,
    "salesIn": 294624,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品プレミアム飲み放題2500★☆",
    "uses": 144,
    "salesIn": 327312,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポンP飲み放題2000",
    "uses": 27,
    "salesIn": 49113,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題延長500",
    "uses": 14,
    "salesIn": 6370,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 1961402,
  "consumedQty": 18532,
  "zeroCostCount": 9,
  "zeroCostSum": 2116295,
  "zeroCost": [
   {
    "nm": "個室料2000",
    "q": 724,
    "u": 1316956,
    "dept": ""
   },
   {
    "nm": "その他フード",
    "q": 207,
    "u": 552803,
    "dept": ""
   },
   {
    "nm": "ツアー2350",
    "q": 40,
    "u": 85480,
    "dept": ""
   },
   {
    "nm": "ツアー 2400",
    "q": 33,
    "u": 72006,
    "dept": ""
   },
   {
    "nm": "ツアー 7000",
    "q": 7,
    "u": 44548,
    "dept": ""
   },
   {
    "nm": "その他ドリンク",
    "q": 150,
    "u": 19006,
    "dept": ""
   },
   {
    "nm": "ツアー1100",
    "q": 18,
    "u": 18000,
    "dept": ""
   },
   {
    "nm": "持ち込み料",
    "q": 3,
    "u": 4092,
    "dept": ""
   },
   {
    "nm": "寿司あぶり",
    "q": 74,
    "u": 3404,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001713": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "◆スープ（食べ放題）",
    "uses": 6719,
    "salesIn": 0,
    "cost": 287739,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆明太子ｽﾊﾟｹﾞﾃｨｰ（食べ放題）",
    "uses": 4645,
    "salesIn": 0,
    "cost": 589915,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆ﾐﾆｸﾞﾘｰﾝｻﾗﾀﾞ（食べ放題）",
    "uses": 4614,
    "salesIn": 0,
    "cost": 190809,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆季節のﾌﾙｰﾂｻﾝﾄﾞ（食べ放題）",
    "uses": 4270,
    "salesIn": 0,
    "cost": 264740,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆純喫茶ｶﾚｰﾗｲｽ（食べ放題）",
    "uses": 3570,
    "salesIn": 0,
    "cost": 524100,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆たまごサンド（食べ放題）",
    "uses": 3201,
    "salesIn": 0,
    "cost": 460321,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆名物ﾐｯｸｽｼﾞｭｰｽ（飲み放題ﾌﾟ）",
    "uses": 3124,
    "salesIn": 0,
    "cost": 353012,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "◆ナポリタン（食べ放題）",
    "uses": 3112,
    "salesIn": 0,
    "cost": 332984,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆アイスティー（飲み放題）",
    "uses": 3046,
    "salesIn": 0,
    "cost": 70058,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "◆コーヒーHOT（飲み放題）",
    "uses": 2892,
    "salesIn": 0,
    "cost": 138816,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "◆ピザトースト（食べ放題）",
    "uses": 2788,
    "salesIn": 0,
    "cost": 179785,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆ｻﾞｯﾊﾄﾙﾃ（食べ放題）",
    "uses": 2772,
    "salesIn": 0,
    "cost": 241076,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "ドーナツ食べ飲み放題 プレミアム 大人",
    "uses": 2443,
    "salesIn": 5508965,
    "cost": 200448,
    "cr": 3.63,
    "kind": "tabenomi"
   },
   {
    "nm": "食べ放題プレミアム大人",
    "uses": 2440,
    "salesIn": 5502200,
    "cost": 841800,
    "cr": 15.29,
    "kind": "tabe"
   },
   {
    "nm": "食べ放題プレミアム大人",
    "uses": 2411,
    "salesIn": 5436805,
    "cost": 720889,
    "cr": 13.25,
    "kind": "tabe"
   },
   {
    "nm": "◆ミルフィーユ（食べ放題）",
    "uses": 2369,
    "salesIn": 0,
    "cost": 92845,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆アイスコーヒー（飲み放題）",
    "uses": 2230,
    "salesIn": 0,
    "cost": 107040,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "◆ﾐｰﾄｽﾊﾟｹﾞﾃｨｰ（食べ放題）",
    "uses": 2228,
    "salesIn": 0,
    "cost": 512440,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆アールグレイ（飲み放題ﾌﾟﾚﾐｱﾑ）",
    "uses": 2025,
    "salesIn": 0,
    "cost": 26325,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "◆ｺｰﾋｰｾﾞﾘｰ（食べ放題）",
    "uses": 1809,
    "salesIn": 0,
    "cost": 79596,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆ﾌﾚﾝﾁﾄｰｽﾄ（食べ放題）",
    "uses": 1807,
    "salesIn": 0,
    "cost": 124683,
    "cr": 0,
    "kind": "tabe"
   },
   {
    "nm": "◆カフェラテICE（飲み放題ﾌﾟﾚﾐｱﾑ",
    "uses": 1795,
    "salesIn": 0,
    "cost": 111290,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "苺フェアプレミアム食べ飲み放題",
    "uses": 1499,
    "salesIn": 4062290,
    "cost": 526149,
    "cr": 12.95,
    "kind": "tabenomi"
   },
   {
    "nm": "◆ｵﾚﾝｼﾞｼﾞｭｰｽ（飲み放題）",
    "uses": 1446,
    "salesIn": 0,
    "cost": 52056,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 12056362,
  "consumedQty": 189070,
  "zeroCostCount": 11,
  "zeroCostSum": 5089919,
  "zeroCost": [
   {
    "nm": "ドリンクセット",
    "q": 14093,
    "u": 4227900,
    "dept": ""
   },
   {
    "nm": "AFドリンクセット",
    "q": 1609,
    "u": 482700,
    "dept": ""
   },
   {
    "nm": "タルト",
    "q": 647,
    "u": 291150,
    "dept": ""
   },
   {
    "nm": "ミックベリーティー",
    "q": 46,
    "u": 31280,
    "dept": ""
   },
   {
    "nm": "HPドーナツ食べ飲み プレミアム 小人",
    "q": 31,
    "u": 26226,
    "dept": ""
   },
   {
    "nm": "☆生協☆苺フェアプレミアム4歳～小学生",
    "q": 5,
    "u": 10455,
    "dept": ""
   },
   {
    "nm": "生協プラン食べ飲み4歳～小学生",
    "q": 3,
    "u": 6273,
    "dept": ""
   },
   {
    "nm": "☆バリュー☆苺フェアプレミアム 小人",
    "q": 3,
    "u": 6273,
    "dept": ""
   },
   {
    "nm": "生協プラン食べ飲み4歳～小学生",
    "q": 2,
    "u": 4182,
    "dept": ""
   },
   {
    "nm": "280円",
    "q": 8,
    "u": 2240,
    "dept": ""
   },
   {
    "nm": "170円",
    "q": 8,
    "u": 1240,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001728": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "CP)単品飲み放題800円",
    "uses": 169,
    "salesIn": 135200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "単品飲み放題1000円",
    "uses": 165,
    "salesIn": 165000,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 920828,
  "consumedQty": 8691,
  "zeroCostCount": 5,
  "zeroCostSum": 489350,
  "zeroCost": [
   {
    "nm": "ツアー3850円",
    "q": 116,
    "u": 406000,
    "dept": ""
   },
   {
    "nm": "牡蠣ポン酢",
    "q": 86,
    "u": 67080,
    "dept": ""
   },
   {
    "nm": "鮨)80円気まぐれ寿司",
    "q": 147,
    "u": 11760,
    "dept": ""
   },
   {
    "nm": "ﾆｯｶﾌﾛﾝﾃｨｱ(ｽﾓ-ｷﾊｲﾎﾞ-ﾙ",
    "q": 9,
    "u": 3510,
    "dept": ""
   },
   {
    "nm": "持込み料",
    "q": 1,
    "u": 1000,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001729": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "スタンダード飲み放題",
    "uses": 144,
    "salesIn": 180720,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "スタンダード飲み放題＋ビール",
    "uses": 60,
    "salesIn": 91680,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "プレミアム飲み放題",
    "uses": 34,
    "salesIn": 58140,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題",
    "uses": 1,
    "salesIn": 1364,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 295483,
  "consumedQty": 2081,
  "zeroCostCount": 12,
  "zeroCostSum": 204528,
  "zeroCost": [
   {
    "nm": "季節のキッシュ（2個）",
    "q": 165,
    "u": 46200,
    "dept": ""
   },
   {
    "nm": "サーモンラビゴット",
    "q": 85,
    "u": 23800,
    "dept": ""
   },
   {
    "nm": "エスカルゴ（1個）",
    "q": 81,
    "u": 22680,
    "dept": ""
   },
   {
    "nm": "サラミ（4枚）",
    "q": 71,
    "u": 17750,
    "dept": ""
   },
   {
    "nm": "オイルサーディン",
    "q": 55,
    "u": 15400,
    "dept": ""
   },
   {
    "nm": "ク)赤グラス100円",
    "q": 156,
    "u": 15300,
    "dept": ""
   },
   {
    "nm": "グリーン＆ブラックオリーブ",
    "q": 61,
    "u": 15250,
    "dept": ""
   },
   {
    "nm": "スモーキーハイボール",
    "q": 29,
    "u": 14500,
    "dept": ""
   },
   {
    "nm": "ク)白グラス100円",
    "q": 135,
    "u": 13400,
    "dept": ""
   },
   {
    "nm": "ミックスナッツ",
    "q": 48,
    "u": 12000,
    "dept": ""
   },
   {
    "nm": "その他",
    "q": 11,
    "u": 4248,
    "dept": ""
   },
   {
    "nm": "白鶴ブランボトル",
    "q": 1,
    "u": 4000,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001739": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 171972,
  "consumedQty": 2529,
  "zeroCostCount": 4,
  "zeroCostSum": 8456,
  "zeroCost": [
   {
    "nm": "ﾆｯｶﾌﾛﾝﾃｨｱ(ｽﾓ-ｷﾊｲﾎﾞ-",
    "q": 8,
    "u": 3120,
    "dept": ""
   },
   {
    "nm": "お茶割り",
    "q": 58,
    "u": 2668,
    "dept": ""
   },
   {
    "nm": "梅干し追加",
    "q": 31,
    "u": 1426,
    "dept": ""
   },
   {
    "nm": "レモン追加",
    "q": 27,
    "u": 1242,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001742": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "コース飲み放題",
    "uses": 1410,
    "salesIn": 1641240,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン飲み放題",
    "uses": 931,
    "salesIn": 847210,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題",
    "uses": 362,
    "salesIn": 421368,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "クーポン飲み放題",
    "uses": 49,
    "salesIn": 39200,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "ツアー飲み放題",
    "uses": 29,
    "salesIn": 43500,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 1311549,
  "drinkQty": 14800,
  "consumedCost": 1312034,
  "consumedQty": 14845,
  "zeroCostCount": 31,
  "zeroCostSum": 4602632,
  "zeroCost": [
   {
    "nm": "【ツアー】1800",
    "q": 926,
    "u": 1515862,
    "dept": ""
   },
   {
    "nm": "【ツアー】2200",
    "q": 505,
    "u": 1010000,
    "dept": ""
   },
   {
    "nm": "【ツアー】2350",
    "q": 198,
    "u": 423126,
    "dept": ""
   },
   {
    "nm": "【ツアー】3500",
    "q": 97,
    "u": 308654,
    "dept": ""
   },
   {
    "nm": "【ツアー】2000",
    "q": 162,
    "u": 294678,
    "dept": ""
   },
   {
    "nm": "レバ刺し",
    "q": 348,
    "u": 236640,
    "dept": ""
   },
   {
    "nm": "ツアー3500",
    "q": 63,
    "u": 200466,
    "dept": ""
   },
   {
    "nm": "500オフ大浴場",
    "q": 66,
    "u": 121242,
    "dept": ""
   },
   {
    "nm": "赤だし（しじみ）",
    "q": 223,
    "u": 84740,
    "dept": ""
   },
   {
    "nm": "【ツアー】3300",
    "q": 27,
    "u": 81000,
    "dept": ""
   },
   {
    "nm": "【ツアー】2500",
    "q": 29,
    "u": 65917,
    "dept": ""
   },
   {
    "nm": "【ツアー】4500",
    "q": 14,
    "u": 57274,
    "dept": ""
   },
   {
    "nm": "【ツアー】",
    "q": 27,
    "u": 49113,
    "dept": ""
   },
   {
    "nm": "ツアー【900】",
    "q": 46,
    "u": 37674,
    "dept": ""
   },
   {
    "nm": "【ツアー】1950",
    "q": 15,
    "u": 26595,
    "dept": ""
   },
   {
    "nm": "サワー99円",
    "q": 202,
    "u": 18180,
    "dept": ""
   },
   {
    "nm": "【ツアー】1100",
    "q": 16,
    "u": 16000,
    "dept": ""
   },
   {
    "nm": "ハイボール99円",
    "q": 141,
    "u": 12690,
    "dept": ""
   },
   {
    "nm": "ハッピーアワー",
    "q": 92,
    "u": 8280,
    "dept": ""
   },
   {
    "nm": "【ツアー】500",
    "q": 15,
    "u": 6825,
    "dept": ""
   },
   {
    "nm": "【ツアー】1175",
    "q": 5,
    "u": 5345,
    "dept": ""
   },
   {
    "nm": "【ツアー】900",
    "q": 5,
    "u": 4095,
    "dept": ""
   },
   {
    "nm": "【ツアー】1750",
    "q": 2,
    "u": 3182,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 59,
    "u": 2950,
    "dept": ""
   },
   {
    "nm": "カットレモン",
    "q": 56,
    "u": 2800,
    "dept": ""
   },
   {
    "nm": "【ツアー】1000",
    "q": 3,
    "u": 2730,
    "dept": ""
   },
   {
    "nm": "ツアー1000",
    "q": 2,
    "u": 1820,
    "dept": ""
   },
   {
    "nm": "ツアー1000",
    "q": 2,
    "u": 1820,
    "dept": ""
   },
   {
    "nm": "【ツアー】1250",
    "q": 1,
    "u": 1137,
    "dept": ""
   },
   {
    "nm": "【ツアー】",
    "q": 1,
    "u": 910,
    "dept": ""
   },
   {
    "nm": "【ツアー】975",
    "q": 1,
    "u": 887,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001743": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "飲み放題",
    "uses": 232,
    "salesIn": 211120,
    "cost": 85144,
    "cr": 40.32,
    "kind": "nomi"
   },
   {
    "nm": "コース飲み放題",
    "uses": 141,
    "salesIn": 0,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 1292891,
  "consumedQty": 51468,
  "zeroCostCount": 29,
  "zeroCostSum": 4318381,
  "zeroCost": [
   {
    "nm": "☆天から定食",
    "q": 740,
    "u": 673400,
    "dept": ""
   },
   {
    "nm": "ささみ串",
    "q": 3197,
    "u": 575460,
    "dept": ""
   },
   {
    "nm": "☆まかない海鮮丼",
    "q": 595,
    "u": 541450,
    "dept": ""
   },
   {
    "nm": "☆寿司ランチ～梅～",
    "q": 401,
    "u": 503255,
    "dept": ""
   },
   {
    "nm": "☆寿司ランチ～松～",
    "q": 226,
    "u": 427366,
    "dept": ""
   },
   {
    "nm": "☆煮付け定食",
    "q": 337,
    "u": 367667,
    "dept": ""
   },
   {
    "nm": "☆ごまカンパチ定食",
    "q": 196,
    "u": 263816,
    "dept": ""
   },
   {
    "nm": "黄金手羽先 1本",
    "q": 843,
    "u": 236040,
    "dept": ""
   },
   {
    "nm": "☆寿司ランチ～竹～",
    "q": 150,
    "u": 229200,
    "dept": ""
   },
   {
    "nm": "☆だし巻き定食",
    "q": 146,
    "u": 159286,
    "dept": ""
   },
   {
    "nm": "◆ダブル",
    "q": 907,
    "u": 154190,
    "dept": ""
   },
   {
    "nm": "☆ごまサーモン定食",
    "q": 106,
    "u": 152322,
    "dept": ""
   },
   {
    "nm": "ツアー",
    "q": 2,
    "u": 11331,
    "dept": ""
   },
   {
    "nm": "二玉",
    "q": 72,
    "u": 9864,
    "dept": ""
   },
   {
    "nm": "ごまサーモン定食",
    "q": 2,
    "u": 3160,
    "dept": ""
   },
   {
    "nm": "二玉",
    "q": 12,
    "u": 2184,
    "dept": ""
   },
   {
    "nm": "他 寿司",
    "q": 2,
    "u": 1954,
    "dept": ""
   },
   {
    "nm": "他 定食",
    "q": 11,
    "u": 1640,
    "dept": ""
   },
   {
    "nm": "◆ダブル",
    "q": 1,
    "u": 1000,
    "dept": ""
   },
   {
    "nm": "他 日本酒",
    "q": 2,
    "u": 787,
    "dept": ""
   },
   {
    "nm": "ご飯",
    "q": 5,
    "u": 685,
    "dept": ""
   },
   {
    "nm": "他 酒の肴",
    "q": 4,
    "u": 550,
    "dept": ""
   },
   {
    "nm": "他 逸品料理",
    "q": 2,
    "u": 471,
    "dept": ""
   },
   {
    "nm": "☆他 ランチ",
    "q": 5,
    "u": 455,
    "dept": ""
   },
   {
    "nm": "他 メガハイボール",
    "q": 1,
    "u": 390,
    "dept": ""
   },
   {
    "nm": "他 焼き物",
    "q": 1,
    "u": 177,
    "dept": ""
   },
   {
    "nm": "他 甘味",
    "q": 2,
    "u": 171,
    "dept": ""
   },
   {
    "nm": "他 揚物",
    "q": 1,
    "u": 100,
    "dept": ""
   },
   {
    "nm": "他 ソフトドリンク",
    "q": 1,
    "u": 10,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0001770": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 24680,
  "consumedQty": 625,
  "zeroCostCount": 4,
  "zeroCostSum": 14096,
  "zeroCost": [
   {
    "nm": "ドリンクフリー",
    "q": 6,
    "u": 8714,
    "dept": ""
   },
   {
    "nm": "フードフリー",
    "q": 7,
    "u": 2982,
    "dept": ""
   },
   {
    "nm": "角 / 余市(ｼﾝｸ",
    "q": 14,
    "u": 1400,
    "dept": ""
   },
   {
    "nm": "角 / 余市(ｼﾝｸ",
    "q": 10,
    "u": 1000,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 },
 "0002004": {
  "period": "2026/01/01〜2026/11/30",
  "plans": [
   {
    "nm": "プレミアム飲み放題1880",
    "uses": 1505,
    "salesIn": 2829400,
    "cost": 79804,
    "cr": 2.82,
    "kind": "nomi"
   },
   {
    "nm": "飲み放題延長",
    "uses": 125,
    "salesIn": 125000,
    "cost": 0,
    "cr": 0,
    "kind": "ext"
   },
   {
    "nm": "プレミアム飲み放題500円OFF",
    "uses": 116,
    "salesIn": 165416,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "日本酒プレミアム飲み放題2080",
    "uses": 76,
    "salesIn": 158080,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "日本酒プレミアム飲み放題500円OFF",
    "uses": 54,
    "salesIn": 85320,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "日本酒飲み放題1880",
    "uses": 29,
    "salesIn": 54718,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   },
   {
    "nm": "スタンダード飲み放題1380",
    "uses": 28,
    "salesIn": 38640,
    "cost": 0,
    "cr": 0,
    "kind": "nomi"
   }
  ],
  "foodCost": 0,
  "foodQty": 0,
  "drinkCost": 0,
  "drinkQty": 0,
  "consumedCost": 1376580,
  "consumedQty": 14430,
  "zeroCostCount": 64,
  "zeroCostSum": 1416438,
  "zeroCost": [
   {
    "nm": "オープン記念 生170円",
    "q": 1455,
    "u": 247350,
    "dept": ""
   },
   {
    "nm": "その他ドリンク",
    "q": 161,
    "u": 153265,
    "dept": ""
   },
   {
    "nm": "ハッピー生ビール",
    "q": 514,
    "u": 143920,
    "dept": ""
   },
   {
    "nm": "ドリンクUP500円",
    "q": 245,
    "u": 122500,
    "dept": ""
   },
   {
    "nm": "オープン記念 ザンギ定食500円",
    "q": 231,
    "u": 105105,
    "dept": ""
   },
   {
    "nm": "濃いめ",
    "q": 1810,
    "u": 103800,
    "dept": ""
   },
   {
    "nm": "ザンギ3個",
    "q": 102,
    "u": 81600,
    "dept": ""
   },
   {
    "nm": "ＪＪジャスミン割",
    "q": 126,
    "u": 56700,
    "dept": ""
   },
   {
    "nm": "ランチ)ペプシコーラ",
    "q": 222,
    "u": 30414,
    "dept": ""
   },
   {
    "nm": "ドリンクUP200円",
    "q": 127,
    "u": 30100,
    "dept": ""
   },
   {
    "nm": "その他フード",
    "q": 51,
    "u": 27021,
    "dept": ""
   },
   {
    "nm": "メガジャスミンハイ",
    "q": 31,
    "u": 26040,
    "dept": ""
   },
   {
    "nm": "※メガピンクグレープサワー",
    "q": 29,
    "u": 23200,
    "dept": ""
   },
   {
    "nm": "ランチ)コーラ",
    "q": 195,
    "u": 21450,
    "dept": ""
   },
   {
    "nm": "※メガ翠ソーダ",
    "q": 19,
    "u": 18240,
    "dept": ""
   },
   {
    "nm": "和牛すき焼き小鍋",
    "q": 13,
    "u": 15340,
    "dept": ""
   },
   {
    "nm": "（タイム）レモンサワー",
    "q": 57,
    "u": 13680,
    "dept": ""
   },
   {
    "nm": "刺身３種盛り合わせ",
    "q": 13,
    "u": 12740,
    "dept": ""
   },
   {
    "nm": "貴 純米吟醸雄町 1合",
    "q": 7,
    "u": 11060,
    "dept": ""
   },
   {
    "nm": "がばい【米】",
    "q": 21,
    "u": 10080,
    "dept": ""
   },
   {
    "nm": "追加 生ラム",
    "q": 10,
    "u": 9800,
    "dept": ""
   },
   {
    "nm": "※メガ角クエン酸ハイボール",
    "q": 8,
    "u": 9440,
    "dept": ""
   },
   {
    "nm": "ドリンクUP300円",
    "q": 28,
    "u": 8400,
    "dept": ""
   },
   {
    "nm": "※メガ角ラフランスハイボール",
    "q": 8,
    "u": 8320,
    "dept": ""
   },
   {
    "nm": "99",
    "q": 89,
    "u": 8010,
    "dept": ""
   },
   {
    "nm": "サイド)生卵",
    "q": 70,
    "u": 7000,
    "dept": ""
   },
   {
    "nm": "きりたんぽ鍋１人前",
    "q": 4,
    "u": 6800,
    "dept": ""
   },
   {
    "nm": "（タイム）緑茶ハイ",
    "q": 28,
    "u": 6720,
    "dept": ""
   },
   {
    "nm": "（タイム）そば茶ハイ",
    "q": 27,
    "u": 6480,
    "dept": ""
   },
   {
    "nm": "刺身１人前",
    "q": 7,
    "u": 6237,
    "dept": ""
   },
   {
    "nm": "（タイム）ウーロンハイ",
    "q": 25,
    "u": 6000,
    "dept": ""
   },
   {
    "nm": "〆張鶴吟選 １合",
    "q": 4,
    "u": 5520,
    "dept": ""
   },
   {
    "nm": "JC コーン茶割",
    "q": 12,
    "u": 5400,
    "dept": ""
   },
   {
    "nm": "（タイム）クエン酸サワー",
    "q": 22,
    "u": 5280,
    "dept": ""
   },
   {
    "nm": "貴 濃醇辛口純米80 100cc",
    "q": 8,
    "u": 4640,
    "dept": ""
   },
   {
    "nm": "※メガりんごハイボール",
    "q": 4,
    "u": 4160,
    "dept": ""
   },
   {
    "nm": "※メガ白桃ハイボール",
    "q": 4,
    "u": 4160,
    "dept": ""
   },
   {
    "nm": "姿ブラックラベル 100cc",
    "q": 6,
    "u": 4080,
    "dept": ""
   },
   {
    "nm": "（タイム）プレーンサワー",
    "q": 16,
    "u": 3840,
    "dept": ""
   },
   {
    "nm": "（タイム）ゆずサワー",
    "q": 16,
    "u": 3840,
    "dept": ""
   },
   {
    "nm": "JR 緑茶割",
    "q": 8,
    "u": 3600,
    "dept": ""
   },
   {
    "nm": "ザンギ1個￥150",
    "q": 25,
    "u": 3425,
    "dept": ""
   },
   {
    "nm": "大山",
    "q": 4,
    "u": 3400,
    "dept": ""
   },
   {
    "nm": "（タイム）ピンクグレープフルーツ",
    "q": 14,
    "u": 3360,
    "dept": ""
   },
   {
    "nm": "生卵",
    "q": 29,
    "u": 2900,
    "dept": ""
   },
   {
    "nm": "〆張鶴純 100cc",
    "q": 3,
    "u": 2340,
    "dept": ""
   },
   {
    "nm": "越乃寒梅 白レベル100cc",
    "q": 4,
    "u": 2320,
    "dept": ""
   },
   {
    "nm": "生玉子",
    "q": 22,
    "u": 2092,
    "dept": ""
   },
   {
    "nm": "ザンギ1個",
    "q": 14,
    "u": 1918,
    "dept": ""
   },
   {
    "nm": "お冷",
    "q": 3,
    "u": 1740,
    "dept": ""
   },
   {
    "nm": "〆張鶴雪 100cc",
    "q": 3,
    "u": 1740,
    "dept": ""
   },
   {
    "nm": "北の漁場の刺身盛り合わせ【追加1人前】",
    "q": 1,
    "u": 1200,
    "dept": ""
   },
   {
    "nm": "※メガ角メロンハイボール",
    "q": 1,
    "u": 1040,
    "dept": ""
   },
   {
    "nm": "※メガ巨峰ハイボール",
    "q": 1,
    "u": 1040,
    "dept": ""
   },
   {
    "nm": "※メガさくらんぼハイボール",
    "q": 1,
    "u": 1040,
    "dept": ""
   },
   {
    "nm": "肉豆腐",
    "q": 2,
    "u": 980,
    "dept": ""
   },
   {
    "nm": "ザンギ3個",
    "q": 1,
    "u": 891,
    "dept": ""
   },
   {
    "nm": "久保田紅寿 100cc",
    "q": 1,
    "u": 880,
    "dept": ""
   },
   {
    "nm": "お冷",
    "q": 1,
    "u": 680,
    "dept": ""
   },
   {
    "nm": "貴 濃醇辛口純米80",
    "q": 1,
    "u": 580,
    "dept": ""
   },
   {
    "nm": "豪快 辛口100cc",
    "q": 1,
    "u": 580,
    "dept": ""
   },
   {
    "nm": "越乃寒梅 白レベル",
    "q": 1,
    "u": 580,
    "dept": ""
   },
   {
    "nm": "お替わり味噌汁",
    "q": 5,
    "u": 230,
    "dept": ""
   },
   {
    "nm": "追加 あんじゃも南蛮",
    "q": 1,
    "u": 150,
    "dept": ""
   }
  ],
  "collectedAt": "2026-12-07"
 }
};

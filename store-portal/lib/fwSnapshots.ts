// 自動生成: FW オンデマンド収集スナップショット（scripts/fw-collect.mjs）。手動編集しない。
// 生成元: FW ABC分析 fn28・期間集計・税抜。cd=tenpoCd。
export type FwSnapshot = {
  period: string; salesPretax: number; costRate: number; otoshi: number; nomi: number;
  itemCount: number; byCat: Record<string, number> | null;
  top: { nm: string; q: number; sales: number }[];
  kyaku: number; salesTaxIncl: number; kyakutanka: number;
  yoyKyaku: number | null; yoySales: number | null;
  bands: { lunch: number; idle: number; dinner: number; late: number };
  collectedAt: string;
};
export const FW_SNAPSHOTS: Record<string, FwSnapshot> = {
 "0001015": {
  "period": "2026/01/01〜2026/10/31",
  "salesPretax": 418467828,
  "costRate": 31.3,
  "otoshi": 132855,
  "nomi": 3001,
  "itemCount": 614,
  "byCat": null,
  "top": [
   {
    "nm": "お通し",
    "q": 132855,
    "sales": 55799100
   },
   {
    "nm": "外　table　charge",
    "q": 21392,
    "sales": 8984640
   },
   {
    "nm": "串盛合せ10本",
    "q": 5161,
    "sales": 8670480
   },
   {
    "nm": "ｱｻﾋｽｰﾊﾟｰﾄﾞﾗｲ",
    "q": 50927,
    "sales": 8657590
   },
   {
    "nm": "ツアー",
    "q": 3805,
    "sales": 8649430
   },
   {
    "nm": "刺し盛り",
    "q": 5427,
    "sales": 8031960
   },
   {
    "nm": "トロタク巻き",
    "q": 20630,
    "sales": 7220500
   },
   {
    "nm": "サッポロ黒ラベル",
    "q": 41198,
    "sales": 7003660
   },
   {
    "nm": "寿司10種(松)",
    "q": 2065,
    "sales": 6504750
   },
   {
    "nm": "寿司10種(竹)",
    "q": 2502,
    "sales": 6004800
   }
  ],
  "kyaku": 169758,
  "salesTaxIncl": 427337783,
  "kyakutanka": 2517,
  "yoyKyaku": 106.2,
  "yoySales": 106.5,
  "bands": {
   "lunch": 14561,
   "idle": 13994,
   "dinner": 92021,
   "late": 49182
  },
  "collectedAt": "2026-12-03T09:32:31.596Z"
 },
 "0001001": {
  "period": "2026/01/01〜2026/10/31",
  "salesPretax": 235730360,
  "costRate": 28.2,
  "otoshi": 84028,
  "nomi": 1516,
  "itemCount": 912,
  "byCat": null,
  "top": [
   {
    "nm": "お通し",
    "q": 84028,
    "sales": 30250080
   },
   {
    "nm": "付き出し",
    "q": 35572,
    "sales": 12805920
   },
   {
    "nm": "スーパードライ",
    "q": 36236,
    "sales": 5435400
   },
   {
    "nm": "ポテトフライ 塩",
    "q": 7332,
    "sales": 3299400
   },
   {
    "nm": "レモンサワー",
    "q": 12143,
    "sales": 2671460
   },
   {
    "nm": "塩だれキュウリ",
    "q": 7587,
    "sales": 2655450
   },
   {
    "nm": "焼鳥3本 どぶ漬鶏皮串",
    "q": 8622,
    "sales": 2327940
   },
   {
    "nm": "梅酒",
    "q": 8749,
    "sales": 2187250
   },
   {
    "nm": "だし巻き",
    "q": 4148,
    "sales": 2032520
   },
   {
    "nm": "アサヒスーパードライ生",
    "q": 13127,
    "sales": 1969050
   }
  ],
  "kyaku": 122660,
  "salesTaxIncl": 238831712,
  "kyakutanka": 1947,
  "yoyKyaku": 97.5,
  "yoySales": 109,
  "bands": {
   "lunch": 11518,
   "idle": 12291,
   "dinner": 63222,
   "late": 35629
  },
  "collectedAt": "2026-12-03T09:32:38.614Z"
 },
 "0001089": {
  "period": "2026/01/01〜2026/10/31",
  "salesPretax": 108248655,
  "costRate": 18.5,
  "otoshi": 25125,
  "nomi": 3098,
  "itemCount": 443,
  "byCat": null,
  "top": [
   {
    "nm": "お通し",
    "q": 21366,
    "sales": 8119080
   },
   {
    "nm": "生ビール",
    "q": 8880,
    "sales": 4262400
   },
   {
    "nm": "角ハイボール",
    "q": 5706,
    "sales": 2738880
   },
   {
    "nm": "鶏刺し盛合5種",
    "q": 1502,
    "sales": 2523360
   },
   {
    "nm": "ねぎま串",
    "q": 9929,
    "sales": 2382960
   },
   {
    "nm": "つくね蘭王",
    "q": 4549,
    "sales": 2274500
   },
   {
    "nm": "堪能コース",
    "q": 600,
    "sales": 2116800
   },
   {
    "nm": "予約）飲み放題1100円",
    "q": 2019,
    "sales": 2019000
   },
   {
    "nm": "生ビール(サントリー生ビール)",
    "q": 4071,
    "sales": 1954080
   },
   {
    "nm": "せせり串",
    "q": 8020,
    "sales": 1764400
   }
  ],
  "kyaku": 33182,
  "salesTaxIncl": 111920202,
  "kyakutanka": 3373,
  "yoyKyaku": 125.3,
  "yoySales": 130.2,
  "bands": {
   "lunch": 567,
   "idle": 3756,
   "dinner": 28380,
   "late": 477
  },
  "collectedAt": "2026-12-03T09:32:44.296Z"
 },
 "0001725": {
  "period": "2026/01/01〜2026/10/31",
  "salesPretax": 430615350,
  "costRate": 32.1,
  "otoshi": 118991,
  "nomi": 2897,
  "itemCount": 431,
  "byCat": null,
  "top": [
   {
    "nm": "お通し",
    "q": 118991,
    "sales": 53545950
   },
   {
    "nm": "寿)トロたく巻",
    "q": 18905,
    "sales": 20795500
   },
   {
    "nm": "ハーフ藁焼かつおたたき",
    "q": 12757,
    "sales": 16328960
   },
   {
    "nm": "造り)造り盛合せ五種",
    "q": 5863,
    "sales": 11608740
   },
   {
    "nm": "寿)握り八貫盛り合わせ",
    "q": 5800,
    "sales": 9744000
   },
   {
    "nm": "ハーフﾚｱｻｰﾓﾝ藁焼き",
    "q": 7195,
    "sales": 9209600
   },
   {
    "nm": "アサヒスーパードライ",
    "q": 53286,
    "sales": 8525760
   },
   {
    "nm": "レギュラー藁焼きかつおたたき",
    "q": 3822,
    "sales": 8331960
   },
   {
    "nm": "パエリア風土鍋ごはん",
    "q": 4462,
    "sales": 7942360
   },
   {
    "nm": "造り)造り盛合せ七種",
    "q": 3069,
    "sales": 7918020
   }
  ],
  "kyaku": 135382,
  "salesTaxIncl": 432696334,
  "kyakutanka": 3196,
  "yoyKyaku": 99.1,
  "yoySales": 100.2,
  "bands": {
   "lunch": 22124,
   "idle": 31678,
   "dinner": 75522,
   "late": 6058
  },
  "collectedAt": "2026-12-03T09:32:50.240Z"
 }
};

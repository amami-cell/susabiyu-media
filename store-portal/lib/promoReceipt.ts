// 自動生成: FW 会計明細(レシート)レベル収集（scripts/fw-receipt-collect.mjs）。手動編集しない。
// 生成元: 会計明細閲覧 BillListSearch・税込会計全額。cd=tenpoCd。イニシエート店のみ。1レシート=1組。
// all=全会計, disc=値引/割引クーポン(値引種別7,8), kake=ネット予約/キャッシュレス決済(売掛3=HPGグルメ/PayPay等)。
// *N=レシート数, *K=客数, *S=会計全額(税込)。
export type RcptMonth = { allN: number; allK: number; allS: number; discN: number; discK: number; discS: number; kakeN: number; kakeK: number; kakeS: number };
export type RcptStore = { months: Record<string, RcptMonth>; collectedAt: string };
export const FW_PROMO_RCPT: Record<string, RcptStore> = {
 "0002004": {
  "months": {
   "2026-10": {
    "allN": 2270,
    "allK": 2634,
    "allS": 11684267,
    "discN": 57,
    "discK": 66,
    "discS": 267875,
    "kakeN": 883,
    "kakeK": 709,
    "kakeS": 2935618
   },
   "2026-01": {
    "allN": 2068,
    "allK": 604,
    "allS": 11775185,
    "discN": 105,
    "discK": 22,
    "discS": 516412,
    "kakeN": 1031,
    "kakeK": 132,
    "kakeS": 3476380
   },
   "2026-02": {
    "allN": 1862,
    "allK": 632,
    "allS": 9976237,
    "discN": 84,
    "discK": 28,
    "discS": 333946,
    "kakeN": 912,
    "kakeK": 87,
    "kakeS": 2889872
   },
   "2026-03": {
    "allN": 1914,
    "allK": 635,
    "allS": 10722915,
    "discN": 77,
    "discK": 12,
    "discS": 446149,
    "kakeN": 967,
    "kakeK": 150,
    "kakeS": 3214098
   },
   "2026-04": {
    "allN": 1994,
    "allK": 555,
    "allS": 10806834,
    "discN": 92,
    "discK": 9,
    "discS": 329122,
    "kakeN": 1044,
    "kakeK": 135,
    "kakeS": 3450786
   },
   "2026-05": {
    "allN": 393,
    "allK": 155,
    "allS": 2046375,
    "discN": 17,
    "discK": 0,
    "discS": 18430,
    "kakeN": 189,
    "kakeK": 52,
    "kakeS": 685424
   },
   "2026-06": {
    "allN": 7,
    "allK": 34,
    "allS": 68219,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 1,
    "kakeK": 30,
    "kakeS": 59541
   },
   "2026-07": {
    "allN": 1760,
    "allK": 980,
    "allS": 10017282,
    "discN": 50,
    "discK": 12,
    "discS": 195494,
    "kakeN": 465,
    "kakeK": 120,
    "kakeS": 1791980
   },
   "2026-08": {
    "allN": 1809,
    "allK": 724,
    "allS": 9971180,
    "discN": 79,
    "discK": 29,
    "discS": 349674,
    "kakeN": 840,
    "kakeK": 152,
    "kakeS": 2938119
   },
   "2026-09": {
    "allN": 1736,
    "allK": 607,
    "allS": 8450732,
    "discN": 57,
    "discK": 15,
    "discS": 273350,
    "kakeN": 787,
    "kakeK": 146,
    "kakeS": 2468799
   },
   "2026-11": {
    "allN": 2621,
    "allK": 5376,
    "allS": 14882496,
    "discN": 75,
    "discK": 153,
    "discS": 464451,
    "kakeN": 546,
    "kakeK": 999,
    "kakeS": 2122228
   }
  },
  "collectedAt": "2026-12-08T04:16:29.647Z"
 },
 "0001168": {
  "months": {
   "2026-10": {
    "allN": 2711,
    "allK": 3518,
    "allS": 13642303,
    "discN": 40,
    "discK": 49,
    "discS": 269614,
    "kakeN": 18,
    "kakeK": 16,
    "kakeS": 123743
   },
   "2026-01": {
    "allN": 3234,
    "allK": 895,
    "allS": 17725948,
    "discN": 53,
    "discK": 47,
    "discS": 373957,
    "kakeN": 28,
    "kakeK": 19,
    "kakeS": 202111
   },
   "2026-02": {
    "allN": 3013,
    "allK": 867,
    "allS": 16313208,
    "discN": 52,
    "discK": 39,
    "discS": 328769,
    "kakeN": 42,
    "kakeK": 23,
    "kakeS": 270454
   },
   "2026-03": {
    "allN": 3571,
    "allK": 1151,
    "allS": 19703196,
    "discN": 86,
    "discK": 65,
    "discS": 587859,
    "kakeN": 49,
    "kakeK": 48,
    "kakeS": 376547
   },
   "2026-04": {
    "allN": 3174,
    "allK": 885,
    "allS": 16776412,
    "discN": 53,
    "discK": 66,
    "discS": 372229,
    "kakeN": 35,
    "kakeK": 27,
    "kakeS": 202055
   },
   "2026-05": {
    "allN": 3390,
    "allK": 920,
    "allS": 18534424,
    "discN": 56,
    "discK": 37,
    "discS": 422063,
    "kakeN": 25,
    "kakeK": 14,
    "kakeS": 182231
   },
   "2026-06": {
    "allN": 3172,
    "allK": 986,
    "allS": 16387894,
    "discN": 63,
    "discK": 54,
    "discS": 398119,
    "kakeN": 25,
    "kakeK": 17,
    "kakeS": 181974
   },
   "2026-07": {
    "allN": 3371,
    "allK": 1011,
    "allS": 18074456,
    "discN": 69,
    "discK": 50,
    "discS": 360411,
    "kakeN": 60,
    "kakeK": 14,
    "kakeS": 317198
   },
   "2026-08": {
    "allN": 3353,
    "allK": 128,
    "allS": 17905504,
    "discN": 71,
    "discK": 0,
    "discS": 453048,
    "kakeN": 349,
    "kakeK": 0,
    "kakeS": 1827013
   },
   "2026-09": {
    "allN": 3388,
    "allK": 98,
    "allS": 17259657,
    "discN": 55,
    "discK": 0,
    "discS": 298646,
    "kakeN": 37,
    "kakeK": 0,
    "kakeS": 182730
   },
   "2026-11": {
    "allN": 4740,
    "allK": 8616,
    "allS": 23908266,
    "discN": 67,
    "discK": 145,
    "discS": 422188,
    "kakeN": 21,
    "kakeK": 42,
    "kakeS": 133664
   }
  },
  "collectedAt": "2026-12-08T03:46:20.036Z"
 },
 "0001006": {
  "months": {
   "2026-01": {
    "allN": 1524,
    "allK": 1228,
    "allS": 14752284,
    "discN": 11,
    "discK": 19,
    "discS": 55906,
    "kakeN": 47,
    "kakeK": 31,
    "kakeS": 508898
   },
   "2026-02": {
    "allN": 1494,
    "allK": 970,
    "allS": 13491531,
    "discN": 23,
    "discK": 38,
    "discS": 94627,
    "kakeN": 67,
    "kakeK": 49,
    "kakeS": 743414
   },
   "2026-03": {
    "allN": 1761,
    "allK": 1214,
    "allS": 15153639,
    "discN": 11,
    "discK": 11,
    "discS": 67564,
    "kakeN": 96,
    "kakeK": 68,
    "kakeS": 782900
   },
   "2026-04": {
    "allN": 1636,
    "allK": 1169,
    "allS": 13657297,
    "discN": 9,
    "discK": 9,
    "discS": 89442,
    "kakeN": 89,
    "kakeK": 98,
    "kakeS": 1033998
   },
   "2026-05": {
    "allN": 1842,
    "allK": 1487,
    "allS": 15828836,
    "discN": 16,
    "discK": 33,
    "discS": 143862,
    "kakeN": 75,
    "kakeK": 45,
    "kakeS": 696370
   },
   "2026-06": {
    "allN": 1515,
    "allK": 1124,
    "allS": 13291866,
    "discN": 8,
    "discK": 2,
    "discS": 37371,
    "kakeN": 69,
    "kakeK": 62,
    "kakeS": 652018
   },
   "2026-07": {
    "allN": 1702,
    "allK": 1339,
    "allS": 14390081,
    "discN": 10,
    "discK": 1,
    "discS": 59782,
    "kakeN": 118,
    "kakeK": 129,
    "kakeS": 930480
   },
   "2026-08": {
    "allN": 1854,
    "allK": 1354,
    "allS": 15885303,
    "discN": 11,
    "discK": 13,
    "discS": 105337,
    "kakeN": 137,
    "kakeK": 59,
    "kakeS": 1069359
   },
   "2026-09": {
    "allN": 1693,
    "allK": 987,
    "allS": 13949452,
    "discN": 14,
    "discK": 19,
    "discS": 100924,
    "kakeN": 120,
    "kakeK": 37,
    "kakeS": 814814
   },
   "2026-10": {
    "allN": 1865,
    "allK": 3076,
    "allS": 15101338,
    "discN": 7,
    "discK": 9,
    "discS": 24905,
    "kakeN": 127,
    "kakeK": 275,
    "kakeS": 1248213
   },
   "2026-11": {
    "allN": 2293,
    "allK": 5739,
    "allS": 18512458,
    "discN": 23,
    "discK": 73,
    "discS": 342357,
    "kakeN": 80,
    "kakeK": 240,
    "kakeS": 864277
   }
  },
  "collectedAt": "2026-12-08T03:04:17.408Z"
 },
 "0001015": {
  "months": {
   "2026-01": {
    "allN": 3890,
    "allK": 2249,
    "allS": 33210381,
    "discN": 23,
    "discK": 7,
    "discS": 90207,
    "kakeN": 1083,
    "kakeK": 227,
    "kakeS": 9080762
   },
   "2026-02": {
    "allN": 3519,
    "allK": 2423,
    "allS": 30146755,
    "discN": 26,
    "discK": 21,
    "discS": 127571,
    "kakeN": 967,
    "kakeK": 550,
    "kakeS": 8199688
   },
   "2026-03": {
    "allN": 4223,
    "allK": 3364,
    "allS": 37845146,
    "discN": 31,
    "discK": 12,
    "discS": 217809,
    "kakeN": 1133,
    "kakeK": 502,
    "kakeS": 10873106
   },
   "2026-04": {
    "allN": 4328,
    "allK": 3519,
    "allS": 38826729,
    "discN": 24,
    "discK": 9,
    "discS": 185406,
    "kakeN": 1156,
    "kakeK": 772,
    "kakeS": 12524943
   },
   "2026-05": {
    "allN": 4803,
    "allK": 3062,
    "allS": 38782267,
    "discN": 29,
    "discK": 37,
    "discS": 152065,
    "kakeN": 1273,
    "kakeK": 538,
    "kakeS": 10842147
   },
   "2026-06": {
    "allN": 3882,
    "allK": 2977,
    "allS": 31929190,
    "discN": 17,
    "discK": 17,
    "discS": 98894,
    "kakeN": 1079,
    "kakeK": 391,
    "kakeS": 9420000
   },
   "2026-07": {
    "allN": 4311,
    "allK": 3148,
    "allS": 35632786,
    "discN": 25,
    "discK": 23,
    "discS": 115065,
    "kakeN": 1165,
    "kakeK": 369,
    "kakeS": 9158714
   },
   "2026-08": {
    "allN": 4126,
    "allK": 2523,
    "allS": 34279905,
    "discN": 20,
    "discK": 22,
    "discS": 144181,
    "kakeN": 1117,
    "kakeK": 420,
    "kakeS": 8859574
   },
   "2026-09": {
    "allN": 3935,
    "allK": 2692,
    "allS": 32000456,
    "discN": 25,
    "discK": 38,
    "discS": 119305,
    "kakeN": 1117,
    "kakeK": 416,
    "kakeS": 9103143
   },
   "2026-10": {
    "allN": 5051,
    "allK": 9227,
    "allS": 40722302,
    "discN": 18,
    "discK": 57,
    "discS": 204865,
    "kakeN": 1120,
    "kakeK": 2147,
    "kakeS": 10263373
   },
   "2026-11": {
    "allN": 5629,
    "allK": 16236,
    "allS": 43974576,
    "discN": 18,
    "discK": 57,
    "discS": 86196,
    "kakeN": 1109,
    "kakeK": 3811,
    "kakeS": 9663739
   }
  },
  "collectedAt": "2026-12-08T03:10:18.809Z"
 },
 "0001069": {
  "months": {
   "2026-01": {
    "allN": 689,
    "allK": 333,
    "allS": 4058682,
    "discN": 4,
    "discK": 16,
    "discS": 23592,
    "kakeN": 277,
    "kakeK": 85,
    "kakeS": 1353197
   },
   "2026-02": {
    "allN": 684,
    "allK": 332,
    "allS": 3677610,
    "discN": 6,
    "discK": 4,
    "discS": 31563,
    "kakeN": 279,
    "kakeK": 93,
    "kakeS": 1126471
   },
   "2026-03": {
    "allN": 855,
    "allK": 381,
    "allS": 4657795,
    "discN": 8,
    "discK": 7,
    "discS": 39283,
    "kakeN": 365,
    "kakeK": 94,
    "kakeS": 1427741
   },
   "2026-04": {
    "allN": 783,
    "allK": 313,
    "allS": 4416137,
    "discN": 3,
    "discK": 0,
    "discS": 25511,
    "kakeN": 325,
    "kakeK": 96,
    "kakeS": 1470165
   },
   "2026-05": {
    "allN": 831,
    "allK": 405,
    "allS": 5082040,
    "discN": 2,
    "discK": 4,
    "discS": 9802,
    "kakeN": 323,
    "kakeK": 115,
    "kakeS": 1459483
   },
   "2026-06": {
    "allN": 783,
    "allK": 254,
    "allS": 4067316,
    "discN": 60,
    "discK": 3,
    "discS": 94397,
    "kakeN": 324,
    "kakeK": 58,
    "kakeS": 1153984
   },
   "2026-07": {
    "allN": 885,
    "allK": 362,
    "allS": 4416781,
    "discN": 121,
    "discK": 24,
    "discS": 144886,
    "kakeN": 357,
    "kakeK": 54,
    "kakeS": 1377709
   },
   "2026-08": {
    "allN": 833,
    "allK": 344,
    "allS": 4746200,
    "discN": 69,
    "discK": 8,
    "discS": 105694,
    "kakeN": 326,
    "kakeK": 81,
    "kakeS": 1407321
   },
   "2026-09": {
    "allN": 788,
    "allK": 92,
    "allS": 4063209,
    "discN": 45,
    "discK": 0,
    "discS": 59403,
    "kakeN": 299,
    "kakeK": 0,
    "kakeS": 1225827
   },
   "2026-10": {
    "allN": 1124,
    "allK": 1205,
    "allS": 4771995,
    "discN": 73,
    "discK": 38,
    "discS": 62792,
    "kakeN": 338,
    "kakeK": 217,
    "kakeS": 1173266
   },
   "2026-11": {
    "allN": 1375,
    "allK": 2605,
    "allS": 5993457,
    "discN": 93,
    "discK": 107,
    "discS": 100141,
    "kakeN": 333,
    "kakeK": 588,
    "kakeS": 1230588
   }
  },
  "collectedAt": "2026-12-08T03:12:18.801Z"
 },
 "0001097": {
  "months": {
   "2026-01": {
    "allN": 1521,
    "allK": 1206,
    "allS": 16721137,
    "discN": 14,
    "discK": 28,
    "discS": 129267,
    "kakeN": 414,
    "kakeK": 211,
    "kakeS": 3479629
   },
   "2026-02": {
    "allN": 1432,
    "allK": 954,
    "allS": 13942613,
    "discN": 17,
    "discK": 8,
    "discS": 196911,
    "kakeN": 391,
    "kakeK": 144,
    "kakeS": 3200274
   },
   "2026-03": {
    "allN": 1678,
    "allK": 1711,
    "allS": 20121994,
    "discN": 15,
    "discK": 11,
    "discS": 183346,
    "kakeN": 468,
    "kakeK": 290,
    "kakeS": 4562024
   },
   "2026-04": {
    "allN": 1577,
    "allK": 1121,
    "allS": 16863439,
    "discN": 23,
    "discK": 45,
    "discS": 150215,
    "kakeN": 465,
    "kakeK": 252,
    "kakeS": 3921444
   },
   "2026-05": {
    "allN": 1801,
    "allK": 1291,
    "allS": 18140773,
    "discN": 24,
    "discK": 34,
    "discS": 118459,
    "kakeN": 461,
    "kakeK": 207,
    "kakeS": 4051870
   },
   "2026-06": {
    "allN": 1638,
    "allK": 1256,
    "allS": 16395012,
    "discN": 14,
    "discK": 18,
    "discS": 84151,
    "kakeN": 411,
    "kakeK": 150,
    "kakeS": 3411153
   },
   "2026-07": {
    "allN": 1586,
    "allK": 1290,
    "allS": 16837408,
    "discN": 20,
    "discK": 24,
    "discS": 108102,
    "kakeN": 455,
    "kakeK": 221,
    "kakeS": 3593011
   },
   "2026-08": {
    "allN": 1666,
    "allK": 1396,
    "allS": 17802429,
    "discN": 20,
    "discK": 56,
    "discS": 146519,
    "kakeN": 472,
    "kakeK": 213,
    "kakeS": 3993335
   },
   "2026-09": {
    "allN": 1558,
    "allK": 1096,
    "allS": 15602941,
    "discN": 22,
    "discK": 44,
    "discS": 183661,
    "kakeN": 394,
    "kakeK": 168,
    "kakeS": 3343466
   },
   "2026-10": {
    "allN": 1787,
    "allK": 3536,
    "allS": 17598186,
    "discN": 25,
    "discK": 44,
    "discS": 99934,
    "kakeN": 370,
    "kakeK": 493,
    "kakeS": 3015903
   },
   "2026-11": {
    "allN": 1954,
    "allK": 5887,
    "allS": 19789188,
    "discN": 26,
    "discK": 69,
    "discS": 105872,
    "kakeN": 383,
    "kakeK": 1098,
    "kakeS": 3598231
   }
  },
  "collectedAt": "2026-12-08T03:15:25.926Z"
 },
 "0001111": {
  "months": {
   "2026-01": {
    "allN": 1049,
    "allK": 1010,
    "allS": 5970541,
    "discN": 21,
    "discK": 26,
    "discS": 93901,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-02": {
    "allN": 1041,
    "allK": 882,
    "allS": 5840186,
    "discN": 5,
    "discK": 6,
    "discS": 34026,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-03": {
    "allN": 1245,
    "allK": 1307,
    "allS": 7015980,
    "discN": 16,
    "discK": 35,
    "discS": 123334,
    "kakeN": 1,
    "kakeK": 0,
    "kakeS": 6336
   },
   "2026-04": {
    "allN": 1191,
    "allK": 1128,
    "allS": 6451492,
    "discN": 7,
    "discK": 10,
    "discS": 40590,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-05": {
    "allN": 1301,
    "allK": 1216,
    "allS": 6850873,
    "discN": 11,
    "discK": 6,
    "discS": 49229,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-06": {
    "allN": 1071,
    "allK": 1013,
    "allS": 5973356,
    "discN": 8,
    "discK": 9,
    "discS": 43268,
    "kakeN": 1,
    "kakeK": 0,
    "kakeS": 2383
   },
   "2026-07": {
    "allN": 1095,
    "allK": 856,
    "allS": 5672774,
    "discN": 18,
    "discK": 49,
    "discS": 89839,
    "kakeN": 19,
    "kakeK": 13,
    "kakeS": 97168
   },
   "2026-08": {
    "allN": 1239,
    "allK": 180,
    "allS": 6072696,
    "discN": 5,
    "discK": 0,
    "discS": 25119,
    "kakeN": 13,
    "kakeK": 0,
    "kakeS": 51274
   },
   "2026-09": {
    "allN": 1134,
    "allK": 166,
    "allS": 5783606,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 10,
    "kakeK": 0,
    "kakeS": 46904
   },
   "2026-10": {
    "allN": 1629,
    "allK": 2673,
    "allS": 8842745,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 24,
    "kakeK": 14,
    "kakeS": 102151
   },
   "2026-11": {
    "allN": 2217,
    "allK": 5817,
    "allS": 11927151,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 12,
    "kakeK": 31,
    "kakeS": 76485
   }
  },
  "collectedAt": "2026-12-08T03:16:58.565Z"
 },
 "0001131": {
  "months": {
   "2026-01": {
    "allN": 960,
    "allK": 290,
    "allS": 7417296,
    "discN": 6,
    "discK": 12,
    "discS": 55404,
    "kakeN": 346,
    "kakeK": 44,
    "kakeS": 2065709
   },
   "2026-02": {
    "allN": 967,
    "allK": 304,
    "allS": 6723582,
    "discN": 7,
    "discK": 2,
    "discS": 55807,
    "kakeN": 343,
    "kakeK": 53,
    "kakeS": 1931089
   },
   "2026-03": {
    "allN": 1192,
    "allK": 619,
    "allS": 8908920,
    "discN": 6,
    "discK": 5,
    "discS": 31641,
    "kakeN": 441,
    "kakeK": 107,
    "kakeS": 3061182
   },
   "2026-04": {
    "allN": 1058,
    "allK": 437,
    "allS": 7291615,
    "discN": 3,
    "discK": 2,
    "discS": 18473,
    "kakeN": 322,
    "kakeK": 67,
    "kakeS": 1894172
   },
   "2026-05": {
    "allN": 1260,
    "allK": 384,
    "allS": 8284016,
    "discN": 4,
    "discK": 3,
    "discS": 18155,
    "kakeN": 393,
    "kakeK": 77,
    "kakeS": 2403511
   },
   "2026-06": {
    "allN": 911,
    "allK": 312,
    "allS": 6370494,
    "discN": 4,
    "discK": 4,
    "discS": 22920,
    "kakeN": 267,
    "kakeK": 57,
    "kakeS": 1510741
   },
   "2026-07": {
    "allN": 919,
    "allK": 410,
    "allS": 6864408,
    "discN": 4,
    "discK": 6,
    "discS": 23753,
    "kakeN": 322,
    "kakeK": 126,
    "kakeS": 2644103
   },
   "2026-08": {
    "allN": 1006,
    "allK": 541,
    "allS": 7693804,
    "discN": 4,
    "discK": 10,
    "discS": 67048,
    "kakeN": 345,
    "kakeK": 104,
    "kakeS": 2231835
   },
   "2026-09": {
    "allN": 1059,
    "allK": 532,
    "allS": 7648754,
    "discN": 11,
    "discK": 12,
    "discS": 98188,
    "kakeN": 386,
    "kakeK": 141,
    "kakeS": 2607275
   },
   "2026-10": {
    "allN": 1358,
    "allK": 1713,
    "allS": 8786308,
    "discN": 8,
    "discK": 14,
    "discS": 40135,
    "kakeN": 390,
    "kakeK": 388,
    "kakeS": 2467067
   },
   "2026-11": {
    "allN": 1436,
    "allK": 3423,
    "allS": 10046909,
    "discN": 9,
    "discK": 20,
    "discS": 52590,
    "kakeN": 319,
    "kakeK": 723,
    "kakeS": 1951541
   }
  },
  "collectedAt": "2026-12-08T03:19:11.177Z"
 },
 "0001137": {
  "months": {
   "2026-01": {
    "allN": 970,
    "allK": 910,
    "allS": 7105329,
    "discN": 19,
    "discK": 21,
    "discS": 130501,
    "kakeN": 24,
    "kakeK": 16,
    "kakeS": 189375
   },
   "2026-02": {
    "allN": 989,
    "allK": 893,
    "allS": 6920754,
    "discN": 16,
    "discK": 30,
    "discS": 84121,
    "kakeN": 36,
    "kakeK": 18,
    "kakeS": 323791
   },
   "2026-03": {
    "allN": 1138,
    "allK": 822,
    "allS": 7625192,
    "discN": 30,
    "discK": 32,
    "discS": 154239,
    "kakeN": 32,
    "kakeK": 31,
    "kakeS": 274051
   },
   "2026-04": {
    "allN": 935,
    "allK": 664,
    "allS": 6037737,
    "discN": 21,
    "discK": 10,
    "discS": 72785,
    "kakeN": 30,
    "kakeK": 18,
    "kakeS": 233356
   },
   "2026-05": {
    "allN": 1068,
    "allK": 772,
    "allS": 6734691,
    "discN": 31,
    "discK": 26,
    "discS": 138306,
    "kakeN": 21,
    "kakeK": 17,
    "kakeS": 181551
   },
   "2026-06": {
    "allN": 1027,
    "allK": 919,
    "allS": 6456178,
    "discN": 30,
    "discK": 36,
    "discS": 104748,
    "kakeN": 20,
    "kakeK": 30,
    "kakeS": 227264
   },
   "2026-07": {
    "allN": 1107,
    "allK": 867,
    "allS": 6861870,
    "discN": 32,
    "discK": 43,
    "discS": 170250,
    "kakeN": 39,
    "kakeK": 13,
    "kakeS": 198329
   },
   "2026-08": {
    "allN": 1126,
    "allK": 750,
    "allS": 7071709,
    "discN": 15,
    "discK": 17,
    "discS": 87376,
    "kakeN": 34,
    "kakeK": 18,
    "kakeS": 267527
   },
   "2026-09": {
    "allN": 1000,
    "allK": 124,
    "allS": 6277459,
    "discN": 8,
    "discK": 0,
    "discS": 34157,
    "kakeN": 28,
    "kakeK": 0,
    "kakeS": 153274
   },
   "2026-10": {
    "allN": 1336,
    "allK": 1957,
    "allS": 7962926,
    "discN": 11,
    "discK": 15,
    "discS": 68498,
    "kakeN": 38,
    "kakeK": 33,
    "kakeS": 205494
   },
   "2026-11": {
    "allN": 1855,
    "allK": 4626,
    "allS": 10905529,
    "discN": 23,
    "discK": 75,
    "discS": 124707,
    "kakeN": 40,
    "kakeK": 100,
    "kakeS": 266925
   }
  },
  "collectedAt": "2026-12-08T03:20:58.312Z"
 },
 "0001151": {
  "months": {
   "2026-01": {
    "allN": 748,
    "allK": 604,
    "allS": 5424374,
    "discN": 5,
    "discK": 26,
    "discS": 80891,
    "kakeN": 252,
    "kakeK": 121,
    "kakeS": 1650102
   },
   "2026-02": {
    "allN": 774,
    "allK": 526,
    "allS": 5514940,
    "discN": 10,
    "discK": 6,
    "discS": 82678,
    "kakeN": 262,
    "kakeK": 94,
    "kakeS": 1656978
   },
   "2026-03": {
    "allN": 820,
    "allK": 614,
    "allS": 5840243,
    "discN": 17,
    "discK": 28,
    "discS": 150579,
    "kakeN": 261,
    "kakeK": 104,
    "kakeS": 1633811
   },
   "2026-04": {
    "allN": 86,
    "allK": 152,
    "allS": 795891,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 6,
    "kakeK": 0,
    "kakeS": 40438
   },
   "2026-05": {
    "allN": 481,
    "allK": 427,
    "allS": 4092322,
    "discN": 13,
    "discK": 16,
    "discS": 126359,
    "kakeN": 26,
    "kakeK": 17,
    "kakeS": 252031
   },
   "2026-06": {
    "allN": 516,
    "allK": 262,
    "allS": 4085256,
    "discN": 9,
    "discK": 4,
    "discS": 51345,
    "kakeN": 15,
    "kakeK": 7,
    "kakeS": 123638
   },
   "2026-07": {
    "allN": 427,
    "allK": 208,
    "allS": 2914493,
    "discN": 7,
    "discK": 0,
    "discS": 38845,
    "kakeN": 25,
    "kakeK": 4,
    "kakeS": 127461
   },
   "2026-08": {
    "allN": 455,
    "allK": 90,
    "allS": 2558642,
    "discN": 11,
    "discK": 0,
    "discS": 54512,
    "kakeN": 28,
    "kakeK": 0,
    "kakeS": 123185
   },
   "2026-09": {
    "allN": 490,
    "allK": 67,
    "allS": 3059498,
    "discN": 16,
    "discK": 0,
    "discS": 115950,
    "kakeN": 24,
    "kakeK": 0,
    "kakeS": 130525
   },
   "2026-10": {
    "allN": 822,
    "allK": 1258,
    "allS": 4706354,
    "discN": 27,
    "discK": 35,
    "discS": 114852,
    "kakeN": 53,
    "kakeK": 81,
    "kakeS": 281705
   },
   "2026-11": {
    "allN": 1519,
    "allK": 3648,
    "allS": 9895220,
    "discN": 15,
    "discK": 37,
    "discS": 72670,
    "kakeN": 97,
    "kakeK": 230,
    "kakeS": 694707
   }
  },
  "collectedAt": "2026-12-08T03:23:54.853Z"
 },
 "0001154": {
  "months": {
   "2026-01": {
    "allN": 243,
    "allK": 231,
    "allS": 4294422,
    "discN": 1,
    "discK": 2,
    "discS": 9134,
    "kakeN": 41,
    "kakeK": 13,
    "kakeS": 670563
   },
   "2026-02": {
    "allN": 289,
    "allK": 342,
    "allS": 5007692,
    "discN": 1,
    "discK": 2,
    "discS": 11999,
    "kakeN": 50,
    "kakeK": 26,
    "kakeS": 705431
   },
   "2026-03": {
    "allN": 323,
    "allK": 377,
    "allS": 5955534,
    "discN": 3,
    "discK": 6,
    "discS": 69899,
    "kakeN": 61,
    "kakeK": 36,
    "kakeS": 855713
   },
   "2026-04": {
    "allN": 327,
    "allK": 372,
    "allS": 6016118,
    "discN": 3,
    "discK": 3,
    "discS": 38901,
    "kakeN": 50,
    "kakeK": 57,
    "kakeS": 860963
   },
   "2026-05": {
    "allN": 372,
    "allK": 428,
    "allS": 6576654,
    "discN": 1,
    "discK": 0,
    "discS": 11356,
    "kakeN": 40,
    "kakeK": 51,
    "kakeS": 725444
   },
   "2026-06": {
    "allN": 356,
    "allK": 393,
    "allS": 6735963,
    "discN": 2,
    "discK": 2,
    "discS": 11912,
    "kakeN": 57,
    "kakeK": 36,
    "kakeS": 929478
   },
   "2026-07": {
    "allN": 419,
    "allK": 506,
    "allS": 7919414,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 71,
    "kakeK": 66,
    "kakeS": 1168808
   },
   "2026-08": {
    "allN": 376,
    "allK": 379,
    "allS": 7008639,
    "discN": 1,
    "discK": 0,
    "discS": 14989,
    "kakeN": 79,
    "kakeK": 44,
    "kakeS": 1175909
   },
   "2026-09": {
    "allN": 320,
    "allK": 312,
    "allS": 5504894,
    "discN": 2,
    "discK": 2,
    "discS": 5112,
    "kakeN": 47,
    "kakeK": 24,
    "kakeS": 717599
   },
   "2026-10": {
    "allN": 344,
    "allK": 658,
    "allS": 6227692,
    "discN": 3,
    "discK": 2,
    "discS": 7345,
    "kakeN": 57,
    "kakeK": 100,
    "kakeS": 980413
   },
   "2026-11": {
    "allN": 423,
    "allK": 1145,
    "allS": 6761542,
    "discN": 8,
    "discK": 14,
    "discS": 63076,
    "kakeN": 43,
    "kakeK": 121,
    "kakeS": 692188
   }
  },
  "collectedAt": "2026-12-08T03:26:58.418Z"
 },
 "0001160": {
  "months": {
   "2026-01": {
    "allN": 1944,
    "allK": 46,
    "allS": 5803298,
    "discN": 14,
    "discK": 0,
    "discS": 21108,
    "kakeN": 1067,
    "kakeK": 5,
    "kakeS": 3066579
   },
   "2026-02": {
    "allN": 1829,
    "allK": 107,
    "allS": 5735375,
    "discN": 6,
    "discK": 0,
    "discS": 12855,
    "kakeN": 996,
    "kakeK": 22,
    "kakeS": 2980710
   },
   "2026-03": {
    "allN": 2139,
    "allK": 59,
    "allS": 6133635,
    "discN": 27,
    "discK": 0,
    "discS": 25535,
    "kakeN": 1147,
    "kakeK": 2,
    "kakeS": 3180564
   },
   "2026-04": {
    "allN": 1986,
    "allK": 66,
    "allS": 5100150,
    "discN": 45,
    "discK": 0,
    "discS": 45610,
    "kakeN": 1007,
    "kakeK": 3,
    "kakeS": 2467343
   },
   "2026-05": {
    "allN": 2353,
    "allK": 60,
    "allS": 6429083,
    "discN": 32,
    "discK": 0,
    "discS": 52623,
    "kakeN": 1268,
    "kakeK": 6,
    "kakeS": 3212708
   },
   "2026-06": {
    "allN": 1879,
    "allK": 34,
    "allS": 5289187,
    "discN": 20,
    "discK": 0,
    "discS": 36807,
    "kakeN": 1016,
    "kakeK": 1,
    "kakeS": 2620948
   },
   "2026-07": {
    "allN": 2571,
    "allK": 128,
    "allS": 8413742,
    "discN": 25,
    "discK": 1,
    "discS": 40152,
    "kakeN": 1385,
    "kakeK": 23,
    "kakeS": 4159216
   },
   "2026-08": {
    "allN": 2635,
    "allK": 88,
    "allS": 8691484,
    "discN": 19,
    "discK": 0,
    "discS": 24164,
    "kakeN": 1443,
    "kakeK": 13,
    "kakeS": 4335048
   },
   "2026-09": {
    "allN": 2251,
    "allK": 48,
    "allS": 6186903,
    "discN": 17,
    "discK": 0,
    "discS": 20843,
    "kakeN": 1223,
    "kakeK": 12,
    "kakeS": 3150405
   },
   "2026-10": {
    "allN": 2318,
    "allK": 2121,
    "allS": 5902156,
    "discN": 11,
    "discK": 6,
    "discS": 11786,
    "kakeN": 961,
    "kakeK": 632,
    "kakeS": 2255464
   },
   "2026-11": {
    "allN": 2443,
    "allK": 4315,
    "allS": 6142428,
    "discN": 23,
    "discK": 35,
    "discS": 42378,
    "kakeN": 825,
    "kakeK": 1380,
    "kakeS": 1902986
   }
  },
  "collectedAt": "2026-12-08T03:30:14.814Z"
 },
 "0001162": {
  "months": {
   "2026-01": {
    "allN": 713,
    "allK": 599,
    "allS": 5674600,
    "discN": 9,
    "discK": 11,
    "discS": 58097,
    "kakeN": 22,
    "kakeK": 14,
    "kakeS": 219597
   },
   "2026-02": {
    "allN": 632,
    "allK": 490,
    "allS": 4867702,
    "discN": 5,
    "discK": 9,
    "discS": 50975,
    "kakeN": 19,
    "kakeK": 11,
    "kakeS": 138971
   },
   "2026-03": {
    "allN": 723,
    "allK": 581,
    "allS": 5223459,
    "discN": 4,
    "discK": 0,
    "discS": 30939,
    "kakeN": 40,
    "kakeK": 35,
    "kakeS": 224136
   },
   "2026-04": {
    "allN": 591,
    "allK": 434,
    "allS": 4100111,
    "discN": 10,
    "discK": 26,
    "discS": 72739,
    "kakeN": 18,
    "kakeK": 7,
    "kakeS": 135696
   },
   "2026-05": {
    "allN": 692,
    "allK": 591,
    "allS": 4723579,
    "discN": 12,
    "discK": 17,
    "discS": 51307,
    "kakeN": 15,
    "kakeK": 12,
    "kakeS": 109924
   },
   "2026-06": {
    "allN": 658,
    "allK": 526,
    "allS": 4239157,
    "discN": 3,
    "discK": 2,
    "discS": 11843,
    "kakeN": 16,
    "kakeK": 3,
    "kakeS": 99660
   },
   "2026-07": {
    "allN": 624,
    "allK": 411,
    "allS": 4216251,
    "discN": 5,
    "discK": 0,
    "discS": 23000,
    "kakeN": 26,
    "kakeK": 13,
    "kakeS": 158411
   },
   "2026-08": {
    "allN": 707,
    "allK": 584,
    "allS": 4823058,
    "discN": 10,
    "discK": 8,
    "discS": 50783,
    "kakeN": 18,
    "kakeK": 11,
    "kakeS": 109426
   },
   "2026-09": {
    "allN": 657,
    "allK": 285,
    "allS": 3922433,
    "discN": 1,
    "discK": 0,
    "discS": 5265,
    "kakeN": 31,
    "kakeK": 0,
    "kakeS": 192458
   },
   "2026-10": {
    "allN": 978,
    "allK": 1407,
    "allS": 6214797,
    "discN": 4,
    "discK": 4,
    "discS": 19610,
    "kakeN": 59,
    "kakeK": 74,
    "kakeS": 395995
   },
   "2026-11": {
    "allN": 1340,
    "allK": 3094,
    "allS": 8244290,
    "discN": 8,
    "discK": 19,
    "discS": 42745,
    "kakeN": 28,
    "kakeK": 73,
    "kakeS": 200049
   }
  },
  "collectedAt": "2026-12-08T03:31:52.340Z"
 },
 "0001163": {
  "months": {
   "2026-01": {
    "allN": 1136,
    "allK": 593,
    "allS": 10888082,
    "discN": 71,
    "discK": 53,
    "discS": 600217,
    "kakeN": 323,
    "kakeK": 107,
    "kakeS": 2753212
   },
   "2026-02": {
    "allN": 972,
    "allK": 427,
    "allS": 9105567,
    "discN": 59,
    "discK": 18,
    "discS": 465355,
    "kakeN": 254,
    "kakeK": 74,
    "kakeS": 2047310
   },
   "2026-03": {
    "allN": 1145,
    "allK": 495,
    "allS": 10981749,
    "discN": 13,
    "discK": 16,
    "discS": 86013,
    "kakeN": 309,
    "kakeK": 71,
    "kakeS": 2777757
   },
   "2026-04": {
    "allN": 998,
    "allK": 418,
    "allS": 9456212,
    "discN": 10,
    "discK": 10,
    "discS": 69183,
    "kakeN": 277,
    "kakeK": 91,
    "kakeS": 2325431
   },
   "2026-05": {
    "allN": 1196,
    "allK": 393,
    "allS": 11078747,
    "discN": 6,
    "discK": 8,
    "discS": 28443,
    "kakeN": 331,
    "kakeK": 79,
    "kakeS": 2704547
   },
   "2026-06": {
    "allN": 1077,
    "allK": 427,
    "allS": 10111345,
    "discN": 8,
    "discK": 4,
    "discS": 44532,
    "kakeN": 275,
    "kakeK": 64,
    "kakeS": 2300320
   },
   "2026-07": {
    "allN": 1205,
    "allK": 608,
    "allS": 11738054,
    "discN": 12,
    "discK": 8,
    "discS": 78764,
    "kakeN": 346,
    "kakeK": 111,
    "kakeS": 3238123
   },
   "2026-08": {
    "allN": 1213,
    "allK": 574,
    "allS": 11651170,
    "discN": 6,
    "discK": 4,
    "discS": 43537,
    "kakeN": 330,
    "kakeK": 123,
    "kakeS": 3021598
   },
   "2026-09": {
    "allN": 1158,
    "allK": 477,
    "allS": 10849569,
    "discN": 3,
    "discK": 7,
    "discS": 10211,
    "kakeN": 299,
    "kakeK": 65,
    "kakeS": 2528988
   },
   "2026-10": {
    "allN": 1248,
    "allK": 1672,
    "allS": 11445703,
    "discN": 4,
    "discK": 5,
    "discS": 12745,
    "kakeN": 301,
    "kakeK": 315,
    "kakeS": 2630240
   },
   "2026-11": {
    "allN": 1563,
    "allK": 3786,
    "allS": 14270687,
    "discN": 5,
    "discK": 11,
    "discS": 26515,
    "kakeN": 283,
    "kakeK": 632,
    "kakeS": 2369440
   }
  },
  "collectedAt": "2026-12-08T03:39:10.149Z"
 },
 "0001169": {
  "months": {
   "2026-01": {
    "allN": 1248,
    "allK": 688,
    "allS": 10758396,
    "discN": 8,
    "discK": 0,
    "discS": 75188,
    "kakeN": 503,
    "kakeK": 226,
    "kakeS": 4156062
   },
   "2026-02": {
    "allN": 1114,
    "allK": 637,
    "allS": 9372988,
    "discN": 5,
    "discK": 5,
    "discS": 14610,
    "kakeN": 399,
    "kakeK": 156,
    "kakeS": 3216857
   },
   "2026-03": {
    "allN": 1314,
    "allK": 1003,
    "allS": 11104637,
    "discN": 17,
    "discK": 49,
    "discS": 269779,
    "kakeN": 504,
    "kakeK": 244,
    "kakeS": 3600998
   },
   "2026-04": {
    "allN": 1151,
    "allK": 718,
    "allS": 9282418,
    "discN": 7,
    "discK": 33,
    "discS": 155638,
    "kakeN": 479,
    "kakeK": 203,
    "kakeS": 3395848
   },
   "2026-05": {
    "allN": 1345,
    "allK": 889,
    "allS": 10980416,
    "discN": 2,
    "discK": 0,
    "discS": 8659,
    "kakeN": 493,
    "kakeK": 139,
    "kakeS": 3429598
   },
   "2026-06": {
    "allN": 1060,
    "allK": 747,
    "allS": 9488438,
    "discN": 6,
    "discK": 2,
    "discS": 29190,
    "kakeN": 314,
    "kakeK": 135,
    "kakeS": 2555033
   },
   "2026-07": {
    "allN": 1051,
    "allK": 822,
    "allS": 9091974,
    "discN": 10,
    "discK": 28,
    "discS": 169361,
    "kakeN": 317,
    "kakeK": 111,
    "kakeS": 2612590
   },
   "2026-08": {
    "allN": 1224,
    "allK": 858,
    "allS": 10310980,
    "discN": 7,
    "discK": 5,
    "discS": 46067,
    "kakeN": 396,
    "kakeK": 189,
    "kakeS": 3108793
   },
   "2026-09": {
    "allN": 1093,
    "allK": 694,
    "allS": 9215226,
    "discN": 9,
    "discK": 10,
    "discS": 166795,
    "kakeN": 361,
    "kakeK": 181,
    "kakeS": 2878043
   },
   "2026-10": {
    "allN": 1346,
    "allK": 2166,
    "allS": 11613493,
    "discN": 7,
    "discK": 12,
    "discS": 41827,
    "kakeN": 361,
    "kakeK": 608,
    "kakeS": 3483012
   },
   "2026-11": {
    "allN": 1677,
    "allK": 4163,
    "allS": 12782789,
    "discN": 23,
    "discK": 28,
    "discS": 78640,
    "kakeN": 307,
    "kakeK": 967,
    "kakeS": 3003323
   }
  },
  "collectedAt": "2026-12-08T03:49:34.482Z"
 },
 "0001712": {
  "months": {
   "2026-01": {
    "allN": 839,
    "allK": 628,
    "allS": 12166716,
    "discN": 3,
    "discK": 10,
    "discS": 36782,
    "kakeN": 52,
    "kakeK": 27,
    "kakeS": 858508
   },
   "2026-02": {
    "allN": 697,
    "allK": 709,
    "allS": 10825186,
    "discN": 5,
    "discK": 5,
    "discS": 40519,
    "kakeN": 54,
    "kakeK": 174,
    "kakeS": 1445089
   },
   "2026-03": {
    "allN": 806,
    "allK": 775,
    "allS": 13266553,
    "discN": 1,
    "discK": 2,
    "discS": 6001,
    "kakeN": 66,
    "kakeK": 100,
    "kakeS": 1956053
   },
   "2026-04": {
    "allN": 757,
    "allK": 644,
    "allS": 12493908,
    "discN": 1,
    "discK": 2,
    "discS": 7300,
    "kakeN": 64,
    "kakeK": 103,
    "kakeS": 2123364
   },
   "2026-05": {
    "allN": 873,
    "allK": 605,
    "allS": 12138229,
    "discN": 4,
    "discK": 4,
    "discS": 27956,
    "kakeN": 58,
    "kakeK": 9,
    "kakeS": 1327130
   },
   "2026-06": {
    "allN": 783,
    "allK": 929,
    "allS": 12463555,
    "discN": 3,
    "discK": 3,
    "discS": 30112,
    "kakeN": 67,
    "kakeK": 77,
    "kakeS": 1467516
   },
   "2026-07": {
    "allN": 760,
    "allK": 860,
    "allS": 11513640,
    "discN": 1,
    "discK": 0,
    "discS": 1170,
    "kakeN": 57,
    "kakeK": 106,
    "kakeS": 1180482
   },
   "2026-08": {
    "allN": 801,
    "allK": 903,
    "allS": 11970601,
    "discN": 10,
    "discK": 4,
    "discS": 90114,
    "kakeN": 61,
    "kakeK": 107,
    "kakeS": 1260287
   },
   "2026-09": {
    "allN": 793,
    "allK": 538,
    "allS": 11130243,
    "discN": 3,
    "discK": 6,
    "discS": 31848,
    "kakeN": 47,
    "kakeK": 48,
    "kakeS": 770456
   },
   "2026-10": {
    "allN": 1055,
    "allK": 1641,
    "allS": 13876035,
    "discN": 2,
    "discK": 1,
    "discS": 10664,
    "kakeN": 53,
    "kakeK": 152,
    "kakeS": 1017740
   },
   "2026-11": {
    "allN": 1149,
    "allK": 3096,
    "allS": 14917967,
    "discN": 5,
    "discK": 8,
    "discS": 50062,
    "kakeN": 38,
    "kakeK": 287,
    "kakeS": 785958
   }
  },
  "collectedAt": "2026-12-08T03:51:16.463Z"
 },
 "0001713": {
  "months": {
   "2026-01": {
    "allN": 2404,
    "allK": 666,
    "allS": 8539420,
    "discN": 232,
    "discK": 67,
    "discS": 926882,
    "kakeN": 28,
    "kakeK": 1,
    "kakeS": 157176
   },
   "2026-02": {
    "allN": 1815,
    "allK": 399,
    "allS": 6813922,
    "discN": 131,
    "discK": 21,
    "discS": 480426,
    "kakeN": 35,
    "kakeK": 5,
    "kakeS": 247600
   },
   "2026-03": {
    "allN": 2053,
    "allK": 453,
    "allS": 8156910,
    "discN": 171,
    "discK": 50,
    "discS": 647333,
    "kakeN": 83,
    "kakeK": 12,
    "kakeS": 612422
   },
   "2026-04": {
    "allN": 1880,
    "allK": 427,
    "allS": 6928611,
    "discN": 181,
    "discK": 44,
    "discS": 674881,
    "kakeN": 19,
    "kakeK": 0,
    "kakeS": 107240
   },
   "2026-05": {
    "allN": 2135,
    "allK": 531,
    "allS": 7430499,
    "discN": 236,
    "discK": 54,
    "discS": 849295,
    "kakeN": 20,
    "kakeK": 13,
    "kakeS": 92843
   },
   "2026-06": {
    "allN": 1776,
    "allK": 350,
    "allS": 6437591,
    "discN": 138,
    "discK": 35,
    "discS": 500325,
    "kakeN": 32,
    "kakeK": 9,
    "kakeS": 160345
   },
   "2026-07": {
    "allN": 2086,
    "allK": 488,
    "allS": 7475687,
    "discN": 188,
    "discK": 28,
    "discS": 686858,
    "kakeN": 23,
    "kakeK": 20,
    "kakeS": 152004
   },
   "2026-08": {
    "allN": 2410,
    "allK": 447,
    "allS": 8629253,
    "discN": 238,
    "discK": 53,
    "discS": 899054,
    "kakeN": 28,
    "kakeK": 9,
    "kakeS": 226973
   },
   "2026-09": {
    "allN": 2021,
    "allK": 329,
    "allS": 7058919,
    "discN": 200,
    "discK": 53,
    "discS": 720357,
    "kakeN": 34,
    "kakeK": 2,
    "kakeS": 203383
   },
   "2026-10": {
    "allN": 2165,
    "allK": 2585,
    "allS": 7916688,
    "discN": 162,
    "discK": 159,
    "discS": 561346,
    "kakeN": 31,
    "kakeK": 36,
    "kakeS": 202360
   },
   "2026-11": {
    "allN": 2602,
    "allK": 5974,
    "allS": 8459868,
    "discN": 127,
    "discK": 327,
    "discS": 441462,
    "kakeN": 6,
    "kakeK": 11,
    "kakeS": 28280
   }
  },
  "collectedAt": "2026-12-08T03:55:17.206Z"
 },
 "0001728": {
  "months": {
   "2026-01": {
    "allN": 1040,
    "allK": 466,
    "allS": 4364947,
    "discN": 10,
    "discK": 7,
    "discS": 42428,
    "kakeN": 6,
    "kakeK": 5,
    "kakeS": 38816
   },
   "2026-02": {
    "allN": 1179,
    "allK": 556,
    "allS": 4702931,
    "discN": 10,
    "discK": 6,
    "discS": 45124,
    "kakeN": 7,
    "kakeK": 1,
    "kakeS": 34584
   },
   "2026-03": {
    "allN": 1484,
    "allK": 850,
    "allS": 6093587,
    "discN": 14,
    "discK": 6,
    "discS": 69564,
    "kakeN": 22,
    "kakeK": 10,
    "kakeS": 180374
   },
   "2026-04": {
    "allN": 1666,
    "allK": 793,
    "allS": 7924926,
    "discN": 9,
    "discK": 7,
    "discS": 52458,
    "kakeN": 37,
    "kakeK": 10,
    "kakeS": 405848
   },
   "2026-05": {
    "allN": 1332,
    "allK": 496,
    "allS": 5712395,
    "discN": 5,
    "discK": 1,
    "discS": 16071,
    "kakeN": 12,
    "kakeK": 11,
    "kakeS": 121397
   },
   "2026-06": {
    "allN": 1163,
    "allK": 442,
    "allS": 4779374,
    "discN": 13,
    "discK": 20,
    "discS": 100966,
    "kakeN": 12,
    "kakeK": 2,
    "kakeS": 51022
   },
   "2026-07": {
    "allN": 1352,
    "allK": 537,
    "allS": 5867742,
    "discN": 12,
    "discK": 1,
    "discS": 54290,
    "kakeN": 152,
    "kakeK": 30,
    "kakeS": 597769
   },
   "2026-08": {
    "allN": 1232,
    "allK": 435,
    "allS": 4943337,
    "discN": 6,
    "discK": 1,
    "discS": 17563,
    "kakeN": 134,
    "kakeK": 27,
    "kakeS": 437688
   },
   "2026-09": {
    "allN": 1138,
    "allK": 414,
    "allS": 4786689,
    "discN": 4,
    "discK": 6,
    "discS": 23431,
    "kakeN": 92,
    "kakeK": 10,
    "kakeS": 299574
   },
   "2026-10": {
    "allN": 1831,
    "allK": 2038,
    "allS": 6958498,
    "discN": 5,
    "discK": 12,
    "discS": 31572,
    "kakeN": 113,
    "kakeK": 73,
    "kakeS": 367904
   },
   "2026-11": {
    "allN": 2527,
    "allK": 4078,
    "allS": 8561771,
    "discN": 2,
    "discK": 3,
    "discS": 5736,
    "kakeN": 67,
    "kakeK": 104,
    "kakeS": 212450
   }
  },
  "collectedAt": "2026-12-08T03:57:19.452Z"
 },
 "0001729": {
  "months": {
   "2026-01": {
    "allN": 580,
    "allK": 190,
    "allS": 4494472,
    "discN": 4,
    "discK": 2,
    "discS": 19531,
    "kakeN": 160,
    "kakeK": 45,
    "kakeS": 1151871
   },
   "2026-02": {
    "allN": 533,
    "allK": 224,
    "allS": 3999498,
    "discN": 3,
    "discK": 5,
    "discS": 26728,
    "kakeN": 152,
    "kakeK": 55,
    "kakeS": 1059147
   },
   "2026-03": {
    "allN": 563,
    "allK": 179,
    "allS": 4227746,
    "discN": 1,
    "discK": 0,
    "discS": 3317,
    "kakeN": 162,
    "kakeK": 52,
    "kakeS": 1077626
   },
   "2026-04": {
    "allN": 529,
    "allK": 192,
    "allS": 3848929,
    "discN": 2,
    "discK": 0,
    "discS": 6776,
    "kakeN": 148,
    "kakeK": 33,
    "kakeS": 993373
   },
   "2026-05": {
    "allN": 586,
    "allK": 235,
    "allS": 4257797,
    "discN": 4,
    "discK": 8,
    "discS": 22281,
    "kakeN": 168,
    "kakeK": 38,
    "kakeS": 1088842
   },
   "2026-06": {
    "allN": 564,
    "allK": 200,
    "allS": 3871701,
    "discN": 4,
    "discK": 2,
    "discS": 29694,
    "kakeN": 164,
    "kakeK": 52,
    "kakeS": 1144919
   },
   "2026-07": {
    "allN": 739,
    "allK": 388,
    "allS": 5793240,
    "discN": 5,
    "discK": 5,
    "discS": 22997,
    "kakeN": 209,
    "kakeK": 84,
    "kakeS": 1466877
   },
   "2026-08": {
    "allN": 704,
    "allK": 287,
    "allS": 5664460,
    "discN": 4,
    "discK": 4,
    "discS": 22167,
    "kakeN": 190,
    "kakeK": 58,
    "kakeS": 1292976
   },
   "2026-09": {
    "allN": 637,
    "allK": 227,
    "allS": 4833757,
    "discN": 4,
    "discK": 1,
    "discS": 12832,
    "kakeN": 150,
    "kakeK": 47,
    "kakeS": 1047377
   },
   "2026-10": {
    "allN": 762,
    "allK": 937,
    "allS": 5415578,
    "discN": 3,
    "discK": 6,
    "discS": 14200,
    "kakeN": 142,
    "kakeK": 155,
    "kakeS": 961035
   },
   "2026-11": {
    "allN": 914,
    "allK": 1992,
    "allS": 6520247,
    "discN": 1,
    "discK": 2,
    "discS": 1680,
    "kakeN": 169,
    "kakeK": 349,
    "kakeS": 1138022
   }
  },
  "collectedAt": "2026-12-08T03:58:47.095Z"
 },
 "0001739": {
  "months": {
   "2026-01": {
    "allN": 1214,
    "allK": 417,
    "allS": 4904416,
    "discN": 6,
    "discK": 1,
    "discS": 27879,
    "kakeN": 529,
    "kakeK": 97,
    "kakeS": 1743600
   },
   "2026-02": {
    "allN": 1232,
    "allK": 379,
    "allS": 4523294,
    "discN": 8,
    "discK": 1,
    "discS": 28498,
    "kakeN": 596,
    "kakeK": 112,
    "kakeS": 1719737
   },
   "2026-03": {
    "allN": 1386,
    "allK": 422,
    "allS": 5421997,
    "discN": 5,
    "discK": 5,
    "discS": 15535,
    "kakeN": 591,
    "kakeK": 74,
    "kakeS": 1757973
   },
   "2026-04": {
    "allN": 1556,
    "allK": 677,
    "allS": 6521859,
    "discN": 3,
    "discK": 4,
    "discS": 24225,
    "kakeN": 647,
    "kakeK": 124,
    "kakeS": 2326658
   },
   "2026-05": {
    "allN": 1301,
    "allK": 464,
    "allS": 5214206,
    "discN": 1,
    "discK": 0,
    "discS": 3149,
    "kakeN": 535,
    "kakeK": 93,
    "kakeS": 1767911
   },
   "2026-06": {
    "allN": 1175,
    "allK": 371,
    "allS": 4603675,
    "discN": 1,
    "discK": 2,
    "discS": 4408,
    "kakeN": 512,
    "kakeK": 56,
    "kakeS": 1572388
   },
   "2026-07": {
    "allN": 1347,
    "allK": 390,
    "allS": 4980864,
    "discN": 6,
    "discK": 0,
    "discS": 10083,
    "kakeN": 638,
    "kakeK": 101,
    "kakeS": 2088102
   },
   "2026-08": {
    "allN": 1194,
    "allK": 338,
    "allS": 4586367,
    "discN": 11,
    "discK": 4,
    "discS": 26099,
    "kakeN": 559,
    "kakeK": 74,
    "kakeS": 1787746
   },
   "2026-09": {
    "allN": 1165,
    "allK": 302,
    "allS": 4424159,
    "discN": 9,
    "discK": 4,
    "discS": 21882,
    "kakeN": 524,
    "kakeK": 60,
    "kakeS": 1692473
   },
   "2026-10": {
    "allN": 1724,
    "allK": 1828,
    "allS": 6261038,
    "discN": 10,
    "discK": 12,
    "discS": 10097,
    "kakeN": 524,
    "kakeK": 404,
    "kakeS": 1640177
   },
   "2026-11": {
    "allN": 2124,
    "allK": 3616,
    "allS": 7769793,
    "discN": 7,
    "discK": 12,
    "discS": 16307,
    "kakeN": 531,
    "kakeK": 872,
    "kakeS": 1699473
   }
  },
  "collectedAt": "2026-12-08T04:00:57.628Z"
 },
 "0001742": {
  "months": {
   "2026-01": {
    "allN": 1122,
    "allK": 979,
    "allS": 10095008,
    "discN": 10,
    "discK": 12,
    "discS": 97418,
    "kakeN": 251,
    "kakeK": 111,
    "kakeS": 1933862
   },
   "2026-02": {
    "allN": 882,
    "allK": 652,
    "allS": 7899613,
    "discN": 8,
    "discK": 7,
    "discS": 44959,
    "kakeN": 242,
    "kakeK": 79,
    "kakeS": 1997078
   },
   "2026-03": {
    "allN": 879,
    "allK": 859,
    "allS": 8149711,
    "discN": 8,
    "discK": 25,
    "discS": 92090,
    "kakeN": 252,
    "kakeK": 207,
    "kakeS": 2532833
   },
   "2026-04": {
    "allN": 774,
    "allK": 720,
    "allS": 7174396,
    "discN": 5,
    "discK": 0,
    "discS": 30614,
    "kakeN": 211,
    "kakeK": 117,
    "kakeS": 2293186
   },
   "2026-05": {
    "allN": 753,
    "allK": 525,
    "allS": 6796002,
    "discN": 13,
    "discK": 13,
    "discS": 107046,
    "kakeN": 224,
    "kakeK": 153,
    "kakeS": 2278299
   },
   "2026-06": {
    "allN": 507,
    "allK": 479,
    "allS": 5086246,
    "discN": 6,
    "discK": 2,
    "discS": 58901,
    "kakeN": 159,
    "kakeK": 115,
    "kakeS": 1722922
   },
   "2026-07": {
    "allN": 718,
    "allK": 603,
    "allS": 6642217,
    "discN": 7,
    "discK": 4,
    "discS": 34682,
    "kakeN": 221,
    "kakeK": 159,
    "kakeS": 2327432
   },
   "2026-08": {
    "allN": 878,
    "allK": 789,
    "allS": 8091071,
    "discN": 5,
    "discK": 0,
    "discS": 43587,
    "kakeN": 271,
    "kakeK": 129,
    "kakeS": 2599086
   },
   "2026-09": {
    "allN": 731,
    "allK": 584,
    "allS": 6248348,
    "discN": 6,
    "discK": 0,
    "discS": 33595,
    "kakeN": 193,
    "kakeK": 94,
    "kakeS": 1680665
   },
   "2026-10": {
    "allN": 999,
    "allK": 1437,
    "allS": 7742863,
    "discN": 3,
    "discK": 3,
    "discS": 9045,
    "kakeN": 257,
    "kakeK": 375,
    "kakeS": 2261188
   },
   "2026-11": {
    "allN": 1173,
    "allK": 2948,
    "allS": 9917192,
    "discN": 16,
    "discK": 31,
    "discS": 95657,
    "kakeN": 213,
    "kakeK": 664,
    "kakeS": 2091471
   }
  },
  "collectedAt": "2026-12-08T04:07:56.497Z"
 },
 "0001743": {
  "months": {
   "2026-01": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-02": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-03": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-04": {
    "allN": 1193,
    "allK": 1650,
    "allS": 7750720,
    "discN": 8,
    "discK": 1,
    "discS": 56120,
    "kakeN": 9,
    "kakeK": 11,
    "kakeS": 106094
   },
   "2026-05": {
    "allN": 5088,
    "allK": 4911,
    "allS": 33041303,
    "discN": 43,
    "discK": 18,
    "discS": 178320,
    "kakeN": 398,
    "kakeK": 82,
    "kakeS": 2565981
   },
   "2026-06": {
    "allN": 4532,
    "allK": 3192,
    "allS": 29721797,
    "discN": 51,
    "discK": 12,
    "discS": 197974,
    "kakeN": 948,
    "kakeK": 224,
    "kakeS": 5960610
   },
   "2026-07": {
    "allN": 4762,
    "allK": 4097,
    "allS": 33222658,
    "discN": 58,
    "discK": 13,
    "discS": 170393,
    "kakeN": 1039,
    "kakeK": 246,
    "kakeS": 6579234
   },
   "2026-08": {
    "allN": 4726,
    "allK": 2822,
    "allS": 32310603,
    "discN": 48,
    "discK": 13,
    "discS": 141005,
    "kakeN": 1024,
    "kakeK": 216,
    "kakeS": 6455108
   },
   "2026-09": {
    "allN": 4510,
    "allK": 3488,
    "allS": 29447693,
    "discN": 48,
    "discK": 28,
    "discS": 188408,
    "kakeN": 900,
    "kakeK": 161,
    "kakeS": 5595571
   },
   "2026-10": {
    "allN": 5941,
    "allK": 11407,
    "allS": 38526146,
    "discN": 33,
    "discK": 40,
    "discS": 159586,
    "kakeN": 959,
    "kakeK": 1590,
    "kakeS": 6087762
   },
   "2026-11": {
    "allN": 6680,
    "allK": 16900,
    "allS": 44082651,
    "discN": 25,
    "discK": 58,
    "discS": 119084,
    "kakeN": 938,
    "kakeK": 2333,
    "kakeS": 6169931
   }
  },
  "collectedAt": "2026-12-08T04:11:51.222Z"
 },
 "0001770": {
  "months": {
   "2026-01": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-02": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-03": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-04": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-05": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-06": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-07": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-08": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-09": {
    "allN": 0,
    "allK": 0,
    "allS": 0,
    "discN": 0,
    "discK": 0,
    "discS": 0,
    "kakeN": 0,
    "kakeK": 0,
    "kakeS": 0
   },
   "2026-10": {
    "allN": 314,
    "allK": 568,
    "allS": 1840492,
    "discN": 1,
    "discK": 1,
    "discS": 1229,
    "kakeN": 121,
    "kakeK": 216,
    "kakeS": 725903
   },
   "2026-11": {
    "allN": 4293,
    "allK": 8019,
    "allS": 25695559,
    "discN": 7,
    "discK": 17,
    "discS": 55244,
    "kakeN": 1621,
    "kakeK": 2903,
    "kakeS": 8935043
   }
  },
  "collectedAt": "2026-12-08T04:13:32.298Z"
 }
};

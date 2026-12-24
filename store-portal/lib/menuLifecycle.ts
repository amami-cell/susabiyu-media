// 商品改廃分析。前年と今年の品目を突き合わせ、「前年売れていたが今年消えた商品（廃番＝機会損失）」と
// 「今年 新登場で定着した商品」を抽出。名寄せは menuPrev の正規化（末尾連番除去）に準拠。
import { matrix, menuStores } from "./menuMatrix";
import { prevItemMap, hasPrevMenu, MENU_PREV_PERIOD } from "./menuPrev";

const norm = (nm: string) => (nm || "").trim().replace(/\s+\d+$/, "");
const CHARGE_RE = /お通|付だし|付出|突出|突き出|席料|お席|チャージ|charge|サービス料|送料|消費税/i;
const DISC_MIN = 3e5;  // 廃番として扱う前年売上の下限（税抜）
const NEW_MIN = 3e5;   // 新登場として扱う今年売上の下限（税抜）

export type LcItem = { cd: string; store: string; nm: string; net: number; q: number };

export type MenuLifecycleResult = {
  discontinued: LcItem[];   // 前年売上降順（今年ほぼ消滅）
  added: LcItem[];          // 今年売上降順（前年になし）
  totals: { discNet: number; discCount: number; addNet: number; addCount: number; stores: number };
  prevPeriod: string;
};

let _cache: MenuLifecycleResult | null = null;

export function buildMenuLifecycle(): MenuLifecycleResult {
  if (_cache) return _cache;
  const discontinued: LcItem[] = [];
  const added: LcItem[] = [];
  let stores = 0;
  for (const s of menuStores()) {
    if (!hasPrevMenu(s.cd)) continue;
    stores++;
    const name = s.name.replace(/[\s　]/g, " ");
    // 今年：名寄せキー→{net,q}
    const curMap = new Map<string, { net: number; q: number; nm: string }>();
    for (const it of matrix(s.cd, { excludeOtoshi: true }).items) {
      if (CHARGE_RE.test(it.nm)) continue;
      const k = norm(it.nm); if (!k) continue;
      const e = curMap.get(k) || { net: 0, q: 0, nm: it.nm };
      e.net += it.net; e.q += it.q; curMap.set(k, e);
    }
    const prevMap = prevItemMap(s.cd);
    // 廃番：前年にあり今年に無い（または今年の出数ほぼ0）
    for (const [k, pv] of prevMap) {
      if (CHARGE_RE.test(k)) continue;
      const cur = curMap.get(k);
      if ((!cur || cur.q < 10) && pv.net >= DISC_MIN) {
        discontinued.push({ cd: s.cd, store: name, nm: k, net: pv.net, q: pv.q });
      }
    }
    // 新登場：今年にあり前年に無い
    for (const [k, cv] of curMap) {
      if (!prevMap.has(k) && cv.net >= NEW_MIN) {
        added.push({ cd: s.cd, store: name, nm: cv.nm, net: cv.net, q: cv.q });
      }
    }
  }
  discontinued.sort((a, b) => b.net - a.net);
  added.sort((a, b) => b.net - a.net);
  _cache = {
    discontinued, added,
    totals: {
      discNet: discontinued.reduce((s, x) => s + x.net, 0), discCount: discontinued.length,
      addNet: added.reduce((s, x) => s + x.net, 0), addCount: added.length, stores,
    },
    prevPeriod: MENU_PREV_PERIOD,
  };
  return _cache;
}

"use client";
import { NAV } from "@/lib/nav";
import { Icon } from "./Icon";

const META: Record<string, { t: string; icon: string }> = Object.fromEntries(
  NAV.filter((n): n is Extract<(typeof NAV)[number], { k: string }> => "k" in n).map((n) => [n.k, { t: n.t, icon: n.icon }])
);

// 思考の流れで次に見たくなるページ（あわせて見る）。
const RELATED: Record<string, string[]> = {
  abc: ["deadstock", "menuhourly", "dept"],
  unitprice: ["drinkattach", "benchmark", "dept"],
  drinkattach: ["unitprice", "course", "menuhourly"],
  benchmark: ["storecard", "compare", "catmap"],
  catmap: ["benchmark", "dept", "storecard"],
  positioning: ["benchmark", "unitprice", "storecard"],
  deadstock: ["abc", "newmenu", "dept"],
  dept: ["abc", "catmap", "budget"],
  budget: ["benchmark", "dept", "storecard"],
  weather: ["holiday", "dowtime", "timeband"],
  holiday: ["weather", "dowtime", "timeband"],
  dowtime: ["timeband", "holiday", "weather"],
  timeband: ["tbabc", "menuhourly", "dowtime"],
  tbabc: ["timeband", "abc", "menuhourly"],
  menuhourly: ["timeband", "abc", "unitprice"],
  bandmix: ["timeband", "dowtime", "dept"],
  course: ["drinkattach", "holiday", "dept"],
  newmenu: ["abc", "deadstock", "menuhourly"],
  storecard: ["benchmark", "compare", "dept"],
  compare: ["benchmark", "storecard", "catmap"],
  stores: ["benchmark", "catmap", "storecard"],
};

export default function RelatedLinks({ page }: { page: string }) {
  const keys = (RELATED[page] || []).filter((k) => k !== page && META[k]);
  if (!keys.length) return null;
  const go = (k: string) => { try { location.hash = k; } catch { /* no-op */ } };

  return (
    <div className="related">
      <span className="related-cap"><Icon name="ArrowRight" size={13} />あわせて見る</span>
      <div className="related-chips">
        {keys.map((k) => (
          <button key={k} className="related-chip" onClick={() => go(k)}>
            <Icon name={META[k].icon} size={15} /><span>{META[k].t}</span><Icon name="ChevronsRight" size={13} />
          </button>
        ))}
      </div>
    </div>
  );
}

"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { NAV } from "@/lib/nav";

type Item = Record<string, unknown>;
interface Src {
  col: string;
  page: string;
  label: (x: Item) => string;
  sub: (x: Item) => string;
}

const S = (v: unknown) => String(v ?? "");

// 横断検索の対象（実データ）。pageAccess で遮断されたコレクションはクライアント state に無いので自動的に対象外。
// 自動取得できる実データ（店舗）のみに限定。議事録・予定は空運用のため検索対象外。
const SRC: Src[] = [
  { col: "stores", page: "stores", label: (x) => S(x.name), sub: (x) => `店舗 · ${S(x.dept)}/${S(x.area)}` },
];

// ページ・指標の検索用シノニム（別名でもヒットさせる）
const SYN: Record<string, string[]> = {
  abc: ["売れ筋", "構成比", "ランク", "パレート", "重点商品"],
  timeband: ["時間帯", "ピーク", "アイドル", "時間"],
  tbabc: ["時間帯別abc", "帯別", "一人当たり"],
  menuhourly: ["時間帯別メニュー", "粗利", "単価", "1時間"],
  budget: ["予算", "実績", "達成率", "前年比", "予実"],
  dept: ["部門", "カテゴリ", "分類"],
  dowtime: ["曜日", "ヒートマップ", "曜日別"],
  unitprice: ["客単価", "人単価", "単価", "品数"],
  drinkattach: ["ドリンク", "アルコール", "杯数", "飲み物", "アタッチ"],
  benchmark: ["ベンチマーク", "店舗間", "横比較", "ランキング", "比較"],
  course: ["宴会", "コース", "季節", "忘年会", "歓送迎"],
  bandmix: ["バンド", "昼", "夜", "深夜", "時間帯構成"],
  catmap: ["店舗×カテゴリ", "強み", "ヒートマップ", "マトリクス"],
  positioning: ["ポジショニング", "4象限", "散布", "単価×集客"],
  deadstock: ["死に筋", "改廃", "低出数", "cランク", "整理"],
  holiday: ["連休", "祝日", "祝前日", "休前日", "祭日"],
  weather: ["天候", "天気", "雨", "寒波", "気温", "日商"],
  newmenu: ["新メニュー", "新商品", "立ち上がり", "初速", "定着"],
  stores: ["店舗", "一覧", "エリア"],
  promoroi: ["販促", "roi", "クーポン", "値引", "効果"],
  pop: ["pop", "販促物", "ポスター"],
  schedule: ["スケジュール", "予定", "カレンダー"],
};

interface PageHit { kind: "page"; page: string; label: string; sub: string; id: string }
interface DataHit { kind: "data"; page: string; label: string; sub: string; id: string }
type Hit = PageHit | DataHit;

const PAGE_INDEX = NAV.filter(
  (n): n is Extract<(typeof NAV)[number], { k: string }> => "k" in n && !("soon" in n && n.soon) && !("ext" in n && n.ext)
).map((n) => ({ k: n.k, t: n.t, syn: (SYN[n.k] ?? []).join(" ") }));

export default function GlobalSearch() {
  const collections = useStore((s) => s.collections) as unknown as Record<string, Item[]>;
  const [q, setQ] = useState("");

  const results = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return { pages: [] as Hit[], data: [] as Hit[] };
    // ページ・指標
    const pages: Hit[] = [];
    for (const p of PAGE_INDEX) {
      const hay = (p.t + " " + p.syn + " " + p.k).toLowerCase();
      if (hay.includes(kw)) pages.push({ kind: "page", page: p.k, label: p.t, sub: "分析ページへ", id: "page-" + p.k });
      if (pages.length >= 8) break;
    }
    // 実データ（店舗）
    const data: Hit[] = [];
    for (const src of SRC) {
      const list = collections[src.col];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        const hay = Object.values(item)
          .filter((v) => typeof v === "string" || typeof v === "number")
          .join(" ")
          .toLowerCase();
        if (hay.includes(kw)) data.push({ kind: "data", page: src.page, label: src.label(item), sub: src.sub(item), id: src.col + S(item.id) });
        if (data.length >= 30) break;
      }
      if (data.length >= 30) break;
    }
    return { pages, data };
  }, [collections, q]);

  const go = (page: string) => {
    try {
      location.hash = page;
    } catch {
      /* no-op */
    }
  };

  const empty = results.pages.length === 0 && results.data.length === 0;

  return (
    <div className="card gsearch">
      <div className="search">
        <span className="si"><Icon name="Search" size={16} /></span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ページ・指標・店舗から探す（例：客単価 / 死に筋 / 店舗名）"
          aria-label="横断検索"
        />
        {!q && <kbd className="search-kbd" title="「/」で検索にフォーカス">/</kbd>}
      </div>
      {q.trim() && (
        <div className="gsearch-res">
          {empty ? (
            <div className="dt-empty">該当する項目がありません</div>
          ) : (
            <>
              {results.pages.length > 0 && (
                <>
                  <div className="gsearch-cat">分析ページ</div>
                  {results.pages.map((r) => (
                    <button className="gsearch-item" key={r.id} onClick={() => go(r.page)}>
                      <span className="gi-label">{r.label}</span>
                      <span className="gi-sub">{r.sub}</span>
                      <Icon name="ChevronsRight" size={14} />
                    </button>
                  ))}
                </>
              )}
              {results.data.length > 0 && (
                <>
                  <div className="gsearch-cat">店舗</div>
                  {results.data.map((r) => (
                    <button className="gsearch-item" key={r.id} onClick={() => go(r.page)}>
                      <span className="gi-label">{r.label}</span>
                      <span className="gi-sub">{r.sub}</span>
                      <Icon name="ChevronsRight" size={14} />
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

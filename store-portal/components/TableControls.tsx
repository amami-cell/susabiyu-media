"use client";
import { useMemo, useState } from "react";
import { Icon } from "./Icon";

export type SortDir = 1 | -1;
export type Accessors<T> = Record<string, (r: T) => number | string>;

// 既存のroi-tbl等の独自セル描画を保ったまま、店舗絞り込み＋見出しクリックソートを足すための軽量フック。
export function useTableSort<T>(
  rows: T[],
  accessors: Accessors<T>,
  opts?: { text?: (r: T) => string; initialKey?: string; initialDir?: SortDir }
) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(
    opts?.initialKey ? { key: opts.initialKey, dir: opts.initialDir ?? -1 } : null
  );
  const toggle = (key: string) =>
    setSort((s) => (s && s.key === key ? { key, dir: (s.dir === 1 ? -1 : 1) as SortDir } : { key, dir: -1 }));

  const view = useMemo(() => {
    const kw = q.trim().toLowerCase();
    let r = kw && opts?.text ? rows.filter((x) => opts.text!(x).toLowerCase().includes(kw)) : rows.slice();
    if (sort && accessors[sort.key]) {
      const acc = accessors[sort.key];
      r = [...r].sort((a, b) => {
        const va = acc(a), vb = acc(b);
        if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
        return String(va).localeCompare(String(vb), "ja", { numeric: true }) * sort.dir;
      });
    }
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, sort]);

  return { q, setQ, sort, toggle, view };
}

// テーブル上部の絞り込みツールバー
export function TableFilter({ q, setQ, count, total, placeholder = "店舗名で絞り込み" }: {
  q: string; setQ: (v: string) => void; count: number; total: number; placeholder?: string;
}) {
  return (
    <div className="dt-toolbar no-print">
      <div className="search sm">
        <span className="si"><Icon name="Search" size={15} /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="絞り込み検索" />
      </div>
      <span className="dt-count">{q.trim() ? `${count} 件 / 全 ${total} 件` : `全 ${total} 件`}</span>
    </div>
  );
}

// ソート可能な見出しセル（▲▼インジケータつき）
export function ThSort({ label, k, sort, toggle, className, style }: {
  label: string; k: string; sort: { key: string; dir: SortDir } | null; toggle: (k: string) => void;
  className?: string; style?: React.CSSProperties;
}) {
  const active = sort?.key === k;
  return (
    <th className={className} style={{ cursor: "pointer", ...style }} onClick={() => toggle(k)} aria-sort={active ? (sort!.dir === 1 ? "ascending" : "descending") : "none"}>
      {label}<span className="ar" style={{ opacity: active ? 1 : 0.4 }}> {active ? (sort!.dir === 1 ? "▲" : "▼") : "▲▼"}</span>
    </th>
  );
}

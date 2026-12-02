"use client";
import { useEffect } from "react";
import { create } from "zustand";

// 店舗フィルターの横断保持（仕様外 UX 改善）。
// SPA（ハッシュ遷移）なのでページ切替ではメモリ上の値がそのまま維持され、
// localStorage はフルリロード時の復元用バックアップ。
// SSR では "all" 初期値で統一し、マウント後に localStorage から水和してハイドレーション不一致を避ける。
const KEY = "store-filter-cd";

function load(): string {
  try {
    return localStorage.getItem(KEY) || "all";
  } catch {
    return "all";
  }
}

interface UIState {
  storeCd: string;
  setStoreCd: (cd: string) => void;
}

export const useUI = create<UIState>((set) => ({
  storeCd: "all",
  setStoreCd: (cd) => {
    try {
      localStorage.setItem(KEY, cd);
    } catch {
      /* no-op */
    }
    set({ storeCd: cd });
  },
}));

// ドリルダウン：店舗を選択状態にして指定ページ（既定=部門別売上）へ遷移。
export function drillToStore(cd: string, page = "dept") {
  useUI.getState().setStoreCd(cd);
  try {
    location.hash = page;
  } catch {
    /* no-op */
  }
}

// ── お気に入り & 最近見たページ（クイックアクセス） ───────────────
const FAV_KEY = "nav-favorites";
const REC_KEY = "nav-recents";
const REC_MAX = 6;

function loadArr(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

interface NavMemState {
  favorites: string[];
  recents: string[];
  toggleFav: (k: string) => void;
  pushRecent: (k: string) => void;
}

export const useNavMem = create<NavMemState>((set, get) => ({
  favorites: [],
  recents: [],
  toggleFav: (k) => {
    const cur = get().favorites;
    const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
    try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* no-op */ }
    set({ favorites: next });
  },
  pushRecent: (k) => {
    if (!k || k === "dashboard") return;
    const next = [k, ...get().recents.filter((x) => x !== k)].slice(0, REC_MAX);
    try { localStorage.setItem(REC_KEY, JSON.stringify(next)); } catch { /* no-op */ }
    set({ recents: next });
  },
}));

let navMemHydrated = false;
export function useNavMemHydrate() {
  useEffect(() => {
    if (navMemHydrated) return;
    navMemHydrated = true;
    useNavMem.setState({ favorites: loadArr(FAV_KEY), recents: loadArr(REC_KEY) });
  }, []);
}

let hydrated = false;

// useState と同じ戻り値の形で使えるフック。全社=「all」。
export function useStoreFilter(): [string, (cd: string) => void] {
  const cd = useUI((s) => s.storeCd);
  const setCd = useUI((s) => s.setStoreCd);
  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    const v = load();
    if (v !== useUI.getState().storeCd) useUI.setState({ storeCd: v });
  }, []);
  return [cd, setCd];
}

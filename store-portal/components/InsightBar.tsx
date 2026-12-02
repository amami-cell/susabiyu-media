"use client";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

// 各分析ページ先頭の自動「気づき」1行。データから算出した要点を最初に提示する。
export function InsightBar({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="insight-bar">
      <span className="insight-ic"><Icon name="Sparkles" size={14} /></span>
      <span className="insight-tx">{children}</span>
    </div>
  );
}

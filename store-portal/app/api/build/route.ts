import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// サイドバー下部の「最終更新 / v ハッシュ」表示＆新デプロイ検知（仕様書 5-4）
export async function GET() {
  return NextResponse.json({
    build: process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_BUILD ?? "local",
    // Vercel が自動注入する実コミットSHA（設定不要）。未設定時は env か "dev"。
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.NEXT_PUBLIC_COMMIT ?? "dev").slice(0, 7),
    message: "store-portal",
    // 実ビルド日時が注入されている時のみ表示（固定の偽日付は出さない）。
    builtAt: process.env.NEXT_PUBLIC_BUILT_AT ?? "",
  });
}

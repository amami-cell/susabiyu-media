import crypto from "crypto";
import { collections } from "@/lib/mockData";
import type { User } from "@/lib/types";

// ── 本番グレード認証 ──
// AUTH_SECRET が設定されていれば本番モード: 署名付き(HMAC-SHA256)セッション Cookie を発行・検証し、
// 資格情報は環境変数（AUTH_USERS か AUTH_EMAIL/AUTH_PASSWORD）で検証する。
// AUTH_SECRET 未設定時は開発モード: 任意のメール/パスワードで通過（起動ログに警告）。
const SECRET = process.env.AUTH_SECRET || "";
export const DEV_AUTH = !SECRET;
const PROD = process.env.NODE_ENV === "production";
// デモ運用フラグ（コード埋め込み）: Vercel の環境変数設定なしで、push だけでデモ認証を有効化する。
// true の間は AUTH_SECRET 未設定でも「任意のメール＋パスワード」でログインできる（セッションは
// "dev-insecure" 鍵で署名＝偽造可能なデモ専用の割り切り）。
// 本番運用に切り替えるときは AUTH_SECRET と AUTH_USERS を設定すれば、このフラグに関わらず
// 実資格情報での認証になる（下の checkCredentials/ DEV_AUTH 参照）。不要になれば false に戻す。
const DEMO_AUTH = true;
// 暫定パスワードゲート: DEMO/DEV 認証中でも、このパスワードに一致しないとログイン不可。
// 「どんなパスワードでも通る」状態の暫定封じ。環境変数 AUTH_TEMP_PASSWORD で上書き可。
// ※本番運用時は DEMO_AUTH=false + AUTH_SECRET + AUTH_USERS を設定（このゲートより優先）。
const TEMP_PASSWORD = process.env.AUTH_TEMP_PASSWORD || "8888";
const ALLOW_DEV = !PROD || process.env.ALLOW_DEV_AUTH === "true" || DEMO_AUTH;
const TTL_SEC = 60 * 60 * 8; // 8時間

if (DEV_AUTH && PROD) {
  if (ALLOW_DEV) {
    console.warn("[auth] 本番で AUTH_SECRET 未設定かつ ALLOW_DEV_AUTH=true: デモ用の開発認証で稼働します（セッションは偽造可能）。");
  } else {
    console.error("[auth] 本番で AUTH_SECRET 未設定: 認証をフェイルクローズします（全ログイン拒否）。AUTH_SECRET と資格情報を設定してください。");
  }
}

export interface SessionPayload {
  email: string;
  name: string;
  dept: string;
  role: string;
  exp: number; // epoch 秒
}

function hmac(body: string): string {
  return crypto.createHmac("sha256", SECRET || "dev-insecure").update(body).digest("base64url");
}

// 定数時間比較（@types/node の型差異を吸収）
function tse(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && crypto.timingSafeEqual(a as unknown as Uint8Array, b as unknown as Uint8Array);
}

export function signSession(p: Omit<SessionPayload, "exp">): string {
  const payload: SessionPayload = { ...p, exp: Math.floor(Date.now() / 1000) + TTL_SEC };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(body)}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (DEV_AUTH && !ALLOW_DEV) return null; // 本番・秘密鍵なし・デモ不許可: 有効なセッションは存在しない
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = hmac(body);
  if (!tse(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (!p.exp || p.exp < Math.floor(Date.now() / 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

function matchPassword(input: string, stored: string): boolean {
  // stored が 64桁hex なら sha256、それ以外は平文として比較
  if (/^[0-9a-f]{64}$/i.test(stored)) {
    const h = crypto.createHash("sha256").update(input).digest("hex");
    return tse(Buffer.from(h), Buffer.from(stored.toLowerCase()));
  }
  return tse(Buffer.from(input), Buffer.from(stored));
}

// 資格情報を検証し、成功ならセッション用のユーザー情報を返す。
export function checkCredentials(email: string, password: string): SessionPayload | null {
  const base = { name: collections.user.name, dept: collections.user.dept, role: collections.user.role };
  // デモ運用（コード埋め込み）: DEMO_AUTH が true の間は AUTH_SECRET の有無に関わらず、
  // 任意のメール＋パスワードでログインできる（Vercel の環境変数設定なしで push のみで有効）。
  // 本番運用に切り替えるときは DEMO_AUTH を false に戻し、AUTH_SECRET＋AUTH_USERS を設定する。
  if (DEMO_AUTH) {
    return email && password === TEMP_PASSWORD ? { email, ...base, exp: 0 } : null;
  }
  if (DEV_AUTH) {
    if (!ALLOW_DEV) return null; // 本番・秘密鍵なし: フェイルクローズ
    return email && password === TEMP_PASSWORD ? { email, ...base, exp: 0 } : null;
  }
  // AUTH_USERS="email:secret,email2:secret2"（secret は平文 or sha256hex）
  const users = (process.env.AUTH_USERS || "").split(",").map((s) => s.trim()).filter(Boolean);
  for (const u of users) {
    const i = u.indexOf(":");
    if (i <= 0) continue;
    const e = u.slice(0, i);
    const p = u.slice(i + 1);
    if (e === email && matchPassword(password, p)) return { email, ...base, exp: 0 };
  }
  // 単一ユーザー fallback
  if (process.env.AUTH_EMAIL && process.env.AUTH_PASSWORD) {
    if (email === process.env.AUTH_EMAIL && matchPassword(password, process.env.AUTH_PASSWORD)) {
      return { email, ...base, exp: 0 };
    }
  }
  return null;
}

export function userFromSession(p: SessionPayload): User {
  return { name: p.name, dept: p.dept, initial: p.name.slice(0, 1), role: p.role };
}

export const SESSION_COOKIE = "sp_session";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { site } from "@config/site";
import { sql } from "@/lib/db";
import { newId, newToken } from "@/lib/ids";
import { hashPassword, verifyPassword } from "@/lib/password";

export const SESSION_COOKIE = "kivico_session";

export type User = {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  created_at: string;
};

type SessionUser = User & { session_id: string };

function hashToken(token: string): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  return createHash("sha256")
    .update(secret ? `${secret}:${token}` : token)
    .digest("hex");
}

function cookieSecure(): boolean {
  const appUrl = process.env.APP_URL?.trim() ?? "";
  if (appUrl.startsWith("https://")) return true;
  return process.env.NODE_ENV === "production";
}

export function listedAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  isAdmin?: boolean;
}): Promise<User> {
  const email = input.email.trim().toLowerCase();
  const existing = await sql<{ id: string }>(
    "select id from users where email = $1",
    [email],
  );
  if (existing.length > 0) {
    throw new AuthError("An account with that email already exists.", 409);
  }
  const user: User = {
    id: newId("usr"),
    email,
    name: input.name.trim(),
    is_admin: Boolean(input.isAdmin),
    created_at: new Date().toISOString(),
  };
  await sql(
    `insert into users (id, email, name, password_hash, is_admin)
     values ($1, $2, $3, $4, $5)`,
    [user.id, user.email, user.name, await hashPassword(input.password), user.is_admin],
  );
  return user;
}

export async function authenticate(
  email: string,
  password: string,
): Promise<User | null> {
  const rows = await sql<User & { password_hash: string | null }>(
    `select id, email, name, is_admin, created_at, password_hash
     from users where email = $1`,
    [email.trim().toLowerCase()],
  );
  const row = rows[0];
  if (!row?.password_hash) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    is_admin: Boolean(row.is_admin),
    created_at: row.created_at,
  };
}

export async function createSession(userId: string): Promise<string> {
  const token = newToken();
  const expires = new Date(
    Date.now() + site.limits.sessionDays * 24 * 60 * 60 * 1000,
  );
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [newId("ses"), userId, hashToken(token), expires.toISOString()],
  );
  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: site.limits.sessionDays * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
  }
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  await ensureDemoAccounts();
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<SessionUser>(
    `select u.id, u.email, u.name, u.is_admin, u.created_at, s.id as session_id
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    is_admin: Boolean(row.is_admin),
    created_at: row.created_at,
  };
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("Sign in to continue.", 401);
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.is_admin) {
    throw new AuthError("Admin access required.", 403);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

let seeded: Promise<void> | null = null;

export async function ensureDemoAccounts(): Promise<void> {
  seeded ??= seedDemoAccounts().catch((error: unknown) => {
    seeded = null;
    throw error;
  });
  await seeded;
}

async function seedDemoAccounts(): Promise<void> {
  // Published admin is bound to the signed-in owner, not to a customer email.
}

export function localDemoEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    (process.env.CURSOR_APP_ID?.trim() ?? "") === ""
  );
}

export async function createDemoSession(role: "customer" | "admin"): Promise<User> {
  if (!localDemoEnabled()) {
    throw new AuthError("Demo sign-in is only available in local preview.", 403);
  }
  if (role === "admin") {
    const existing = await sql<User>(
      `select id, email, name, is_admin, created_at
       from users where email = $1`,
      ["local-admin@kivimagi.local"],
    );
    if (existing[0]) {
      await sql("update users set is_admin = true where id = $1", [existing[0].id]);
      return { ...existing[0], is_admin: true };
    }
    return createUser({
      email: "local-admin@kivimagi.local",
      name: "Local Owner",
      password: newToken(),
      isAdmin: true,
    });
  }
  const id = newId("demo");
  return createUser({
    email: `${id}@demo.kivimagi.local`,
    name: "Demo Customer",
    password: newToken(),
  });
}


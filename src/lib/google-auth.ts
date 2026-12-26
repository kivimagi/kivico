import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { site } from "@config/site";
import { configuredAppUrl } from "@/lib/origin";
import {
  createSession,
  isValidEmail,
  setSessionCookie,
  type User,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";

export const GOOGLE_OAUTH_COOKIE = "kivico_google_oauth";
const STATE_TTL_MS = 10 * 60 * 1000;
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

type OauthStateRow = {
  state_hash: string;
  code_verifier: string;
  nonce: string;
  redirect_uri: string;
  next_path: string;
  expires_at: string;
};

type GoogleIdClaims = {
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nonce?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
};

type Jwk = JsonWebKey & { kid?: string };

const jwksCache: { keys: Jwk[]; expiresAt: number } = { keys: [], expiresAt: 0 };

export function googleConfigured(): boolean {
  return googleClientId() !== "" && googleClientSecret() !== "";
}

export function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
}

function googleClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
}

function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function googleRedirectUri(request: Request): string {
  const appUrl = configuredAppUrl();
  if (appUrl) {
    return `${appUrl}/api/auth/google/callback`;
  }
  if (publishedApp()) {
    return `${site.publishedOrigin}/api/auth/google/callback`;
  }
  const url = new URL(request.url);
  if (url.hostname === "127.0.0.1" || url.hostname === "localhost") {
    return `${url.origin}/api/auth/google/callback`;
  }
  return "http://127.0.0.1:3000/api/auth/google/callback";
}

export function googleNotice(code: string | undefined): string {
  switch (code) {
    case "unavailable":
      return "Google sign-in is not available yet.";
    case "denied":
      return "Google sign-in was cancelled.";
    case "unverified":
      return "Google did not confirm this email address.";
    case "conflict":
      return "This Google account cannot be linked to the existing KiviCo account.";
    case "invalid":
      return "Google sign-in could not be completed. Try again.";
    default:
      return "";
  }
}

function hashState(state: string): string {
  return createHash("sha256").update(state).digest("hex");
}

function base64Url(buffer: Buffer): string {
  return buffer.toString("base64url");
}

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

async function setOauthCookie(state: string): Promise<void> {
  const store = await cookies();
  store.set(GOOGLE_OAUTH_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: STATE_TTL_MS / 1000,
  });
}

export async function clearOauthCookie(): Promise<void> {
  const store = await cookies();
  store.delete(GOOGLE_OAUTH_COOKIE);
}

export async function startGoogleLogin(request: Request): Promise<string> {
  await sql("delete from oauth_states where expires_at <= now()");
  const state = base64Url(randomBytes(32));
  const nonce = base64Url(randomBytes(32));
  const verifier = base64Url(randomBytes(32));
  const challenge = base64Url(createHash("sha256").update(verifier).digest());
  const redirectUri = googleRedirectUri(request);
  await sql(
    `insert into oauth_states (state_hash, code_verifier, nonce, redirect_uri, next_path, expires_at)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      hashState(state),
      verifier,
      nonce,
      redirectUri,
      "/dashboard",
      new Date(Date.now() + STATE_TTL_MS).toISOString(),
    ],
  );
  await setOauthCookie(state);

  const authorize = new URL(GOOGLE_AUTH_URL);
  authorize.searchParams.set("client_id", googleClientId());
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("nonce", nonce);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("prompt", "select_account");
  return authorize.toString();
}

export async function finishGoogleLogin(request: Request): Promise<User> {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  if (error === "access_denied") {
    throw new GoogleAuthError("denied");
  }
  if (error) {
    throw new GoogleAuthError("invalid");
  }

  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const store = await cookies();
  const cookieState = store.get(GOOGLE_OAUTH_COOKIE)?.value ?? "";
  if (!code || !state || !cookieState || !safeEqual(state, cookieState)) {
    throw new GoogleAuthError("invalid");
  }

  const rows = await sql<OauthStateRow>(
    `delete from oauth_states
     where state_hash = $1 and expires_at > now()
     returning state_hash, code_verifier, nonce, redirect_uri, next_path, expires_at`,
    [hashState(state)],
  );
  const saved = rows[0];
  if (!saved) {
    throw new GoogleAuthError("invalid");
  }

  const tokens = await exchangeCode(code, saved.code_verifier, saved.redirect_uri);
  const claims = await verifyGoogleIdToken(tokens.id_token, saved.nonce);
  const email = claims.email?.trim().toLowerCase() ?? "";
  const verified =
    claims.email_verified === true || claims.email_verified === "true";
  if (!claims.sub || !isValidEmail(email) || !verified) {
    throw new GoogleAuthError("unverified");
  }

  const user = await upsertGoogleUser({
    sub: claims.sub,
    email,
    name: claims.name?.trim() || email.split("@")[0] || "KiviCo customer",
  });
  const token = await createSession(user.id);
  await setSessionCookie(token);
  await clearOauthCookie();
  return user;
}

async function exchangeCode(
  code: string,
  verifier: string,
  redirectUri: string,
): Promise<{ id_token: string }> {
  const body = new URLSearchParams({
    code,
    client_id: googleClientId(),
    client_secret: googleClientSecret(),
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: verifier,
  });
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const payload = (await response.json()) as { id_token?: string; error?: string };
  if (!response.ok || !payload.id_token) {
    throw new GoogleAuthError("invalid");
  }
  return { id_token: payload.id_token };
}

async function verifyGoogleIdToken(
  token: string,
  nonce: string,
): Promise<GoogleIdClaims> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new GoogleAuthError("invalid");
  const [headerPart, payloadPart, signaturePart] = parts;
  const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8")) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== "RS256" || !header.kid) {
    throw new GoogleAuthError("invalid");
  }
  const key = await googleJwk(header.kid);
  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    {
      kty: key.kty,
      n: key.n,
      e: key.e,
      alg: "RS256",
      ext: true,
    },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    Buffer.from(signaturePart, "base64url"),
    Buffer.from(`${headerPart}.${payloadPart}`),
  );
  if (!valid) throw new GoogleAuthError("invalid");

  const claims = JSON.parse(
    Buffer.from(payloadPart, "base64url").toString("utf8"),
  ) as GoogleIdClaims;
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const now = Math.floor(Date.now() / 1000);
  if (
    !claims.iss ||
    !GOOGLE_ISSUERS.has(claims.iss) ||
    !audience.includes(googleClientId()) ||
    typeof claims.exp !== "number" ||
    claims.exp < now - 60 ||
    !claims.nonce ||
    !safeEqual(claims.nonce, nonce)
  ) {
    throw new GoogleAuthError("invalid");
  }
  return claims;
}

async function googleJwk(kid: string): Promise<Jwk> {
  if (Date.now() >= jwksCache.expiresAt || jwksCache.keys.length === 0) {
    const response = await fetch(GOOGLE_JWKS_URL);
    if (!response.ok) throw new GoogleAuthError("invalid");
    const body = (await response.json()) as { keys?: Jwk[] };
    jwksCache.keys = body.keys ?? [];
    jwksCache.expiresAt = Date.now() + 60 * 60 * 1000;
  }
  const key = jwksCache.keys.find((item) => item.kid === kid);
  if (!key) {
    jwksCache.expiresAt = 0;
    throw new GoogleAuthError("invalid");
  }
  return key;
}

async function upsertGoogleUser(input: {
  sub: string;
  email: string;
  name: string;
}): Promise<User> {
  const bySub = await sql<User>(
    `select id, email, name, is_admin, created_at
     from users where google_sub = $1`,
    [input.sub],
  );
  if (bySub[0]) return { ...bySub[0], is_admin: Boolean(bySub[0].is_admin) };

  const byEmail = await sql<User & { google_sub: string | null }>(
    `select id, email, name, is_admin, created_at, google_sub
     from users where email = $1`,
    [input.email],
  );
  const existing = byEmail[0];
  if (existing) {
    if (existing.google_sub && existing.google_sub !== input.sub) {
      throw new GoogleAuthError("conflict");
    }
    await sql("update users set google_sub = $1 where id = $2 and google_sub is null", [
      input.sub,
      existing.id,
    ]);
    return {
      id: existing.id,
      email: existing.email,
      name: existing.name,
      is_admin: Boolean(existing.is_admin),
      created_at: existing.created_at,
    };
  }

  const user: User = {
    id: newId("usr"),
    email: input.email,
    name: input.name.slice(0, 80),
    is_admin: false,
    created_at: new Date().toISOString(),
  };
  try {
    await sql(
      `insert into users (id, email, name, password_hash, google_sub, is_admin)
       values ($1, $2, $3, null, $4, false)`,
      [user.id, user.email, user.name, input.sub],
    );
  } catch {
    const raced = await sql<User>(
      `select id, email, name, is_admin, created_at
       from users where google_sub = $1 or email = $2`,
      [input.sub, input.email],
    );
    if (raced[0]) return { ...raced[0], is_admin: Boolean(raced[0].is_admin) };
    throw new GoogleAuthError("invalid");
  }
  return user;
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export class GoogleAuthError extends Error {
  code: "denied" | "invalid" | "unverified" | "conflict" | "unavailable";
  constructor(code: GoogleAuthError["code"]) {
    super(code);
    this.code = code;
  }
}

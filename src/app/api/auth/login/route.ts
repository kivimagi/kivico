import {
  authenticate,
  createSession,
  ensureDemoAccounts,
  setSessionCookie,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { handleRouteError, jsonError } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    await ensureDemoAccounts();
    if (!rateLimit(clientKey(request, "login"), 12, 60_000)) {
      return jsonError("Too many login attempts. Try again shortly.", 429);
    }
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const user = await authenticate(email, body.password ?? "");
    if (!user) {
      const existing = await sql<{ password_hash: string | null }>(
        "select password_hash from users where email = $1",
        [email],
      );
      if (existing[0] && !existing[0].password_hash) {
        return jsonError("Use Continue with Google to sign in to this account.", 401);
      }
      return jsonError("Email or password is incorrect.", 401);
    }
    const token = await createSession(user.id);
    await setSessionCookie(token);
    return Response.json({
      ok: true,
      user: { email: user.email, name: user.name, isAdmin: user.is_admin },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

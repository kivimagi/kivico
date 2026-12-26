import { site } from "@config/site";
import {
  createSession,
  createUser,
  ensureDemoAccounts,
  isValidEmail,
  setSessionCookie,
} from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    await ensureDemoAccounts();
    if (!rateLimit(clientKey(request, "signup"), 8, 60_000)) {
      return jsonError("Too many signup attempts. Try again shortly.", 429);
    }
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";
    if (name.length < 2) return jsonError("Enter your name.", 400);
    if (!isValidEmail(email)) return jsonError("Enter a valid email.", 400);
    if (password.length < site.limits.minPasswordLength) {
      return jsonError(
        `Password must be at least ${site.limits.minPasswordLength} characters.`,
        400,
      );
    }
    const user = await createUser({ name, email, password });
    const token = await createSession(user.id);
    await setSessionCookie(token);
    return Response.json({ ok: true, user: { email: user.email, name: user.name } });
  } catch (error) {
    return handleRouteError(error);
  }
}

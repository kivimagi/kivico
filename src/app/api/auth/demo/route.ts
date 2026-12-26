import {
  createDemoSession,
  createSession,
  ensureDemoAccounts,
  localDemoEnabled,
  setSessionCookie,
} from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (!localDemoEnabled()) {
      return jsonError("Demo sign-in is only available in local preview.", 403);
    }
    await ensureDemoAccounts();
    if (!rateLimit(clientKey(request, "demo"), 10, 60_000)) {
      return jsonError("Too many demo sign-ins. Try again shortly.", 429);
    }
    const body = (await request.json().catch(() => ({}))) as { role?: string };
    const role = body.role === "admin" ? "admin" : "customer";
    const user = await createDemoSession(role);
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

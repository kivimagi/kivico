import { clearSessionCookie } from "@/lib/auth";
import { handleRouteError } from "@/lib/http";

export async function POST() {
  try {
    await clearSessionCookie();
    return Response.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

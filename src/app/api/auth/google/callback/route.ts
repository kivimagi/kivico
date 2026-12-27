import { NextResponse } from "next/server";
import {
  GoogleAuthError,
  clearOauthCookie,
  finishGoogleLogin,
  googleConfigured,
} from "@/lib/google-auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";

function redirectTo(path: string): NextResponse {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: path },
  });
}

export async function GET(request: Request) {
  if (!rateLimit(clientKey(request, "google-callback"), 20, 60_000)) {
    return redirectTo("/login?google=invalid");
  }
  if (!googleConfigured()) {
    await clearOauthCookie();
    return redirectTo("/login?google=unavailable");
  }
  try {
    await finishGoogleLogin(request);
    return redirectTo("/vectorize");
  } catch (error) {
    await clearOauthCookie();
    const code = error instanceof GoogleAuthError ? error.code : "invalid";
    return redirectTo(`/login?google=${code}`);
  }
}

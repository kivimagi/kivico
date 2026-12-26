import { NextResponse } from "next/server";
import { googleConfigured, startGoogleLogin } from "@/lib/google-auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";

function loginRedirect(code: string): NextResponse {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: `/login?google=${code}` },
  });
}

export async function GET(request: Request) {
  if (!rateLimit(clientKey(request, "google-start"), 12, 60_000)) {
    return loginRedirect("invalid");
  }
  if (!googleConfigured()) {
    return loginRedirect("unavailable");
  }
  try {
    const authorize = await startGoogleLogin(request);
    return NextResponse.redirect(authorize);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Google sign-in failed");
    return loginRedirect("invalid");
  }
}

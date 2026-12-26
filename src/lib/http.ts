import { AuthError } from "@/lib/auth";
import { appOrigin } from "@/lib/origin";

export { appOrigin };

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export function handleRouteError(error: unknown): Response {
  if (error instanceof AuthError) {
    return jsonError(error.message, error.status);
  }
  const message = error instanceof Error ? error.message : "Unexpected error";
  console.error(message);
  return jsonError("Something went wrong.", 400);
}

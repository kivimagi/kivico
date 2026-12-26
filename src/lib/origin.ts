export function configuredAppUrl(): string {
  return process.env.APP_URL?.trim().replace(/\/$/, "") ?? "";
}

export function appOrigin(request: Request): string {
  const configured = configuredAppUrl();
  if (configured) return configured;

  const forwardedProto = firstHeader(request, "x-forwarded-proto");
  const forwardedHost =
    firstHeader(request, "x-forwarded-host") || firstHeader(request, "host");
  if (forwardedProto && forwardedHost && /^[a-z0-9.-]+(?::\d+)?$/i.test(forwardedHost)) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const origin = request.headers.get("origin");
  if (origin && /^https?:\/\/[^/]+$/i.test(origin)) return origin;
  return new URL(request.url).origin;
}

function firstHeader(request: Request, name: string): string {
  return request.headers.get(name)?.split(",")[0]?.trim() ?? "";
}

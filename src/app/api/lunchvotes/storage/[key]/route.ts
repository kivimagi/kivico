import { getStoredValue, putStoredValue } from "@/lib/lunchvotes-store";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const { key } = await ctx.params;
  const stored = await getStoredValue(key);
  if (!stored.found) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  return Response.json({ key, value: stored.value });
}

export async function PUT(
  request: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const { key } = await ctx.params;
  let body: { value?: unknown } = {};
  try {
    body = (await request.json()) as { value?: unknown };
  } catch {
    body = {};
  }
  const value = await putStoredValue(key, body.value);
  return Response.json({ key, value });
}

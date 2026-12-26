import { sql } from "@/lib/db";

export async function GET() {
  try {
    await sql("select 1 as ok");
    return Response.json(
      { ok: true },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}

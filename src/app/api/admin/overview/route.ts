import { sql } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import { requireOwnerAdmin } from "@/lib/owner-admin";

export async function GET(request: Request) {
  try {
    await requireOwnerAdmin(request);
    const [customers, jobs, revenue, recent] = await Promise.all([
      sql<{ count: string }>("select count(*)::text as count from users"),
      sql<{ count: string; paid: string }>(
        `select count(*)::text as count,
                count(*) filter (where status = 'paid')::text as paid
         from jobs`,
      ),
      sql<{ cents: string }>(
        "select coalesce(sum(amount_cents),0)::text as cents from jobs where status = 'paid'",
      ),
      sql<{
        id: string;
        email: string;
        original_filename: string;
        status: string;
        amount_cents: number;
        path_count: number;
        payment_mode: string | null;
        created_at: string;
        width: number;
        height: number;
      }>(
        `select j.id, u.email, j.original_filename, j.status, j.amount_cents,
                j.path_count, j.payment_mode, j.created_at, j.width, j.height
         from jobs j
         join users u on u.id = j.user_id
         order by j.created_at desc
         limit 50`,
      ),
    ]);

    const people = await sql<{
      id: string;
      email: string;
      name: string;
      is_admin: boolean;
      created_at: string;
      jobs: string;
    }>(
      `select u.id, u.email, u.name, u.is_admin, u.created_at,
              count(j.id)::text as jobs
       from users u
       left join jobs j on j.user_id = u.id
       group by u.id
       order by u.created_at desc
       limit 50`,
    );

    return Response.json(
      {
        customers: Number(customers[0]?.count ?? 0),
        jobs: Number(jobs[0]?.count ?? 0),
        paidJobs: Number(jobs[0]?.paid ?? 0),
        revenueCents: Number(revenue[0]?.cents ?? 0),
        recentJobs: recent,
        people,
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}

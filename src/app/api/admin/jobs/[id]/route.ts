import { handleRouteError, jsonError } from "@/lib/http";
import { getJob, getJobCustomerEmail, publicJob } from "@/lib/jobs";
import { requireOwnerAdmin } from "@/lib/owner-admin";

export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    await requireOwnerAdmin(request);
    const { id } = await ctx.params;
    const job = await getJob(id);
    if (!job) return jsonError("Job not found.", 404);
    const email = await getJobCustomerEmail(job.id);
    return Response.json(
      {
        job: {
          ...publicJob(job, { adminTestMode: true }),
          email: email ?? "",
          userId: job.user_id,
        },
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}

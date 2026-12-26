import { requireUser } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { getJob, markJobPaid, publicJob } from "@/lib/jobs";
import { demoCheckoutAllowed } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    if (!demoCheckoutAllowed()) {
      return jsonError("Demo checkout is only available in local preview.", 403);
    }
    const user = await requireUser();
    const body = (await request.json()) as { jobId?: string };
    const job = await getJob(body.jobId ?? "");
    if (!job || job.user_id !== user.id) {
      return jsonError("Job not found.", 404);
    }
    await markJobPaid(job.id, "demo");
    const paid = await getJob(job.id);
    return Response.json({ job: paid ? publicJob(paid) : null });
  } catch (error) {
    return handleRouteError(error);
  }
}

import { getSessionUser } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { getJob, publicJob } from "@/lib/jobs";
import { isOwnerAdmin } from "@/lib/owner-admin";

export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSessionUser();
    const ownerAdmin = await isOwnerAdmin(request);
    if (!user && !ownerAdmin) {
      return jsonError("Sign in to continue.", 401);
    }
    const { id } = await ctx.params;
    const job = await getJob(id);
    if (!job || (!ownerAdmin && job.user_id !== user?.id)) {
      return jsonError("Job not found.", 404);
    }
    return Response.json({ job: publicJob(job) });
  } catch (error) {
    return handleRouteError(error);
  }
}

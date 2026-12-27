import { requireUser } from "@/lib/auth";
import { appOrigin, handleRouteError, jsonError } from "@/lib/http";
import { attachStripeSession, getJob } from "@/lib/jobs";
import { isAdminActor } from "@/lib/owner-admin";
import {
  createCheckoutSession,
  demoCheckoutAllowed,
  stripeConfigured,
} from "@/lib/stripe";
import { jobVectorizePath } from "@/lib/vectorize-routes";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const job = await getJob(id);
    if (!job || job.user_id !== user.id) {
      return jsonError("Job not found.", 404);
    }
    if (job.status === "paid") {
      return Response.json({ alreadyPaid: true, redirect: jobVectorizePath(job.id) });
    }
    if (await isAdminActor(request)) {
      return Response.json({
        adminTestMode: true,
        redirect: jobVectorizePath(job.id),
      });
    }
    if (!stripeConfigured()) {
      if (!demoCheckoutAllowed()) {
        return jsonError(
          "Live checkout is not available until Stripe is connected.",
          503,
        );
      }
      return Response.json({
        mode: "demo",
        redirect: `/checkout/demo?job=${encodeURIComponent(job.id)}`,
      });
    }
    const session = await createCheckoutSession({
      jobId: job.id,
      userEmail: user.email,
      origin: appOrigin(request),
    });
    if (!session.url) return jsonError("Stripe did not return a checkout URL.", 502);
    await attachStripeSession(job.id, session.id);
    return Response.json({ mode: "stripe", redirect: session.url });
  } catch (error) {
    return handleRouteError(error);
  }
}

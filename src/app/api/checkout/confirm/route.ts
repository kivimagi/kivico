import { requireUser } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { getJob, markJobPaid, publicJob } from "@/lib/jobs";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as { jobId?: string; sessionId?: string };
    const job = await getJob(body.jobId ?? "");
    if (!job || job.user_id !== user.id) {
      return jsonError("Job not found.", 404);
    }
    if (job.status === "paid") {
      return Response.json({ job: publicJob(job) });
    }
    if (!stripeConfigured() || !body.sessionId) {
      return jsonError("Payment is not complete yet.", 402);
    }
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(body.sessionId);
    const sessionJob = session.metadata?.jobId || session.client_reference_id;
    if (sessionJob !== job.id) {
      return jsonError("Checkout session does not match this job.", 400);
    }
    if (session.payment_status === "paid") {
      await markJobPaid(job.id, "stripe", session.id);
    }
    const updated = await getJob(job.id);
    return Response.json({ job: updated ? publicJob(updated) : null });
  } catch (error) {
    return handleRouteError(error);
  }
}

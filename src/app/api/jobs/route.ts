import { requireUser } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import {
  countOpenPreviews,
  createPreviewJob,
  listJobsForUser,
  publicJob,
} from "@/lib/jobs";
import { isAdminActor } from "@/lib/owner-admin";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { parseSettings } from "@/lib/settings";
import { vectorizeRaster } from "@/lib/vectorize";
import { site } from "@config/site";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const adminTestMode = await isAdminActor(request);
    const jobs = await listJobsForUser(user.id);
    return Response.json({
      jobs: jobs.map((job) => publicJob(job, { adminTestMode })),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const adminTestMode = await isAdminActor(request);
    if (!rateLimit(clientKey(request, `trace:${user.id}`), 8, 60_000)) {
      return jsonError("Too many traces. Wait a minute and try again.", 429);
    }
    if (!adminTestMode && (await countOpenPreviews(user.id)) >= 12) {
      return jsonError("Pay or finish an open preview before tracing more files.", 429);
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Choose a raster image to vectorize.", 400);
    }
    if (file.size > site.limits.maxUploadBytes) {
      return jsonError("File is larger than 8 MB.", 400);
    }
    const settings = parseSettings({
      colorMode: form.get("colorMode"),
      colorCount: form.get("colorCount"),
      detail: form.get("detail"),
      removeBackground: form.get("removeBackground") === "true",
    });
    const buffer = Buffer.from(await file.arrayBuffer());
    const outputs = await vectorizeRaster(buffer, settings);
    const job = await createPreviewJob({
      userId: user.id,
      filename: file.name || "upload.png",
      outputs,
      settings,
    });
    return Response.json({ job: publicJob(job, { adminTestMode }) });
  } catch (error) {
    return handleRouteError(error);
  }
}

import { getSessionUser } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { canDownloadPaidFile, getJob, getJobFile, type FileKind } from "@/lib/jobs";
import { isAdminActor } from "@/lib/owner-admin";

const PREVIEW_KINDS = new Set<FileKind>(["original", "preview_svg", "preview_png"]);
const PAID_KINDS = new Set<FileKind>(["svg", "pdf", "eps", "png"]);

export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string; kind: string }> },
) {
  try {
    const user = await getSessionUser();
    const admin = await isAdminActor(request);
    if (!user && !admin) {
      return jsonError("Sign in to continue.", 401);
    }
    const { id, kind } = await ctx.params;
    const fileKind = kind as FileKind;
    const job = await getJob(id);
    const isOwner = Boolean(user && job && job.user_id === user.id);
    if (!job || (!admin && !isOwner)) {
      return jsonError("File not found.", 404);
    }

    const paid = canDownloadPaidFile({
      jobStatus: job.status,
      isAdmin: admin,
      isOwner,
    });
    if (PAID_KINDS.has(fileKind) && !paid) {
      return jsonError("Pay to unlock this file.", 402);
    }
    if (!PREVIEW_KINDS.has(fileKind) && !PAID_KINDS.has(fileKind)) {
      return jsonError("Unknown file type.", 400);
    }

    const file = await getJobFile(id, fileKind);
    if (!file) return jsonError("File not found.", 404);

    const download = new URL(request.url).searchParams.get("download") === "1";
    const headers = new Headers({
      "content-type": file.content_type,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    });
    if (download || PAID_KINDS.has(fileKind)) {
      headers.set(
        "content-disposition",
        `${download ? "attachment" : "inline"}; filename="${file.filename}"`,
      );
    }
    return new Response(new Uint8Array(file.data), { headers });
  } catch (error) {
    return handleRouteError(error);
  }
}

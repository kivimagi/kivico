import { site } from "@config/site";
import { asBuffer, sql } from "@/lib/db";
import { diskStorageEnabled, readJobFile, writeJobFile } from "@/lib/storage";
import { newId } from "@/lib/ids";
import type { VectorSettings } from "@/lib/settings";
import { canDownloadPaidFile, jobUnlocked } from "@/lib/job-access";
import type { VectorOutputs } from "@/lib/vectorize";

export { canDownloadPaidFile, jobUnlocked };

export type JobStatus = "preview" | "paid" | "failed";

export type JobRecord = {
  id: string;
  user_id: string;
  original_filename: string;
  original_mime: string;
  settings: VectorSettings;
  status: JobStatus;
  payment_mode: string | null;
  stripe_session_id: string | null;
  amount_cents: number;
  path_count: number;
  width: number;
  height: number;
  error_message: string | null;
  created_at: string;
  paid_at: string | null;
};

export type FileKind =
  | "original"
  | "svg"
  | "preview_svg"
  | "pdf"
  | "eps"
  | "png"
  | "preview_png";

export async function createPreviewJob(input: {
  userId: string;
  filename: string;
  outputs: VectorOutputs;
  settings: VectorSettings;
}): Promise<JobRecord> {
  const id = newId("job");
  await sql(
    `insert into jobs (
      id, user_id, original_filename, original_mime, settings, status,
      amount_cents, path_count, width, height
    ) values ($1,$2,$3,$4,$5::jsonb,'preview',$6,$7,$8,$9)`,
    [
      id,
      input.userId,
      input.filename.slice(0, 180),
      input.outputs.mime,
      JSON.stringify(input.settings),
      site.pricing.perGraphicCents,
      input.outputs.pathCount,
      input.outputs.width,
      input.outputs.height,
    ],
  );

  const files: Array<[FileKind, string, string, Buffer]> = [
    ["original", safeName(input.filename, "png"), "image/png", input.outputs.originalPng],
    ["svg", "kivico-vector.svg", "image/svg+xml", Buffer.from(input.outputs.svg, "utf8")],
    [
      "preview_svg",
      "kivico-preview.svg",
      "image/svg+xml",
      Buffer.from(input.outputs.previewSvg, "utf8"),
    ],
    ["pdf", "kivico-vector.pdf", "application/pdf", input.outputs.pdf],
    ["eps", "kivico-vector.eps", "application/postscript", input.outputs.eps],
    ["png", "kivico-vector.png", "image/png", input.outputs.png],
    ["preview_png", "kivico-preview.png", "image/png", input.outputs.previewPng],
  ];

  for (const [kind, filename, contentType, data] of files) {
    await writeJobFile(id, kind, data);
    await sql(
      `insert into job_files (job_id, kind, filename, content_type, byte_size, data)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        id,
        kind,
        filename,
        contentType,
        data.byteLength,
        diskStorageEnabled() ? Buffer.alloc(0) : data,
      ],
    );
  }

  const job = await getJob(id);
  if (!job) throw new Error("Could not save the vector job.");
  return job;
}

export async function getJob(id: string): Promise<JobRecord | null> {
  const rows = await sql<JobRecord>("select * from jobs where id = $1", [id]);
  return rows[0] ? normalizeJob(rows[0]) : null;
}

export async function listJobsForUser(userId: string): Promise<JobRecord[]> {
  const rows = await sql<JobRecord>(
    "select * from jobs where user_id = $1 order by created_at desc",
    [userId],
  );
  return rows.map(normalizeJob);
}

export async function getJobFile(
  jobId: string,
  kind: FileKind,
): Promise<{ filename: string; content_type: string; data: Buffer } | null> {
  const rows = await sql<{
    filename: string;
    content_type: string;
    data: unknown;
  }>("select filename, content_type, data from job_files where job_id = $1 and kind = $2", [
    jobId,
    kind,
  ]);
  const row = rows[0];
  if (!row) return null;
  const disk = await readJobFile(jobId, kind);
  return {
    filename: row.filename,
    content_type: row.content_type,
    data: disk ?? asBuffer(row.data),
  };
}

export async function markJobPaid(
  jobId: string,
  paymentMode: "demo" | "stripe",
  stripeSessionId?: string,
): Promise<void> {
  await sql(
    `update jobs
     set status = 'paid',
         payment_mode = $2,
         stripe_session_id = coalesce($3, stripe_session_id),
         paid_at = coalesce(paid_at, now())
     where id = $1 and status <> 'failed'`,
    [jobId, paymentMode, stripeSessionId ?? null],
  );
}

export async function attachStripeSession(
  jobId: string,
  sessionId: string,
): Promise<void> {
  await sql("update jobs set stripe_session_id = $2 where id = $1", [
    jobId,
    sessionId,
  ]);
}

export async function countOpenPreviews(userId: string): Promise<number> {
  const rows = await sql<{ count: string }>(
    "select count(*)::text as count from jobs where user_id = $1 and status = 'preview'",
    [userId],
  );
  return Number(rows[0]?.count ?? 0);
}

function normalizeJob(row: JobRecord): JobRecord {
  return {
    ...row,
    settings:
      typeof row.settings === "string"
        ? (JSON.parse(row.settings) as VectorSettings)
        : row.settings,
    amount_cents: Number(row.amount_cents),
    path_count: Number(row.path_count),
    width: Number(row.width),
    height: Number(row.height),
  };
}

function safeName(filename: string, fallbackExt: string): string {
  const base = filename.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80);
  return base || `upload.${fallbackExt}`;
}

export async function getJobCustomerEmail(jobId: string): Promise<string | null> {
  const rows = await sql<{ email: string }>(
    `select u.email
     from jobs j
     join users u on u.id = j.user_id
     where j.id = $1`,
    [jobId],
  );
  return rows[0]?.email ?? null;
}

export function publicJob(job: JobRecord, options?: { adminTestMode?: boolean }) {
  const adminTestMode = Boolean(options?.adminTestMode);
  return {
    id: job.id,
    originalFilename: job.original_filename,
    settings: job.settings,
    status: job.status,
    paymentMode: job.payment_mode,
    amountCents: job.amount_cents,
    pathCount: job.path_count,
    width: job.width,
    height: job.height,
    createdAt: job.created_at,
    paidAt: job.paid_at,
    locked: !jobUnlocked(job.status, adminTestMode),
    adminTestMode: adminTestMode && job.status !== "paid",
  };
}

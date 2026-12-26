export type JobAccessStatus = "preview" | "paid" | "failed";

export function jobUnlocked(
  status: JobAccessStatus,
  adminTestMode: boolean,
): boolean {
  return status === "paid" || adminTestMode;
}

export function canDownloadPaidFile(input: {
  jobStatus: JobAccessStatus;
  isAdmin: boolean;
  isOwner: boolean;
}): boolean {
  if (input.isAdmin) return true;
  return input.isOwner && input.jobStatus === "paid";
}

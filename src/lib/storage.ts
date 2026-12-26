import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function dataDir(): string {
  return process.env.DATA_DIR?.trim() ?? "";
}

export function diskStorageEnabled(): boolean {
  return dataDir() !== "";
}

export function sqlitePath(): string {
  return path.join(dataDir(), "kivico.sqlite");
}

function filePath(jobId: string, kind: string): string {
  const safeJob = jobId.replace(/[^a-zA-Z0-9._-]+/g, "");
  const safeKind = kind.replace(/[^a-zA-Z0-9._-]+/g, "");
  return path.join(dataDir(), "files", safeJob, safeKind);
}

export async function writeJobFile(
  jobId: string,
  kind: string,
  data: Buffer,
): Promise<void> {
  if (!diskStorageEnabled()) return;
  const target = filePath(jobId, kind);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
}

export async function readJobFile(
  jobId: string,
  kind: string,
): Promise<Buffer | null> {
  if (!diskStorageEnabled()) return null;
  try {
    return await readFile(filePath(jobId, kind));
  } catch {
    return null;
  }
}

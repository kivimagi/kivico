import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type Store = Record<string, unknown>;

let writeChain: Promise<void> = Promise.resolve();

export function lunchvotesDataDir(): string {
  const base = process.env.DATA_DIR?.trim() || path.join(process.cwd(), "data");
  return path.join(base, "lunchvotes");
}

export function lunchvotesStoragePath(): string {
  return path.join(lunchvotesDataDir(), "storage.json");
}

async function ensureDataFile(): Promise<void> {
  const dir = lunchvotesDataDir();
  const file = lunchvotesStoragePath();
  await mkdir(dir, { recursive: true });
  try {
    await readFile(file, "utf8");
  } catch {
    await writeFile(file, "{}", "utf8");
  }
}

export async function readStore(): Promise<Store> {
  await ensureDataFile();
  const raw = await readFile(lunchvotesStoragePath(), "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  return parsed as Store;
}

async function writeStore(store: Store): Promise<void> {
  await ensureDataFile();
  await writeFile(
    lunchvotesStoragePath(),
    JSON.stringify(store, null, 2),
    "utf8",
  );
}

function enqueueWrite<T>(work: () => Promise<T>): Promise<T> {
  const run = writeChain.then(work, work);
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function getStoredValue(
  key: string,
): Promise<{ found: true; value: unknown } | { found: false }> {
  const store = await readStore();
  if (!(key in store)) return { found: false };
  return { found: true, value: store[key] };
}

export async function putStoredValue(
  key: string,
  value: unknown,
): Promise<unknown> {
  return enqueueWrite(async () => {
    const store = await readStore();
    store[key] = value;
    await writeStore(store);
    return store[key];
  });
}

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Store } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const EMPTY_STORE: Store = {
  profile: null,
  jobs: [],
  applications: [],
  lastSyncAt: null,
  lastSyncNotes: [],
};

let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    return {
      profile: parsed.profile ?? null,
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      applications: Array.isArray(parsed.applications)
        ? parsed.applications.map((item) => ({
            ...item,
            fitScore: item.fitScore ?? null,
            usedLlm: Boolean(item.usedLlm),
            steps: Array.isArray(item.steps) ? item.steps : [],
          }))
        : [],
      lastSyncAt: parsed.lastSyncAt ?? null,
      lastSyncNotes: Array.isArray(parsed.lastSyncNotes) ? parsed.lastSyncNotes : [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return { ...EMPTY_STORE, jobs: [], applications: [], lastSyncNotes: [] };
    throw error;
  }
}

async function writeStore(store: Store): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function getStore(): Promise<Store> {
  return withLock(() => readStore());
}

export function updateStore(mutator: (store: Store) => Store | Promise<Store>): Promise<Store> {
  return withLock(async () => {
    const current = await readStore();
    const next = await mutator(current);
    await writeStore(next);
    return next;
  });
}

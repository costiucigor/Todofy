import type { TaskData } from "../types";
import { hasChromeStorage, loadValue } from "../utils/storage";
import { emptyData, mergeData, normalizeData } from "./model";

// Tasks always live in storage.local. With sync on, a copy also goes to storage.sync, split into
// chunks because sync allows only 8 KB per item (100 KB in total)
export const LOCAL_KEY = "todofy-data";
const LEGACY_SYNC_KEY = "key";
export const CHUNK_PREFIX = "tasks:";
const COUNT_KEY = `${CHUNK_PREFIX}count`;
// Characters, not bytes: three-byte characters (Cyrillic, CJK) must still fit in 8 KB
const CHUNK_SIZE = 2000;

interface LocalCopy extends TaskData {
  // Set once this device's tasks have been merged into the synced copy
  synced?: boolean;
}

export const splitChunks = (json: string): Record<string, unknown> => {
  const items: Record<string, unknown> = {};
  let count = 0;
  for (let i = 0; i < json.length; i += CHUNK_SIZE) {
    items[`${CHUNK_PREFIX}${count++}`] = json.slice(i, i + CHUNK_SIZE);
  }
  items[COUNT_KEY] = count;
  return items;
};

export const joinChunks = (items: Record<string, unknown>): string | undefined => {
  const count = items[COUNT_KEY];
  if (typeof count !== "number" || count < 1) {
    return undefined;
  }
  let json = "";
  for (let i = 0; i < count; i++) {
    const chunk = items[`${CHUNK_PREFIX}${i}`];
    if (typeof chunk !== "string") {
      return undefined;
    }
    json += chunk;
  }
  return json;
};

const getAll = (area: chrome.storage.StorageArea) =>
  new Promise<Record<string, unknown>>((resolve) => area.get(null, (items) => resolve(items ?? {})));

const readSynced = async (): Promise<TaskData | undefined> => {
  const json = joinChunks(await getAll(chrome.storage.sync));
  if (!json) {
    return undefined;
  }
  try {
    return normalizeData(JSON.parse(json));
  } catch {
    // A sync from another device can land between chunk writes; the next change fixes it
    return undefined;
  }
};

const readLocal = async (): Promise<LocalCopy | undefined> => {
  const stored = await loadValue<LocalCopy>("local", LOCAL_KEY)
      ?? await loadValue<LocalCopy>("sync", LEGACY_SYNC_KEY);
  if (!stored) {
    return undefined;
  }
  const { synced, ...data } = stored;
  return { ...normalizeData(data), synced: synced === true };
};

export const loadTasks = async (sync: boolean): Promise<TaskData> => {
  const local = await readLocal();
  if (!sync || !hasChromeStorage()) {
    return local ?? emptyData();
  }
  const remote = await readSynced();
  if (local && !local.synced) {
    // First sync on this device: join its tasks with the ones from other devices and share the result
    const merged = remote ? mergeData(local, remote) : local;
    await saveTasks(merged, true);
    return merged;
  }
  if (!remote || !local) {
    return remote ?? local ?? emptyData();
  }
  return local.updatedAt >= remote.updatedAt ? local : remote;
};

const writeSynced = async (json: string) => {
  const items = splitChunks(json);
  const old = await getAll(chrome.storage.sync);
  const stale = Object.keys(old).filter((key) => key.startsWith(CHUNK_PREFIX) && !(key in items));
  await chrome.storage.sync.set(items);
  if (stale.length) {
    await chrome.storage.sync.remove(stale);
  }
};

// Resolves to false when sync was wanted but the tasks no longer fit in storage.sync
export const saveTasks = async (data: TaskData, sync: boolean): Promise<boolean> => {
  const json = JSON.stringify(data);
  if (!hasChromeStorage()) {
    localStorage.setItem(LOCAL_KEY, json);
    return true;
  }

  let synced = false;
  if (sync) {
    try {
      await writeSynced(json);
      synced = true;
    } catch (error) {
      console.error("Failed to sync tasks:", error);
    }
  }
  const local: LocalCopy = { ...JSON.parse(json), synced };
  await chrome.storage.local.set({ [LOCAL_KEY]: local });
  return synced || !sync;
};

// Fires for changes made in other tabs, on other devices and by the service worker
export const onTasksStored = (listener: () => void) => {
  if (!hasChromeStorage()) {
    return () => {};
  }
  const handler = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    const keys = Object.keys(changes);
    if ((area === "local" && keys.includes(LOCAL_KEY)) || (area === "sync" && keys.some((k) => k.startsWith(CHUNK_PREFIX)))) {
      listener();
    }
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
};

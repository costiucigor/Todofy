import { reactive, ref, watch, type Ref } from "vue";
import { BACKGROUND_SETS, pictureById, type PictureId, type SetId } from "../backgrounds/catalog";
import { MAIL_IDS, type MailId } from "../mail/ids";
import type { Theme } from "../time/period";
import { COLUMN_NAMES } from "../tasks/model";
import type { ColumnName } from "../types";
import { hasChromeStorage, loadValue, saveValue } from "../utils/storage";

export interface Settings {
  auto: boolean;
  set: SetId;
  picture: PictureId;
  theme: Theme;
  // Mail buttons shown next to search, in the order of MAIL_IDS
  mail: MailId[];
  // Keep a copy of the tasks in storage.sync, so they follow the Google account
  syncTasks: boolean;
  collapsed: ColumnName[];
}

export const DEFAULT_SETTINGS: Settings = {
  auto: true,
  set: "seattle",
  picture: "static/mountain",
  theme: "light",
  mail: ["gmail"],
  syncTasks: true,
  collapsed: [],
};

const STORAGE_KEY = "settings";
const LEGACY_PICTURE_KEY = "selectedPicture";

const legacyPictureId = (legacy: string): PictureId => {
  const name = legacy.match(/^\.\/(\w+)_bg\.jpg$/)?.[1];
  const id = `static/${name}`;
  return name && pictureById(id) ? id : DEFAULT_SETTINGS.picture;
};

export const migrateSettings = (stored: unknown, legacyPicture: unknown): Settings => {
  if (stored && typeof stored === "object") {
    const s = stored as Partial<Record<keyof Settings, unknown>>;
    return {
      auto: typeof s.auto === "boolean" ? s.auto : DEFAULT_SETTINGS.auto,
      set: typeof s.set === "string" && s.set in BACKGROUND_SETS ? s.set as SetId : DEFAULT_SETTINGS.set,
      picture: typeof s.picture === "string" && pictureById(s.picture) ? s.picture : DEFAULT_SETTINGS.picture,
      theme: s.theme === "light" || s.theme === "dark" ? s.theme : DEFAULT_SETTINGS.theme,
      mail: Array.isArray(s.mail)
          ? MAIL_IDS.filter((id) => (s.mail as unknown[]).includes(id))
          : [...DEFAULT_SETTINGS.mail],
      syncTasks: typeof s.syncTasks === "boolean" ? s.syncTasks : DEFAULT_SETTINGS.syncTasks,
      collapsed: Array.isArray(s.collapsed)
          ? COLUMN_NAMES.filter((name) => (s.collapsed as unknown[]).includes(name))
          : [],
    };
  }

  // The user picked a background by hand before, so keep it instead of switching to auto
  if (typeof legacyPicture === "string") {
    return { ...DEFAULT_SETTINGS, mail: [...DEFAULT_SETTINGS.mail], collapsed: [], auto: false, picture: legacyPictureId(legacyPicture), theme: "light" };
  }

  return { ...DEFAULT_SETTINGS, mail: [...DEFAULT_SETTINGS.mail], collapsed: [] };
};

// For the service worker, which has no Vue state
export const loadSettings = async (): Promise<Settings> =>
  migrateSettings(await loadValue<unknown>("sync", STORAGE_KEY), undefined);

const removeLegacyPicture = () => {
  if (hasChromeStorage()) {
    chrome.storage.sync.remove(LEGACY_PICTURE_KEY);
  } else {
    localStorage.removeItem(LEGACY_PICTURE_KEY);
  }
};

let state: { settings: Settings; ready: Ref<boolean> } | undefined;

// Shared between components; starts with defaults so the first paint never waits for storage
export const useSettings = () => {
  if (state) {
    return state;
  }

  const settings = reactive<Settings>({ ...DEFAULT_SETTINGS });
  const ready = ref(false);
  state = { settings, ready };

  Promise.all([
    loadValue<unknown>("sync", STORAGE_KEY),
    loadValue<unknown>("sync", LEGACY_PICTURE_KEY),
  ]).then(([stored, legacy]) => {
    Object.assign(settings, migrateSettings(stored, legacy));
    if (legacy !== undefined) {
      removeLegacyPicture();
    }
    let saved = JSON.stringify(settings);
    saveValue("sync", STORAGE_KEY, JSON.parse(saved));
    ready.value = true;

    watch(settings, () => {
      const json = JSON.stringify(settings);
      if (json !== saved) {
        saved = json;
        saveValue("sync", STORAGE_KEY, JSON.parse(json));
      }
    }, { deep: true });

    // Changes from other tabs and devices
    if (hasChromeStorage()) {
      chrome.storage.onChanged.addListener((changes, area) => {
        const change = changes[STORAGE_KEY];
        if (area === "sync" && change?.newValue) {
          const next = migrateSettings(change.newValue, undefined);
          saved = JSON.stringify(next);
          Object.assign(settings, next);
        }
      });
    }
  });

  return state;
};

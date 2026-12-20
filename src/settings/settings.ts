import { reactive, ref, watch, type Ref } from "vue";
import { BACKGROUND_SETS, pictureById, type PictureId, type SetId } from "../backgrounds/catalog";
import type { Theme } from "../time/period";
import { hasChromeStorage, loadValue, saveValue } from "../utils/storage";

export interface Settings {
  auto: boolean;
  set: SetId;
  picture: PictureId;
  theme: Theme;
}

export const DEFAULT_SETTINGS: Settings = {
  auto: true,
  set: "seattle",
  picture: "static/mountain",
  theme: "light",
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
    };
  }

  // The user picked a background by hand before, so keep it instead of switching to auto
  if (typeof legacyPicture === "string") {
    return { ...DEFAULT_SETTINGS, auto: false, picture: legacyPictureId(legacyPicture), theme: "light" };
  }

  return { ...DEFAULT_SETTINGS };
};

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
    saveValue("sync", STORAGE_KEY, { ...settings });
    ready.value = true;

    watch(settings, () => saveValue("sync", STORAGE_KEY, { ...settings }), { deep: true });
  });

  return state;
};

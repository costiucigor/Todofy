import { ref, type Ref } from "vue";
import { hasChromeStorage, loadValue, saveValue } from "../utils/storage";

export interface Link {
  name: string;
  url: string;
}

const STORAGE_KEY = "links";

export const normalizeLinks = (value: unknown): Link[] =>
  Array.isArray(value)
      ? value
          .filter((link) => link && typeof link.name === "string" && typeof link.url === "string")
          .map(({ name, url }) => ({ name, url }))
      : [];

// Chrome's own favicon cache: no network request, works for any site the browser has visited
export const faviconUrl = (pageUrl: string): string | undefined => {
  if (!hasChromeStorage()) {
    return undefined;
  }
  const url = new URL(chrome.runtime.getURL("/_favicon/"));
  url.searchParams.set("pageUrl", pageUrl);
  url.searchParams.set("size", "32");
  return url.toString();
};

let links: Ref<Link[]> | undefined;

// Links used to live in localStorage only; now they sync with the rest of the settings
export const useLinks = () => {
  if (links) {
    return links;
  }
  const state = ref<Link[]>([]);
  links = state;

  loadValue<unknown>("sync", STORAGE_KEY).then((stored) => {
    if (stored !== undefined) {
      state.value = normalizeLinks(stored);
      return;
    }
    const legacy = localStorage.getItem(STORAGE_KEY);
    if (legacy && hasChromeStorage()) {
      try {
        state.value = normalizeLinks(JSON.parse(legacy));
        saveLinks(state.value);
      } catch {
        // Unreadable old links: start empty
      }
    }
  });

  if (hasChromeStorage()) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && STORAGE_KEY in changes) {
        state.value = normalizeLinks(changes[STORAGE_KEY].newValue);
      }
    });
  }

  return state;
};

export const saveLinks = (value: Link[]) => {
  saveValue("sync", STORAGE_KEY, JSON.parse(JSON.stringify(value)));
};

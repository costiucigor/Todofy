type StorageArea = "local" | "sync";

// `chrome?.storage` throws a ReferenceError when `chrome` is not declared (e.g. `vite dev` in Firefox)
export const hasChromeStorage = (): boolean =>
  typeof chrome !== "undefined" && !!chrome.storage;

const parse = (raw: string) => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

export const loadValue = <T>(area: StorageArea, key: string): Promise<T | undefined> =>
  new Promise((resolve) => {
    if (hasChromeStorage()) {
      chrome.storage[area].get([key], (result) => {
        if (chrome.runtime.lastError) {
          console.error(`Failed to load "${key}":`, chrome.runtime.lastError.message);
        }
        resolve(result?.[key]);
      });
    } else {
      const raw = localStorage.getItem(key);
      resolve(raw === null ? undefined : parse(raw));
    }
  });

export const saveValue = (area: StorageArea, key: string, value: unknown) => {
  if (hasChromeStorage()) {
    chrome.storage[area].set({ [key]: value }, () => {
      if (chrome.runtime.lastError) {
        console.error(`Failed to save "${key}":`, chrome.runtime.lastError.message);
      }
    });
  } else {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

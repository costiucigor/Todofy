<script setup lang="ts">
import { ref } from "vue";
import { onClickOutside, onKeyStroke } from "@vueuse/core";
import IconGear from "~icons/ph/gear-six";
import IconClose from "~icons/ph/x";
import IconExport from "~icons/ph/download-simple";
import IconImport from "~icons/ph/upload-simple";
import { BACKGROUND_SETS, allPictures, type SetId } from "../backgrounds/catalog";
import { MAIL_PROVIDERS } from "../mail/providers";
import { MAIL_IDS, type MailId } from "../mail/ids";
import { migrateSettings, useSettings } from "../settings/settings";
import { normalizeLinks, saveLinks, useLinks } from "../links/links";
import { useTasks } from "../tasks/useTasks";
import type { Theme } from "../time/period";

const { settings } = useSettings();
const { data, syncOk, replaceAll } = useTasks();
const links = useLinks();
const open = ref(false);
const panel = ref<HTMLElement | null>(null);

const tabs = [
  { id: "background", label: "Background" },
  { id: "mail", label: "Mail" },
  { id: "data", label: "Data" },
] as const;
const tab = ref<typeof tabs[number]["id"]>("background");

const toggleMail = (id: MailId) => {
  const chosen = settings.mail.includes(id) ? settings.mail.filter((m) => m !== id) : [...settings.mail, id];
  settings.mail = MAIL_IDS.filter((m) => chosen.includes(m));
};

const exportData = () => {
  const backup = {
    app: "todofy",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks: data,
    links: links.value,
    settings,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `todofy-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// Importing replaces everything, so it asks once more inline
const pendingImport = ref<Record<string, unknown> | null>(null);
const importError = ref("");
const fileInput = ref<HTMLInputElement | null>(null);

const readImport = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  importError.value = "";
  pendingImport.value = null;
  if (!file) {
    return;
  }
  try {
    const backup = JSON.parse(await file.text());
    if (backup?.app !== "todofy" || !backup.tasks) {
      throw new Error("not a Todofy backup");
    }
    pendingImport.value = backup;
  } catch {
    importError.value = "This file is not a Todofy backup.";
  }
};

const confirmImport = () => {
  const backup = pendingImport.value;
  if (!backup) {
    return;
  }
  replaceAll(backup.tasks);
  links.value = normalizeLinks(backup.links);
  saveLinks(links.value);
  if (backup.settings) {
    Object.assign(settings, migrateSettings(backup.settings, undefined));
  }
  pendingImport.value = null;
};

const sets = Object.entries(BACKGROUND_SETS) as [SetId, { name: string }][];
const pictures = allPictures();
const themes: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

onClickOutside(panel, () => {
  open.value = false;
});

onKeyStroke("Escape", () => {
  open.value = false;
});
</script>

<template>
  <div ref="panel" class="relative">
    <button
        type="button"
        class="glass-pill flex h-9 w-9 items-center justify-center text-lg"
        aria-label="Settings"
        :aria-expanded="open"
        @click="open = !open"
    >
      <IconGear/>
    </button>

    <transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-1"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0 -translate-y-1"
    >
      <div v-if="open" class="glass absolute left-0 top-11 z-30 w-[420px] p-4 text-sm">
        <div class="mb-3 flex items-center gap-2">
          <div class="glass-row flex flex-1 p-0.5" role="tablist">
            <button
                v-for="t in tabs"
                :key="t.id"
                type="button"
                role="tab"
                :aria-selected="tab === t.id"
                class="flex-1 rounded-lg py-1.5 transition-colors duration-150"
                :class="tab === t.id ? 'bg-[var(--glass-row-hover)] font-medium shadow-sm' : 'text-secondary'"
                @click="tab = t.id"
            >
              {{ t.label }}
            </button>
          </div>
          <button type="button" class="flex h-7 w-7 flex-none items-center justify-center rounded-full text-secondary hover:bg-[var(--glass-row-hover)]" aria-label="Close" @click="open = false">
            <IconClose/>
          </button>
        </div>

        <template v-if="tab === 'mail'">
          <p class="mb-2 px-1 text-secondary">Buttons next to search, one click to your inbox.</p>
          <div class="glass-row divide-y divide-separator">
            <label v-for="id in MAIL_IDS" :key="id" class="flex cursor-pointer items-center gap-3 px-3 py-2.5">
              <component :is="MAIL_PROVIDERS[id].icon" class="h-4 w-4 flex-none" :style="MAIL_PROVIDERS[id].color ? { color: MAIL_PROVIDERS[id].color } : undefined"/>
              <span class="flex-1">{{ MAIL_PROVIDERS[id].name }}</span>
              <input type="checkbox" :checked="settings.mail.includes(id)" class="h-4 w-4 accent-[var(--accent)]" @change="toggleMail(id)"/>
            </label>
          </div>
        </template>

        <template v-else-if="tab === 'data'">
          <label class="glass-row flex cursor-pointer items-center justify-between px-3 py-2.5">
            <span>Sync tasks with your Google account</span>
            <input v-model="settings.syncTasks" type="checkbox" class="h-4 w-4 accent-[var(--accent)]"/>
          </label>
          <p class="mt-2 px-1 text-xs text-secondary">
            <template v-if="settings.syncTasks && !syncOk">Too many tasks to sync (Chrome allows about 100 KB). They are still saved on this computer.</template>
            <template v-else-if="settings.syncTasks">Tasks, links and settings follow you to every Chrome where you are signed in with sync on.</template>
            <template v-else>Tasks stay on this computer only. Links and settings still sync.</template>
          </p>

          <div class="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-secondary">Backup</div>
          <div class="flex gap-2">
            <button type="button" class="glass-row flex flex-1 items-center justify-center gap-2 py-2" @click="exportData">
              <IconExport/> Export
            </button>
            <button type="button" class="glass-row flex flex-1 items-center justify-center gap-2 py-2" @click="fileInput?.click()">
              <IconImport/> Import
            </button>
            <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="readImport"/>
          </div>
          <p v-if="importError" class="mt-2 px-1 text-xs text-[#ff453a]">{{ importError }}</p>
          <div v-if="pendingImport" class="glass-row mt-2 px-3 py-2.5">
            <p>Replace all tasks, links and settings with this backup?</p>
            <div class="mt-2 flex justify-end gap-2">
              <button type="button" class="rounded-lg px-3 py-1.5 text-secondary hover:text-primary" @click="pendingImport = null">Cancel</button>
              <button type="button" class="rounded-lg bg-[#ff453a] px-3 py-1.5 font-medium text-white" @click="confirmImport">Replace</button>
            </div>
          </div>
        </template>

        <template v-else>
        <label class="glass-row flex cursor-pointer items-center justify-between px-3 py-2.5">
          <span>Change with time of day</span>
          <input v-model="settings.auto" type="checkbox" class="h-4 w-4 accent-[var(--accent)]"/>
        </label>

        <template v-if="settings.auto">
          <div class="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-secondary">Place</div>
          <div class="glass-row divide-y divide-separator">
            <label v-for="[id, set] in sets" :key="id" class="flex cursor-pointer items-center justify-between px-3 py-2.5">
              <span>{{ set.name }}</span>
              <input v-model="settings.set" type="radio" name="background-set" :value="id" class="h-4 w-4 accent-[var(--accent)]"/>
            </label>
          </div>
        </template>

        <template v-else>
          <div class="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-secondary">Picture</div>
          <div class="scroll-thin grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
            <button
                v-for="picture in pictures"
                :key="picture.id"
                type="button"
                class="overflow-hidden rounded-md ring-offset-0 transition-shadow duration-150"
                :class="settings.picture === picture.id ? 'ring-2 ring-accent' : 'ring-0'"
                :aria-label="picture.id"
                :aria-pressed="settings.picture === picture.id"
                @click="settings.picture = picture.id"
            >
              <img :src="picture.url" alt="" class="aspect-[4/3] w-full object-cover"/>
            </button>
          </div>

          <div class="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-secondary">Appearance</div>
          <div class="glass-row flex p-0.5" role="radiogroup">
            <button
                v-for="theme in themes"
                :key="theme.value"
                type="button"
                role="radio"
                :aria-checked="settings.theme === theme.value"
                class="flex-1 rounded-lg py-1.5 transition-colors duration-150"
                :class="settings.theme === theme.value ? 'bg-[var(--glass-row-hover)] font-medium shadow-sm' : 'text-secondary'"
                @click="settings.theme = theme.value"
            >
              {{ theme.label }}
            </button>
          </div>
        </template>
        </template>
      </div>
    </transition>
  </div>
</template>

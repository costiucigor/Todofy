<script setup lang="ts">
import { ref } from "vue";
import { onClickOutside, onKeyStroke } from "@vueuse/core";
import IconPencil from "~icons/ph/pencil-simple";
import IconTrash from "~icons/ph/trash";
import IconPlus from "~icons/ph/plus";
import { faviconUrl, saveLinks, useLinks } from "../links/links";

const links = useLinks();
const open = ref(false);
// -1: list, links.length: new link form, otherwise: index of the link being edited
const editing = ref(-1);
const formName = ref("");
const formUrl = ref("");
const popover = ref<HTMLElement | null>(null);
// Links whose favicon failed to load show their first letter instead
const brokenIcons = ref(new Set<string>());

const close = () => {
  open.value = false;
  editing.value = -1;
};

onClickOutside(popover, close);
onKeyStroke("Escape", close);

// Without a scheme "google.com" resolves relative to chrome-extension://<id>/
const normalizeUrl = (url: string) => {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const startForm = (index: number) => {
  const link = links.value[index];
  formName.value = link?.name ?? "";
  formUrl.value = link?.url ?? "";
  editing.value = index;
};

const submitForm = () => {
  const name = formName.value.trim();
  if (!name || !formUrl.value.trim()) {
    return;
  }

  const link = { name, url: normalizeUrl(formUrl.value) };
  if (editing.value < links.value.length) {
    links.value[editing.value] = link;
  } else {
    links.value.push(link);
  }
  saveLinks(links.value);
  editing.value = -1;
};

const deleteLink = (index: number) => {
  links.value.splice(index, 1);
  saveLinks(links.value);
};
</script>

<template>
  <div ref="popover" class="relative">
    <button
        type="button"
        class="glass-pill h-9 px-4 text-sm font-medium"
        :aria-expanded="open"
        @click="open ? close() : (open = true)"
    >
      Links
    </button>

    <transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-1"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0 -translate-y-1"
    >
      <div v-if="open" class="glass absolute right-0 top-11 w-64 p-1.5 text-sm">
        <form v-if="editing >= 0" class="space-y-2 p-1.5" @submit.prevent="submitForm">
          <label class="block">
            <span class="mb-1 block text-xs font-medium text-secondary">Name</span>
            <input v-model="formName" class="glass-row w-full px-3 py-1.5 outline-none" required autofocus/>
          </label>
          <label class="block">
            <span class="mb-1 block text-xs font-medium text-secondary">URL</span>
            <input v-model="formUrl" class="glass-row w-full px-3 py-1.5 outline-none" placeholder="github.com" required/>
          </label>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" class="rounded-lg px-3 py-1.5 text-secondary hover:text-primary" @click="editing = -1">Cancel</button>
            <button type="submit" class="rounded-lg bg-accent px-3 py-1.5 font-medium text-white">
              {{ editing < links.length ? "Update" : "Add" }}
            </button>
          </div>
        </form>

        <template v-else>
          <ul v-if="links.length" class="mb-1">
            <li v-for="(link, index) in links" :key="index" class="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[var(--glass-row)]">
              <img
                  v-if="faviconUrl(link.url) && !brokenIcons.has(link.url)"
                  :src="faviconUrl(link.url)"
                  alt=""
                  class="h-6 w-6 flex-none rounded-md bg-white/70 object-contain p-1"
                  @error="brokenIcons.add(link.url)"
              />
              <span v-else class="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                {{ link.name.charAt(0).toUpperCase() }}
              </span>
              <a :href="link.url" rel="noopener noreferrer" class="min-w-0 flex-1 truncate">{{ link.name }}</a>
              <span class="flex flex-none gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                <button type="button" class="flex h-6 w-6 items-center justify-center text-secondary hover:text-primary" :aria-label="`Edit ${link.name}`" @click="startForm(index)">
                  <IconPencil/>
                </button>
                <button type="button" class="flex h-6 w-6 items-center justify-center text-secondary hover:text-[#ff453a]" :aria-label="`Delete ${link.name}`" @click="deleteLink(index)">
                  <IconTrash/>
                </button>
              </span>
            </li>
          </ul>
          <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-secondary hover:bg-[var(--glass-row)] hover:text-primary"
              :class="{ 'border-t border-separator rounded-t-none pt-2': links.length }"
              @click="startForm(links.length)"
          >
            <IconPlus/>
            New Link
          </button>
        </template>
      </div>
    </transition>
  </div>
</template>

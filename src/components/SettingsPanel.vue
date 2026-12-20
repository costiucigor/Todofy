<script setup lang="ts">
import { ref } from "vue";
import { onClickOutside, onKeyStroke } from "@vueuse/core";
import IconGear from "~icons/ph/gear-six";
import IconClose from "~icons/ph/x";
import { BACKGROUND_SETS, allPictures, frameFor, type SetId } from "../backgrounds/catalog";
import { PERIODS } from "../time/period";
import { useSettings } from "../settings/settings";
import type { Theme } from "../time/period";

const { settings } = useSettings();
const open = ref(false);
const panel = ref<HTMLElement | null>(null);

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
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-base font-semibold">Background</h2>
          <button type="button" class="flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-[var(--glass-row-hover)]" aria-label="Close" @click="open = false">
            <IconClose/>
          </button>
        </div>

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
          <div class="mt-3 grid grid-cols-5 gap-1.5">
            <img
                v-for="period in PERIODS"
                :key="period"
                :src="frameFor(settings.set, period).url"
                :alt="period"
                :title="period"
                class="aspect-[4/3] w-full rounded-md object-cover"
            />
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
      </div>
    </transition>
  </div>
</template>

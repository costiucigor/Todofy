<script setup lang="ts">
import { computed } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import type { Picture } from "../backgrounds/catalog";

const props = defineProps<{
  current: Picture;
  next: Picture | null;
  fade: number;
}>();

const reducedMotion = usePreferredReducedMotion();

// Without motion the frames swap halfway through the fade instead of blending
const nextOpacity = computed(() =>
  reducedMotion.value === "reduce" ? (props.fade >= 0.5 ? 1 : 0) : props.fade);

const visible = computed(() => (props.next && nextOpacity.value >= 0.5 ? props.next : props.current));
</script>

<template>
  <div class="fixed inset-0 z-0 bg-black" aria-hidden="true">
    <div
        class="absolute inset-0 bg-cover bg-center"
        :style="{ backgroundImage: `url(${current.url})` }"
    />
    <div
        v-if="next"
        class="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
        :style="{ backgroundImage: `url(${next.url})`, opacity: nextOpacity }"
    />
  </div>
  <div
      v-if="visible.author"
      class="fixed bottom-3 right-4 z-20 text-xs text-white/60 hover:text-white transition-colors duration-200 [text-shadow:0_1px_6px_rgba(0,0,0,.5)]"
  >
    Photo:
    <a :href="visible.authorUrl" class="underline-offset-2 hover:underline">{{ visible.author }}</a>
    /
    <a :href="visible.photoUrl" class="underline-offset-2 hover:underline">Unsplash</a>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { quoteOfTheDay } from "../quotes/quotes";

const quote = ref(quoteOfTheDay(new Date()));

// The tab can stay open past midnight
const refresh = () => {
  quote.value = quoteOfTheDay(new Date());
};

let timer: ReturnType<typeof setInterval>;

onMounted(() => {
  timer = setInterval(refresh, 60_000);
  document.addEventListener("visibilitychange", refresh);
});

onUnmounted(() => {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", refresh);
});
</script>

<template>
  <!-- Soft scrim so the quote and photo credit stay readable over busy photos -->
  <div class="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-48 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true"/>
  <figure class="pointer-events-none fixed inset-x-0 bottom-8 z-10 mx-auto max-w-2xl px-8 text-center text-white [text-shadow:0_1px_10px_rgba(0,0,0,.45)]">
    <blockquote class="text-lg font-medium leading-snug">“{{ quote.text }}”</blockquote>
    <figcaption class="mt-1.5 text-sm opacity-90">{{ quote.author }}</figcaption>
  </figure>
</template>

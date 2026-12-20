<script setup lang="ts">
import { ref } from "vue";
import IconSearch from "~icons/ph/magnifying-glass";

const query = ref("");

// A new tab page should search in place instead of opening yet another tab
const search = () => {
  const text = query.value.trim();
  if (!text) {
    return;
  }
  window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
}
</script>

<template>
  <form role="search" class="glass-pill flex h-9 w-64 items-center gap-2 px-3 text-sm focus-within:ring-2 focus-within:ring-accent" @submit.prevent="search">
    <IconSearch class="flex-none text-secondary"/>
    <input
        v-model="query"
        type="search"
        class="min-w-0 flex-1 bg-transparent outline-none placeholder:text-secondary [&::-webkit-search-cancel-button]:hidden"
        placeholder="Search Google"
        aria-label="Search Google"
    />
  </form>
</template>

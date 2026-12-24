<script setup lang="ts">
import { computed } from "vue";
import { MAIL_PROVIDERS } from "../mail/providers";
import { useSettings } from "../settings/settings";

const { settings } = useSettings();
const providers = computed(() => settings.mail.map((id) => ({ id, ...MAIL_PROVIDERS[id] })));
</script>

<template>
  <nav v-if="providers.length" class="flex items-center gap-2" aria-label="Mail">
    <a
        v-for="provider in providers"
        :key="provider.id"
        :href="provider.url"
        class="glass-pill flex h-9 w-9 items-center justify-center"
        :style="provider.color ? { color: provider.color } : undefined"
        :title="provider.name"
        :aria-label="provider.name"
    >
      <!-- A fixed box: the Gmail logo is wider than tall and would grow to 1.6em -->
      <component :is="provider.icon" class="h-4 w-4"/>
    </a>
  </nav>
</template>

<script setup lang="ts">
import ExtensionComponent from './components/ExtensionComponent.vue'
import BackgroundLayer from "./components/BackgroundLayer.vue";
import SettingsPanel from "./components/SettingsPanel.vue";
import QuoteOfTheDay from "./components/QuoteOfTheDay.vue";
import { useSettings } from "./settings/settings";
import { useTimeOfDay } from "./composables/useTimeOfDay";
import { watchEffect } from "vue";

const { settings } = useSettings();
const { current, next, fade, theme } = useTimeOfDay(settings);

// On <html>, so the dragged task clone appended to <body> gets the theme too
watchEffect(() => {
  document.documentElement.className = `theme-${theme.value}`;
});
</script>

<template>
  <div class="min-h-screen">
    <BackgroundLayer :current="current" :next="next" :fade="fade"/>
    <div class="relative z-10">
      <div class="absolute left-6 top-6 z-30">
        <SettingsPanel/>
      </div>
      <extension-component/>
    </div>
    <QuoteOfTheDay/>
  </div>
</template>

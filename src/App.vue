<script setup lang="ts">
import ExtensionComponent from './components/ExtensionComponent.vue'
import BackgroundLayer from "./components/BackgroundLayer.vue";
import SettingsPanel from "./components/SettingsPanel.vue";
import { useSettings } from "./settings/settings";
import { useTimeOfDay } from "./composables/useTimeOfDay";

const { settings } = useSettings();
const { current, next, fade, theme } = useTimeOfDay(settings);
</script>

<template>
  <div class="min-h-screen" :class="`theme-${theme}`">
    <BackgroundLayer :current="current" :next="next" :fade="fade"/>
    <div class="relative z-10">
      <div class="absolute left-6 top-6 z-30">
        <SettingsPanel/>
      </div>
      <extension-component/>
    </div>
  </div>
</template>

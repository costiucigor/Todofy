<script setup lang="ts">
import {ref, onUnmounted} from "vue";

// Browser locale decides 12/24 h and the date format
const timeFormat = new Intl.DateTimeFormat(undefined, {hour: "numeric", minute: "2-digit"})
const dateFormat = new Intl.DateTimeFormat(undefined, {weekday: "long", month: "long", day: "numeric"})

const time = ref("")
const date = ref("")

const updateTime = () => {
  const now = new Date()
  time.value = timeFormat.format(now)
  date.value = dateFormat.format(now)
}

updateTime()
const timer = setInterval(updateTime, 1000)

onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="flex flex-col items-center text-white [text-shadow:0_1px_14px_rgba(0,0,0,.3)]">
    <div class="text-8xl font-semibold tracking-tight tabular-nums">{{ time }}</div>
    <div class="mt-1 text-xl font-medium opacity-90">{{ date }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import IconPause from "~icons/ph/pause-fill";
import IconPlay from "~icons/ph/play-fill";
import IconCheck from "~icons/ph/check-bold";
import IconStop from "~icons/ph/stop-fill";
import { formatRemaining, remainingMs, useFocus } from "../focus/focus";
import { findTask, setDone } from "../tasks/model";
import { useTasks } from "../tasks/useTasks";

const { session, pause, resume, stop, start } = useFocus();
const { data } = useTasks();

const now = ref(Date.now());
const timer = setInterval(() => now.value = Date.now(), 250);
onUnmounted(() => clearInterval(timer));

const task = computed(() => session.value ? findTask(data, session.value.taskId) : undefined);
const remaining = computed(() => session.value ? remainingMs(session.value, now.value) : 0);
const running = computed(() => session.value?.endsAt !== undefined);
const finished = computed(() => running.value && remaining.value === 0);

const complete = () => {
  if (task.value) {
    setDone(data, task.value, true);
  }
  stop();
};

const buttonClass = "glass-pill flex h-10 items-center gap-2 px-4 text-sm font-medium";
</script>

<template>
  <div class="flex flex-col items-center text-white [text-shadow:0_1px_14px_rgba(0,0,0,.3)]">
    <div class="text-sm font-medium uppercase tracking-widest opacity-80">{{ finished ? "Time's up" : "Focus" }}</div>
    <div class="text-8xl font-semibold tracking-tight tabular-nums">{{ formatRemaining(remaining) }}</div>
    <div class="mt-1 max-w-xl truncate text-xl font-medium opacity-90">{{ task?.description ?? "Task was removed" }}</div>
    <div class="mt-4 flex gap-2 [text-shadow:none]">
      <button v-if="finished" type="button" :class="buttonClass" @click="session && start(session.taskId, 5)">
        <IconPlay/> 5 more minutes
      </button>
      <button v-else-if="running" type="button" :class="buttonClass" @click="pause">
        <IconPause/> Pause
      </button>
      <button v-else type="button" :class="buttonClass" @click="resume">
        <IconPlay/> Resume
      </button>
      <button v-if="task && task.state === 'new'" type="button" :class="buttonClass" @click="complete">
        <IconCheck/> Done
      </button>
      <button type="button" :class="buttonClass" @click="stop">
        <IconStop/> Stop
      </button>
    </div>
  </div>
</template>

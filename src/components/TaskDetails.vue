<script setup lang="ts">
import { computed, ref } from "vue";
import uniqid from "uniqid";
import IconSquare from "~icons/ph/square";
import IconCheckSquare from "~icons/ph/check-square-fill";
import IconClose from "~icons/ph/x";
import IconBell from "~icons/ph/bell-simple";
import IconLink from "~icons/ph/link-simple";
import type { Subtask, Task } from "../types";

const props = defineProps<{ item: Task }>();
const emit = defineEmits<{ (event: "change", patch: Partial<Task>): void }>();

const newSubtask = ref("");
const subtasks = computed(() => props.item.subtasks ?? []);

const setSubtasks = (list: Subtask[]) => emit("change", { subtasks: list.length ? list : undefined });

const addSubtask = () => {
  const text = newSubtask.value.trim();
  if (text) {
    setSubtasks([...subtasks.value, { id: uniqid(), text, done: false }]);
    newSubtask.value = "";
  }
};

const toggleSubtask = (id: string) =>
  setSubtasks(subtasks.value.map((s) => s.id === id ? { ...s, done: !s.done } : s));

const removeSubtask = (id: string) => setSubtasks(subtasks.value.filter((s) => s.id !== id));

const saveNotes = (event: Event) => {
  const notes = (event.target as HTMLTextAreaElement).value.trim();
  if (notes !== (props.item.notes ?? "")) {
    emit("change", { notes: notes || undefined });
  }
};

// <input type="datetime-local"> works in local time without seconds
const pad = (n: number) => String(n).padStart(2, "0");
const reminderValue = computed(() => {
  if (!props.item.remindAt) {
    return "";
  }
  const d = new Date(props.item.remindAt);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

const setReminder = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  const time = value ? new Date(value).getTime() : NaN;
  emit("change", { remindAt: Number.isFinite(time) ? time : undefined });
};

const autoGrow = (event: Event) => {
  const area = event.target as HTMLTextAreaElement;
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight}px`;
};
</script>

<template>
  <div class="ml-7 mt-2 cursor-auto space-y-2 border-t border-separator pt-2" @pointerdown.stop>
    <textarea
        :value="item.notes ?? ''"
        rows="2"
        class="block w-full resize-none bg-transparent text-sm leading-5 outline-none placeholder:text-secondary"
        placeholder="Notes"
        aria-label="Notes"
        @input="autoGrow"
        @focus="autoGrow"
        @blur="saveNotes"
    />

    <ul v-if="subtasks.length" class="space-y-1">
      <li v-for="subtask in subtasks" :key="subtask.id" class="group/sub flex items-center gap-2">
        <button
            type="button"
            class="flex h-4 w-4 flex-none items-center justify-center"
            :class="subtask.done ? 'text-accent' : 'text-secondary'"
            :aria-label="subtask.done ? 'Mark subtask as not done' : 'Mark subtask as done'"
            @click="toggleSubtask(subtask.id)"
        >
          <IconCheckSquare v-if="subtask.done"/>
          <IconSquare v-else/>
        </button>
        <span class="min-w-0 flex-1 break-words" :class="{ 'text-secondary line-through': subtask.done }">{{ subtask.text }}</span>
        <button type="button" class="flex h-4 w-4 flex-none items-center justify-center text-secondary opacity-0 hover:text-[#ff453a] group-hover/sub:opacity-100 focus:opacity-100" aria-label="Delete subtask" @click="removeSubtask(subtask.id)">
          <IconClose/>
        </button>
      </li>
    </ul>
    <form @submit.prevent="addSubtask">
      <input
          v-model="newSubtask"
          class="w-full bg-transparent text-sm outline-none placeholder:text-secondary"
          placeholder="+ Subtask"
          aria-label="New subtask"
          autocomplete="off"
      />
    </form>

    <label class="flex items-center gap-2 text-xs text-secondary">
      <IconBell class="flex-none"/>
      <input
          type="datetime-local"
          :value="reminderValue"
          class="min-w-0 flex-1 bg-transparent text-primary outline-none"
          aria-label="Reminder"
          @change="setReminder"
      />
      <button v-if="item.remindAt" type="button" class="flex h-4 w-4 items-center justify-center hover:text-primary" aria-label="Remove reminder" @click="emit('change', { remindAt: undefined })">
        <IconClose/>
      </button>
    </label>

    <a v-if="item.url" :href="item.url" rel="noopener noreferrer" class="flex items-center gap-2 text-xs text-secondary hover:text-primary">
      <IconLink class="flex-none"/>
      <span class="truncate">{{ item.url }}</span>
    </a>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import IconSquare from "~icons/ph/square";
import IconCheckSquare from "~icons/ph/check-square-fill";
import IconClose from "~icons/ph/x";
import IconBell from "~icons/ph/bell-simple";
import IconLink from "~icons/ph/link-simple";
import IconNote from "~icons/ph/note";
import IconPlus from "~icons/ph/plus";
import type { Subtask, Task } from "../types";

const props = defineProps<{ item: Task }>();
const emit = defineEmits<{ (event: "change", patch: Partial<Task>): void }>();

const newSubtask = ref("");
const subtasks = computed(() => props.item.subtasks ?? []);

const setSubtasks = (list: Subtask[]) => emit("change", { subtasks: list.length ? list : undefined });

const addSubtask = () => {
  const text = newSubtask.value.trim();
  if (text) {
    setSubtasks([...subtasks.value, { id: crypto.randomUUID(), text, done: false }]);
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

const autoGrow = (event: Event) => {
  const area = event.target as HTMLTextAreaElement;
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight}px`;
};

// The native date field stays invisible: an empty one reads "dd.mm.yyyy, --:--"
const picker = ref<HTMLInputElement | null>(null);
const reminderFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const reminderText = computed(() => props.item.remindAt ? reminderFormat.format(props.item.remindAt) : "");

// <input type="datetime-local"> works in local time without seconds
const pad = (n: number) => String(n).padStart(2, "0");
const reminderValue = computed(() => {
  if (!props.item.remindAt) {
    return "";
  }
  const d = new Date(props.item.remindAt);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

const openPicker = () => {
  try {
    picker.value?.showPicker();
  } catch {
    picker.value?.focus();
  }
};

const setReminder = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  const time = value ? new Date(value).getTime() : NaN;
  emit("change", { remindAt: Number.isFinite(time) ? time : undefined });
};

const rowClass = "flex items-start gap-2 leading-5";
const iconClass = "flex h-5 w-4 flex-none items-center justify-center text-secondary";
</script>

<template>
  <div class="ml-7 mt-2 cursor-auto space-y-1.5 border-t border-separator pt-2" @pointerdown.stop>
    <label :class="rowClass">
      <span :class="iconClass"><IconNote/></span>
      <textarea
          :value="item.notes ?? ''"
          rows="1"
          class="block min-w-0 flex-1 resize-none bg-transparent leading-5 outline-none placeholder:text-secondary"
          placeholder="Add a note"
          aria-label="Notes"
          @input="autoGrow"
          @focus="autoGrow"
          @blur="saveNotes"
      />
    </label>

    <div v-for="subtask in subtasks" :key="subtask.id" class="group/sub" :class="rowClass">
      <button
          type="button"
          :class="[iconClass, { '!text-accent': subtask.done }]"
          :aria-label="subtask.done ? 'Mark subtask as not done' : 'Mark subtask as done'"
          @click="toggleSubtask(subtask.id)"
      >
        <IconCheckSquare v-if="subtask.done"/>
        <IconSquare v-else/>
      </button>
      <span class="min-w-0 flex-1 break-words" :class="{ 'text-secondary line-through': subtask.done }">{{ subtask.text }}</span>
      <button type="button" class="flex h-5 w-4 flex-none items-center justify-center text-secondary opacity-0 hover:text-[#ff453a] group-hover/sub:opacity-100 focus:opacity-100" aria-label="Delete subtask" @click="removeSubtask(subtask.id)">
        <IconClose/>
      </button>
    </div>
    <form :class="rowClass" @submit.prevent="addSubtask">
      <span :class="iconClass"><IconPlus/></span>
      <input
          v-model="newSubtask"
          class="min-w-0 flex-1 bg-transparent leading-5 outline-none placeholder:text-secondary"
          placeholder="Add a subtask"
          aria-label="New subtask"
          autocomplete="off"
      />
    </form>

    <div class="relative" :class="rowClass">
      <span :class="[iconClass, { '!text-accent': item.remindAt }]"><IconBell/></span>
      <button
          type="button"
          class="min-w-0 flex-1 text-left"
          :class="item.remindAt ? 'text-primary' : 'text-secondary hover:text-primary'"
          @click="openPicker"
      >
        {{ reminderText || "Add a reminder" }}
      </button>
      <button v-if="item.remindAt" type="button" class="flex h-5 w-4 flex-none items-center justify-center text-secondary hover:text-primary" aria-label="Remove reminder" @click="emit('change', { remindAt: undefined })">
        <IconClose/>
      </button>
      <input
          ref="picker"
          type="datetime-local"
          :value="reminderValue"
          tabindex="-1"
          aria-hidden="true"
          class="pointer-events-none absolute bottom-0 left-6 h-0 w-0 opacity-0"
          @change="setReminder"
      />
    </div>

    <a v-if="item.url" :href="item.url" rel="noopener noreferrer" class="text-secondary hover:text-primary" :class="rowClass">
      <span :class="iconClass"><IconLink/></span>
      <span class="min-w-0 flex-1 truncate">{{ item.url }}</span>
    </a>
  </div>
</template>

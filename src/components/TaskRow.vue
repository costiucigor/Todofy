<script setup lang="ts">
import { nextTick, ref } from "vue";
import IconCircle from "~icons/ph/circle";
import IconCheckCircle from "~icons/ph/check-circle-fill";
import IconPencil from "~icons/ph/pencil-simple";
import IconTrash from "~icons/ph/trash";
import type { Task } from "../types";

const props = defineProps<{ item: Task; dropped?: boolean }>();
const emit = defineEmits<{
  (event: "toggle"): void;
  (event: "save", description: string): void;
  (event: "delete"): void;
}>();

const editing = ref(false);
const draft = ref("");
const input = ref<HTMLInputElement | null>(null);

const startEdit = async () => {
  draft.value = props.item.description;
  editing.value = true;
  await nextTick();
  input.value?.focus();
  input.value?.select();
};

const save = () => {
  if (!editing.value) {
    return;
  }
  const description = draft.value.trim();
  if (description && description !== props.item.description) {
    emit("save", description);
  }
  editing.value = false;
};

const cancel = () => {
  editing.value = false;
};
</script>

<template>
  <div
      class="glass-row group flex min-h-[36px] cursor-grab select-none items-start gap-2 px-2.5 py-2 text-sm"
      :class="{ 'task-dropped': dropped }"
      :data-task-id="item.id"
  >
    <button
        type="button"
        class="mt-px flex h-5 w-5 flex-none items-center justify-center text-lg"
        :class="item.state === 'done' ? 'text-accent' : 'text-secondary'"
        :aria-label="item.state === 'done' ? 'Mark as not done' : 'Mark as done'"
        @click="emit('toggle')"
    >
      <IconCheckCircle v-if="item.state === 'done'"/>
      <IconCircle v-else/>
    </button>

    <input
        v-if="editing"
        ref="input"
        v-model="draft"
        class="min-w-0 flex-1 bg-transparent leading-5 outline-none"
        aria-label="Task"
        @keydown.enter.prevent="save"
        @keydown.esc.stop.prevent="cancel"
        @blur="save"
    />
    <span
        v-else
        class="min-w-0 flex-1 break-words leading-5 transition-colors duration-200"
        :class="{ 'text-secondary line-through': item.state === 'done' }"
        @dblclick="startEdit"
    >
      {{ item.description }}
    </span>

    <div
        v-if="!editing"
        class="flex flex-none gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
    >
      <button type="button" class="flex h-5 w-6 items-center justify-center rounded text-secondary hover:text-primary" aria-label="Edit task" @click="startEdit">
        <IconPencil/>
      </button>
      <button type="button" class="flex h-5 w-6 items-center justify-center rounded text-secondary hover:text-[#ff453a]" aria-label="Delete task" @click="emit('delete')">
        <IconTrash/>
      </button>
    </div>
  </div>
</template>

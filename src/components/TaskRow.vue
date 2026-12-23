<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import IconCircle from "~icons/ph/circle";
import IconCheckCircle from "~icons/ph/check-circle-fill";
import IconPencil from "~icons/ph/pencil-simple";
import IconTrash from "~icons/ph/trash";
import IconCaret from "~icons/ph/caret-down";
import IconTimer from "~icons/ph/timer";
import IconBell from "~icons/ph/bell-simple";
import IconNote from "~icons/ph/note";
import IconLink from "~icons/ph/link-simple";
import TaskDetails from "./TaskDetails.vue";
import { faviconUrl } from "../links/links";
import type { Task } from "../types";

const props = defineProps<{ item: Task; dropped?: boolean; now: Date }>();
const emit = defineEmits<{
  (event: "toggle"): void;
  (event: "save", description: string): void;
  (event: "change", patch: Partial<Task>): void;
  (event: "delete"): void;
  (event: "focus"): void;
}>();

const editing = ref(false);
const expanded = ref(false);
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

const subtaskProgress = computed(() => {
  const subtasks = props.item.subtasks ?? [];
  return subtasks.length ? `${subtasks.filter((s) => s.done).length}/${subtasks.length}` : "";
});

const reminderFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });
const reminder = computed(() => props.item.remindAt ? reminderFormat.format(props.item.remindAt) : "");
const overdue = computed(() => props.item.state === "new" && !!props.item.remindAt && props.item.remindAt <= props.now.getTime());

const host = computed(() => {
  try {
    return props.item.url ? new URL(props.item.url).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
});
const favicon = computed(() => props.item.url ? faviconUrl(props.item.url) : undefined);
</script>

<template>
  <div
      class="glass-row group cursor-grab select-none px-2.5 py-2 text-sm"
      :class="{ 'task-dropped': dropped }"
      :data-task-id="item.id"
  >
    <div class="flex min-h-[20px] items-start gap-2">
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
        <button v-if="item.state === 'new'" type="button" class="flex h-5 w-6 items-center justify-center rounded text-secondary hover:text-primary" aria-label="Focus on this task" title="Focus for 25 minutes" @click="emit('focus')">
          <IconTimer/>
        </button>
        <button type="button" class="flex h-5 w-6 items-center justify-center rounded text-secondary hover:text-primary" aria-label="Edit task" @click="startEdit">
          <IconPencil/>
        </button>
        <button type="button" class="flex h-5 w-6 items-center justify-center rounded text-secondary hover:text-[#ff453a]" aria-label="Delete task" @click="emit('delete')">
          <IconTrash/>
        </button>
      </div>
      <button
          type="button"
          class="flex h-5 w-5 flex-none items-center justify-center rounded text-secondary transition-transform duration-200 hover:text-primary"
          :class="{ 'rotate-180': expanded }"
          :aria-label="expanded ? 'Hide details' : 'Show details'"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
      >
        <IconCaret/>
      </button>
    </div>

    <!-- What the details hold, at a glance -->
    <div
        v-if="!expanded && (subtaskProgress || reminder || item.notes || item.url)"
        class="ml-7 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-secondary"
    >
      <span v-if="subtaskProgress" class="tabular-nums">☑ {{ subtaskProgress }}</span>
      <span v-if="reminder" class="flex items-center gap-1" :class="{ 'text-[#ff453a]': overdue }">
        <IconBell/>{{ reminder }}
      </span>
      <IconNote v-if="item.notes" aria-label="Has notes"/>
      <a v-if="item.url" :href="item.url" rel="noopener noreferrer" class="flex min-w-0 items-center gap-1 hover:text-primary" @pointerdown.stop>
        <img v-if="favicon" :src="favicon" alt="" class="h-3.5 w-3.5"/>
        <IconLink v-else/>
        <span class="truncate">{{ host }}</span>
      </a>
    </div>

    <TaskDetails v-if="expanded" :item="item" @change="(patch) => emit('change', patch)"/>
  </div>
</template>

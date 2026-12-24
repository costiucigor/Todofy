<script setup lang="ts">
import {computed, nextTick, reactive, ref, watch} from "vue";
import IconPlus from "~icons/ph/plus";
import IconCaret from "~icons/ph/caret-down";
import ClockComponent from "./ClockComponent.vue";
import FocusTimer from "./FocusTimer.vue";
import SearchComponent from "./SearchComponent.vue";
import LinksComponent from "./LinksComponent.vue";
import MailButtons from "./MailButtons.vue";
import TaskRow from "./TaskRow.vue";
import {vSmoothHeight} from "../directives/smoothHeight";
import {TEAR_DISTANCE, useJellyDrag} from "../composables/useJellyDrag";
import draggable from "vuedraggable";
import {useTasks} from "../tasks/useTasks";
import {answerOffer, createTask, doneSince, setDone, startOfDay, startOfWeek} from "../tasks/model";
import {useSettings} from "../settings/settings";
import {useFocus} from "../focus/focus";
import type {Column, ColumnName, Task} from "../types";

const {data, busy, deleted, now, offers, removeTask, undoRemove} = useTasks();
const {settings} = useSettings();
const focus = useFocus();

// Column name → whether its inline "New task" input is open
const adding = reactive<Record<string, boolean>>({});
const newTask = reactive<Record<string, string>>({});
const addInputs = ref<Record<string, HTMLInputElement | null>>({});

const openAdd = async (column: Column) => {
  adding[column.name] = true;
  await nextTick();
  addInputs.value[column.name]?.focus();
};

const addItem = (column: Column) => {
  const description = (newTask[column.name] ?? "").trim();
  if (!description) {
    return;
  }
  column.list.push(createTask(description));
  newTask[column.name] = "";
};

const closeAdd = (column: Column) => {
  newTask[column.name] = "";
  adding[column.name] = false;
};

const closeAddIfEmpty = (column: Column) => {
  if (!(newTask[column.name] ?? "").trim()) {
    closeAdd(column);
  }
};

const toggleItem = (item: Task) => {
  setDone(data, item, item.state !== "done");
};

// Fields set to undefined are removed, so storage holds no empty keys
const changeItem = (item: Task, patch: Partial<Task>) => {
  for (const [key, value] of Object.entries(patch) as [keyof Task, unknown][]) {
    if (value === undefined) {
      delete item[key];
    } else {
      (item as unknown as Record<string, unknown>)[key] = value;
    }
  }
};

// The undo toast stays for a few seconds after each delete
let undoTimer: ReturnType<typeof setTimeout>;
watch(deleted, (value) => {
  clearTimeout(undoTimer);
  if (value) {
    undoTimer = setTimeout(() => deleted.value = null, 6000);
  }
});

const collapsed = (name: ColumnName) => settings.collapsed.includes(name);
const toggleCollapsed = (name: ColumnName) => {
  settings.collapsed = collapsed(name)
      ? settings.collapsed.filter((n) => n !== name)
      : [...settings.collapsed, name];
};

const offer = computed(() => offers.value.find((o) => o.ids.length));
const offerText = computed(() => {
  const o = offer.value;
  if (!o) {
    return "";
  }
  const tasks = o.ids.length === 1 ? "1 open task" : `${o.ids.length} open tasks`;
  return `New ${o.period}: move ${tasks} from ${o.from} to ${o.to}?`;
});

const doneToday = computed(() => doneSince(data, startOfDay(now.value)));
const doneThisWeek = computed(() => doneSince(data, startOfWeek(now.value)));
const doneText = computed(() => doneToday.value
    ? `${doneToday.value} done today · ${doneThisWeek.value} this week`
    : `${doneThisWeek.value} done this week`);

// The task that was just dropped plays a short "repaint" animation
const droppedId = ref<string | null>(null);
let droppedTimer: ReturnType<typeof setTimeout>;

const flashDropped = (id: string) => {
  droppedId.value = id;
  clearTimeout(droppedTimer);
  droppedTimer = setTimeout(() => droppedId.value = null, 900);
};

const {onPointerDown, onStart, onEnd, isDragging} = useJellyDrag(flashDropped);

// Changes from other tabs wait until the task has landed
const startDrag = () => {
  busy.value = true;
  onStart();
};

const endDrag = async (event: Parameters<typeof onEnd>[0]) => {
  await onEnd(event);
  busy.value = false;
};

const onChange = (change: { added?: { element: Task }; moved?: { element: Task } }) => {
  const element = change.added?.element ?? change.moved?.element;
  // With the jelly animation the flash waits until the task has landed
  if (element && !isDragging()) {
    flashDropped(element.id);
  }
};

const openCount = (column: Column) => column.list.filter((item) => item.state !== "done").length;
</script>

<template>
  <div class="absolute right-6 top-6 z-30 flex items-center gap-3">
    <MailButtons/>
    <SearchComponent/>
    <LinksComponent/>
  </div>
  <div class="pt-28">
    <FocusTimer v-if="focus.session.value"/>
    <ClockComponent v-else/>
    <p v-if="doneThisWeek && !focus.session.value" class="glass mx-auto mt-3 w-fit rounded-full px-3 py-1 text-sm font-medium">
      {{ doneText }}
    </p>
  </div>

  <transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      leave-active-class="transition duration-200 ease-in"
      leave-to-class="opacity-0"
  >
    <div v-if="offer" class="glass mx-auto mt-8 flex w-fit max-w-[calc(100%-4rem)] items-center gap-3 py-2 pl-4 pr-2 text-sm">
      <span>{{ offerText }}</span>
      <button type="button" class="rounded-lg bg-accent px-3 py-1.5 font-medium text-white" @click="answerOffer(data, offer, true)">Move</button>
      <button type="button" class="rounded-lg px-3 py-1.5 text-secondary hover:bg-[var(--glass-row)] hover:text-primary" @click="answerOffer(data, offer, false)">Keep</button>
    </div>
  </transition>

  <!-- items-start: each column is as tall as its own tasks, not as the tallest one -->
  <div class="mx-auto grid max-w-6xl grid-cols-3 items-start gap-5 px-8 pb-16" :class="offer ? 'mt-6' : 'mt-14'">
    <section
        v-for="column of data.columns"
        :key="column.name"
        v-smooth-height
        class="glass p-3"
        @pointerdown="onPointerDown"
    >
      <div class="flex flex-col">
        <header class="flex items-baseline justify-between px-1" :class="{ 'mb-2': !collapsed(column.name) }">
          <button
              type="button"
              class="flex items-center gap-1.5 text-base font-semibold"
              :aria-expanded="!collapsed(column.name)"
              @click="toggleCollapsed(column.name)"
          >
            {{ column.name }}
            <IconCaret class="text-xs text-secondary transition-transform duration-200" :class="{ '-rotate-90': collapsed(column.name) }"/>
          </button>
          <span class="text-sm tabular-nums text-secondary">{{ openCount(column) || "" }}</span>
        </header>

        <template v-if="!collapsed(column.name)">
          <draggable
              v-model="column.list"
              group="items"
              item-key="id"
              :animation="200"
              ghost-class="drag-ghost"
              fallback-class="drag-fallback"
              :force-fallback="true"
              :fallback-on-body="true"
              :fallback-tolerance="TEAR_DISTANCE"
              :empty-insert-threshold="48"
              filter="input, textarea"
              :prevent-on-filter="false"
              @start="startDrag"
              @end="endDrag"
              @change="onChange"
              class="scroll-thin min-h-[4px] max-h-64 space-y-1.5 overflow-y-auto pr-0.5"
          >
            <template #item="{ element: item, index: listIndex }">
              <TaskRow
                  :item="item"
                  :now="now"
                  :dropped="droppedId === item.id"
                  @toggle="toggleItem(item)"
                  @save="(description) => item.description = description"
                  @change="(patch) => changeItem(item, patch)"
                  @delete="removeTask(column, listIndex)"
                  @focus="focus.start(item.id)"
              />
            </template>
          </draggable>

          <form v-if="adding[column.name]" class="mt-1.5" @submit.prevent="addItem(column)">
            <input
                :ref="(el) => addInputs[column.name] = el as HTMLInputElement | null"
                v-model="newTask[column.name]"
                class="glass-row w-full px-3 py-2 text-sm placeholder:text-secondary outline-none"
                placeholder="New task"
                aria-label="New task"
                autocomplete="off"
                @keydown.esc.stop.prevent="closeAdd(column)"
                @blur="closeAddIfEmpty(column)"
            />
          </form>
          <button
              v-else
              type="button"
              class="mt-1.5 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-secondary transition-colors duration-150 hover:bg-[var(--glass-row)] hover:text-primary"
              @click="openAdd(column)"
          >
            <IconPlus/>
            New task
          </button>
        </template>
      </div>
    </section>
  </div>

  <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0 translate-y-2"
  >
    <div v-if="deleted" class="glass fixed bottom-28 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 py-1.5 pl-4 pr-1.5 text-sm" role="status">
      <span class="max-w-xs truncate">Deleted “{{ deleted.task.description }}”</span>
      <button type="button" class="rounded-lg px-3 py-1.5 font-medium text-accent hover:bg-[var(--glass-row)]" @click="undoRemove">Undo</button>
    </div>
  </transition>
</template>

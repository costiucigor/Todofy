<script setup lang="ts">
import uniqid from "uniqid"
import {nextTick, reactive, ref, toRaw} from "vue";
import {watchDebounced} from "@vueuse/core";
import IconPlus from "~icons/ph/plus";
import ClockComponent from "./ClockComponent.vue";
import SearchComponent from "./SearchComponent.vue";
import LinksComponent from "./LinksComponent.vue";
import TaskRow from "./TaskRow.vue";
import {vSmoothHeight} from "../directives/smoothHeight";
import {TEAR_DISTANCE, useJellyDrag} from "../composables/useJellyDrag";
import draggable from "vuedraggable";
import {loadValue, saveValue} from "../utils/storage";
import type {Column, Task} from "../types";

// Tasks live in storage.local: storage.sync allows only 8 KB per item and 120 writes per minute
const STORAGE_KEY = "todofy-data";
const LEGACY_SYNC_KEY = "key";

const data = reactive<{ columns: Column[] }>({
  columns: [
    {
      name: "Today",
      list: []
    },
    {
      name: "Week",
      list: []
    },
    {
      name: "Month",
      list: []
    }
  ]
});

const loadData = async () => {
  const stored = await loadValue<{ columns: Column[] }>("local", STORAGE_KEY)
      ?? await loadValue<{ columns: Column[] }>("sync", LEGACY_SYNC_KEY);
  if (!stored?.columns) {
    return;
  }

  // Older versions saved `id: uniqid` (the function itself) and an `editing` flag
  data.columns = stored.columns.map((column) => ({
    ...column,
    list: column.list.map(({id, description, state}) => ({
      id: typeof id === "string" ? id : uniqid(),
      description,
      state: state === "done" ? "done" : "new",
    })),
  }));
};

loadData();

watchDebounced(data, () => {
  saveValue("local", STORAGE_KEY, JSON.parse(JSON.stringify(toRaw(data))));
}, {debounce: 500, maxWait: 2000, deep: true});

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
  column.list.push({
    id: uniqid(),
    description,
    state: "new"
  });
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
  item.state = item.state === "done" ? "new" : "done";
};

const deleteItem = (column: Column, listIndex: number) => {
  column.list.splice(listIndex, 1);
};

// The task that was just dropped plays a short "repaint" animation
const droppedId = ref<string | null>(null);
let droppedTimer: ReturnType<typeof setTimeout>;

const flashDropped = (id: string) => {
  droppedId.value = id;
  clearTimeout(droppedTimer);
  droppedTimer = setTimeout(() => droppedId.value = null, 900);
};

const {onPointerDown, onStart, onEnd, isDragging} = useJellyDrag(flashDropped);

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
    <SearchComponent/>
    <LinksComponent/>
  </div>
  <div class="pt-28">
    <ClockComponent/>
  </div>
  <!-- items-start: each column is as tall as its own tasks, not as the tallest one -->
  <div class="mx-auto mt-14 grid max-w-6xl grid-cols-3 items-start gap-5 px-8 pb-16">
    <section
        v-for="column of data.columns"
        :key="column.name"
        v-smooth-height
        class="glass p-3"
        @pointerdown="onPointerDown"
    >
      <div class="flex flex-col">
        <header class="mb-2 flex items-baseline justify-between px-1">
          <h2 class="text-base font-semibold">{{ column.name }}</h2>
          <span class="text-sm tabular-nums text-secondary">{{ openCount(column) || "" }}</span>
        </header>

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
            filter="input"
            :prevent-on-filter="false"
            @start="onStart"
            @end="onEnd"
            @change="onChange"
            class="scroll-thin min-h-[4px] max-h-64 space-y-1.5 overflow-y-auto pr-0.5"
        >
          <template #item="{ element: item, index: listIndex }">
            <TaskRow
                :item="item"
                :dropped="droppedId === item.id"
                @toggle="toggleItem(item)"
                @save="(description) => item.description = description"
                @delete="deleteItem(column, listIndex)"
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
      </div>
    </section>
  </div>
</template>

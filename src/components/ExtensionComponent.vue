<script setup lang="ts">
import uniqid from "uniqid"
import {reactive, ref, toRaw} from "vue";
import {watchDebounced} from "@vueuse/core";
import IconCheckboxBlankOutline from '~icons/mdi/checkbox-blank-outline';
import IconCheckboxMarked from '~icons/mdi/checkbox-marked';
import IconTrashCan from '~icons/mdi/trash-can';
import IconEdit from '~icons/mdi/edit';
import ClockComponent from "./ClockComponent.vue";
import SearchComponent from "./SearchComponent.vue";
import LinksComponent from "./LinksComponent.vue";
import draggable from "vuedraggable";
import {loadValue, saveValue} from "../utils/storage";

// Tasks live in storage.local: storage.sync allows only 8 KB per item and 120 writes per minute
const STORAGE_KEY = "todofy-data";
const LEGACY_SYNC_KEY = "key";

const drag = ref(false);

interface Task {
  id: string;
  description: string;
  state: "new" | "done";
  editing?: boolean;
}

interface Column {
  name: string;
  list: Task[];
}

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

const drafts = reactive<Record<string, string>>({});

const loadData = async () => {
  const stored = await loadValue<{ columns: Column[] }>("local", STORAGE_KEY)
      ?? await loadValue<{ columns: Column[] }>("sync", LEGACY_SYNC_KEY);
  if (!stored?.columns) {
    return;
  }

  // Older versions saved `id: uniqid` (the function itself), so ids were lost on serialization
  data.columns = stored.columns.map((column) => ({
    ...column,
    list: column.list.map((item) => ({
      ...item,
      id: typeof item.id === "string" ? item.id : uniqid(),
      editing: false,
    })),
  }));
};

loadData();

watchDebounced(data, () => {
  saveValue("local", STORAGE_KEY, JSON.parse(JSON.stringify(toRaw(data))));
}, {debounce: 500, maxWait: 2000, deep: true});

const addItem = (event: SubmitEvent, column: Column) => {
  const form = event.target as HTMLFormElement;
  const formData = new FormData(form);
  const description = (formData.get("description") as string).trim();
  if (!description) {
    return;
  }

  column.list.push({
    id: uniqid(),
    description,
    state: "new"
  });

  form.reset();
};

const startEdit = (item: Task) => {
  drafts[item.id] = item.description;
  item.editing = true;
};

const cancelEdit = (item: Task) => {
  delete drafts[item.id];
  item.editing = false;
};

const saveEdit = (item: Task) => {
  const description = drafts[item.id]?.trim();
  if (description) {
    item.description = description;
  }
  cancelEdit(item);
};

const deleteItem = (column: Column, listIndex: number) => {
  column.list.splice(listIndex, 1);
};
</script>

<template>
  <div class="mt-28">
    <ClockComponent/>
  </div>
  <div class="mt-12 mr-36 absolute top-0 right-0">
    <SearchComponent/>
  </div>
  <div class="mt-14 mr-14 absolute top-0 right-0">
    <LinksComponent/>
  </div>
  <div>
    <div class="flex flex-row justify-center space-x-5 pt-10">
      <div
          v-for="column of data.columns"
          :key="column.name"
          class="rounded-md mt-20 bg-slate-200/0 py-4 px-4 ga w-1/4 space-y-5">
        <div class="flex justify-center">
          <div class="mb-3 text-xl font-bold text-white">{{ column.name }}</div>
        </div>
        <draggable
            v-model="column.list"
            group="items"
            item-key="id"
            :animation="200"
            ghost-class="moving-card"
            class="space-y-4 max-h-44 overflow-y-scroll"
            :class="{
      'min-h-[40px] bg-slate-200/40 rounded-md py-3' : drag,
    }"
            @start="drag = true"
            @end="drag = false"
            style="overflow-y: auto;"
        >
          <template #item="{ element: item, index: listIndex }">
            <div
                class="group bg-slate-50 rounded-md py-2 px-3 shadow-md flex flex-row space-x-2 items-start relative bg-slate-50/80"
            >
              <template v-if="item.editing">
                <form
                    @submit.prevent="saveEdit(item)"
                    class="flex flex-col w-full"
                >
                  <input
                      type="text"
                      name="description"
                      v-model="drafts[item.id]"
                      class="w-full px-3 py-2 rounded-md mb-2"
                      autocomplete="on"
                      required
                  />
                  <div class="flex justify-between">
                    <button type="button"
                            @click="cancelEdit(item)"
                            class="bg-red-700 mb-4 rounded-md text-white text-l hover:bg-red-500 font-heavy w-20 transition duration-300 transform hover:-translate-y-1 hover:scale-110 leading-extra-loose"
                    >
                      Cancel
                    </button>
                    <button
                        class="bg-green-700 mb-4 rounded-md text-white text-l hover:bg-green-500 font-heavy w-20 transition duration-300 transform hover:-translate-y-1 hover:scale-110 leading-extra-loose">
                      Save
                    </button>
                  </div>
                </form>
              </template>
              <template v-else>
                <div
                    class="absolute hidden right-0 bottom-0 p-3 bg-slate-50/0 opacity-90 max-h-full space-x-3 flex-row group-hover:flex"
                >
                  <div>
                    <button @click="startEdit(item)">
                      <IconEdit
                          class="transition-all delay-150 transform hover:-translate-y-1 hover:scale-110 leading-extra-loose"/>
                    </button>
                    <button @click="deleteItem(column, listIndex)">
                      <IconTrashCan
                          class="transition-all delay-150 transform hover:-translate-y-1 hover:scale-110 leading-extra-loose text-red-700"/>
                    </button>
                  </div>
                </div>
                <button
                    class="mt-[2px]"
                    @click="item.state = item.state === 'done' ? 'new' : 'done'"
                >
                  <IconCheckboxBlankOutline v-if="item.state !== 'done'"/>
                  <IconCheckboxMarked v-else/>
                </button>
                <span
                    class="inline-block break-words min-w-0"
                    :class="{
              'line-through': item.state === 'done',
      }"
                >
         {{ item.description }}
      </span>
              </template>
            </div>
          </template>
        </draggable>
        <div class="pt-4">
          <form @submit.prevent="addItem($event, column)" class="flex flex-col justify-end">
            <input
                type="text"
                name="description"
                class="w-full px-3 py-2 rounded-md mb-2 bg-slate-50/30"
                autocomplete="off"
                required
            />
            <div class="flex justify-center">
              <button
                  class="bg-slate-500/30 mb-4 rounded-md text-white text-l font-slim hover:bg-slate-400 subpixel-antialiased w-20 transition
                duration-300 transform hover:-translate-y-1 hover:scale-110 leading-extra-loose">
                Add
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
  border-radius: 3px;
}

::-webkit-scrollbar-track {
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background-color: #888;
  border-radius: 3px;
}

.moving-card {
  @apply opacity-50 bg-gray-100 border border-blue-500 bg-slate-100 opacity-40;
}
</style>

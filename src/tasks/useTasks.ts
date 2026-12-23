import { computed, reactive, ref, watch } from "vue";
import { useDebounceFn } from "@vueuse/core";
import type { Column, Task, TaskData } from "../types";
import { useSettings } from "../settings/settings";
import { answerOffer, clearFinished, emptyData, moveOffers, normalizeData, type MoveOffer } from "./model";
import { loadTasks, onTasksStored, saveTasks } from "./store";

// The last delete, so it can be undone
interface Deleted {
  task: Task;
  column: Column;
  index: number;
}

// Everything but the timestamp, to tell real edits from copies that were just loaded
const snapshot = (data: TaskData) => JSON.stringify({ columns: data.columns, offered: data.offered, doneByDay: data.doneByDay });

const createTasks = () => {
  const { settings, ready: settingsReady } = useSettings();
  const data = reactive<TaskData>(emptyData());
  const loaded = ref(false);
  // False when the tasks no longer fit in storage.sync
  const syncOk = ref(true);
  // Set while a task is dragged: replacing the lists then would break the drag
  const busy = ref(false);
  const deleted = ref<Deleted | null>(null);
  const now = ref(new Date());

  let saved = snapshot(data);
  let reloadWanted = false;

  const apply = (next: TaskData) => {
    data.columns = next.columns;
    data.offered = next.offered;
    data.doneByDay = next.doneByDay;
    data.updatedAt = next.updatedAt;
    saved = snapshot(data);
  };

  const save = async () => {
    const current = snapshot(data);
    if (current === saved) {
      return;
    }
    saved = current;
    data.updatedAt = Date.now();
    syncOk.value = await saveTasks(JSON.parse(JSON.stringify(data)), settings.syncTasks);
  };
  const saveSoon = useDebounceFn(save, 300, { maxWait: 1500 });

  const reload = async () => {
    if (busy.value) {
      reloadWanted = true;
      return;
    }
    const next = await loadTasks(settings.syncTasks);
    // An unsaved edit here is newer than anything stored and is about to be written
    if (snapshot(data) === saved && next.updatedAt > data.updatedAt) {
      apply(next);
      tidy();
    }
  };

  // New day, week or month: clear finished tasks
  const tidy = () => {
    now.value = new Date();
    if (clearFinished(data, now.value)) {
      saveSoon();
    }
  };

  const offers = computed<MoveOffer[]>(() => loaded.value ? moveOffers(data, now.value) : []);

  // Periods with nothing to move are answered silently
  watch(offers, (list) => {
    for (const offer of list.filter((o) => !o.ids.length)) {
      answerOffer(data, offer, false);
    }
  });

  watch(busy, (value) => {
    if (!value && reloadWanted) {
      reloadWanted = false;
      reload();
    }
  });

  watch(settingsReady, async (ready) => {
    if (!ready) {
      return;
    }
    apply(await loadTasks(settings.syncTasks));
    loaded.value = true;
    tidy();

    watch(data, () => saveSoon(), { deep: true });
    watch(() => settings.syncTasks, async (sync) => {
      if (sync) {
        apply(await loadTasks(true));
      }
      syncOk.value = await saveTasks(JSON.parse(JSON.stringify(data)), sync);
    });
    onTasksStored(reload);
    setInterval(tidy, 60_000);
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && tidy());
  }, { immediate: true });

  const removeTask = (column: Column, index: number) => {
    const [task] = column.list.splice(index, 1);
    if (task) {
      deleted.value = { task, column, index };
    }
  };

  const undoRemove = () => {
    const last = deleted.value;
    if (!last) {
      return;
    }
    const column = data.columns.find((c) => c.name === last.column.name)!;
    column.list.splice(Math.min(last.index, column.list.length), 0, last.task);
    deleted.value = null;
  };

  // From an imported backup: it replaces every task
  const replaceAll = (stored: unknown) => {
    const next = normalizeData(stored);
    data.columns = next.columns;
    data.offered = next.offered;
    data.doneByDay = next.doneByDay;
  };

  return { data, loaded, syncOk, busy, deleted, now, offers, removeTask, undoRemove, replaceAll };
};

let tasks: ReturnType<typeof createTasks> | undefined;

// Shared by the board, the focus timer and the settings panel
export const useTasks = () => tasks ??= createTasks();

import type { Column, ColumnName, Subtask, Task, TaskData } from "../types";

export const COLUMN_NAMES: ColumnName[] = ["Today", "Week", "Month"];

// Completion history is kept a little longer than a month for the stats line
const HISTORY_DAYS = 40;

export const emptyData = (): TaskData => ({
  columns: COLUMN_NAMES.map((name) => ({ name, list: [] })),
  updatedAt: 0,
  offered: {},
  doneByDay: {},
});

const pad = (n: number) => String(n).padStart(2, "0");

export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

// Weeks start on Monday
export const startOfWeek = (date: Date) => {
  const day = startOfDay(date);
  day.setDate(day.getDate() - (day.getDay() + 6) % 7);
  return day;
};

export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export const weekKey = (date: Date) => dayKey(startOfWeek(date));

export const monthKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

const periodStart: Record<ColumnName, (date: Date) => Date> = {
  Today: startOfDay,
  Week: startOfWeek,
  Month: startOfMonth,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const toTime = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : undefined;

const normalizeSubtasks = (value: unknown): Subtask[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const subtasks = value.filter(isRecord).map((s) => ({
    id: typeof s.id === "string" ? s.id : crypto.randomUUID(),
    text: String(s.text ?? ""),
    done: s.done === true,
  }));
  return subtasks.length ? subtasks : undefined;
};

const normalizeTask = (value: Record<string, unknown>, now: number): Task => {
  const state = value.state === "done" ? "done" : "new";
  const task: Task = {
    // Older versions saved `id: uniqid` (the function itself) instead of a string
    id: typeof value.id === "string" ? value.id : crypto.randomUUID(),
    description: String(value.description ?? ""),
    state,
    createdAt: toTime(value.createdAt) ?? now,
  };
  if (state === "done") {
    task.doneAt = toTime(value.doneAt) ?? now;
  }
  if (typeof value.notes === "string" && value.notes) {
    task.notes = value.notes;
  }
  const subtasks = normalizeSubtasks(value.subtasks);
  if (subtasks) {
    task.subtasks = subtasks;
  }
  const remindAt = toTime(value.remindAt);
  if (remindAt) {
    task.remindAt = remindAt;
  }
  if (typeof value.url === "string" && /^https?:\/\//.test(value.url)) {
    task.url = value.url;
  }
  return task;
};

// Accepts anything read from storage or an imported file, including the old `{ columns }` shape
export const normalizeData = (stored: unknown, now = Date.now()): TaskData => {
  const data = emptyData();
  if (!isRecord(stored)) {
    return data;
  }

  const columns = Array.isArray(stored.columns) ? stored.columns.filter(isRecord) : [];
  const seen = new Set<string>();
  for (const column of data.columns) {
    const source = columns.find((c) => c.name === column.name);
    const list = Array.isArray(source?.list) ? source.list.filter(isRecord) : [];
    for (const raw of list) {
      const task = normalizeTask(raw, now);
      if (!seen.has(task.id)) {
        seen.add(task.id);
        column.list.push(task);
      }
    }
  }

  data.updatedAt = toTime(stored.updatedAt) ?? 0;
  if (isRecord(stored.offered)) {
    const { week, month } = stored.offered;
    data.offered = {
      ...(typeof week === "string" ? { week } : {}),
      ...(typeof month === "string" ? { month } : {}),
    };
  }
  if (isRecord(stored.doneByDay)) {
    for (const [day, count] of Object.entries(stored.doneByDay)) {
      if (typeof count === "number" && count > 0) {
        data.doneByDay[day] = count;
      }
    }
  }
  return data;
};

// Joins two copies that were edited apart (this device before sync, and the synced one): nothing is lost
export const mergeData = (a: TaskData, b: TaskData): TaskData => {
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  const merged = normalizeData(JSON.parse(JSON.stringify(newer)));
  const ids = new Set(merged.columns.flatMap((column) => column.list.map((task) => task.id)));
  for (const column of older.columns) {
    const target = merged.columns.find((c) => c.name === column.name)!;
    for (const task of column.list) {
      if (!ids.has(task.id)) {
        ids.add(task.id);
        target.list.push(JSON.parse(JSON.stringify(task)));
      }
    }
  }
  for (const [day, count] of Object.entries(older.doneByDay)) {
    merged.doneByDay[day] = Math.max(merged.doneByDay[day] ?? 0, count);
  }
  return merged;
};

export const createTask = (description: string, now = Date.now(), extra: Partial<Task> = {}): Task => ({
  id: crypto.randomUUID(),
  description,
  state: "new",
  createdAt: now,
  ...extra,
});

export const columnByName = (data: TaskData, name: ColumnName): Column =>
  data.columns.find((column) => column.name === name)!;

export const findTask = (data: TaskData, id: string): Task | undefined => {
  for (const column of data.columns) {
    const task = column.list.find((t) => t.id === id);
    if (task) {
      return task;
    }
  }
  return undefined;
};

export const setDone = (data: TaskData, task: Task, done: boolean, now = Date.now()) => {
  if (done === (task.state === "done")) {
    return;
  }
  if (done) {
    task.state = "done";
    task.doneAt = now;
    const day = dayKey(new Date(now));
    data.doneByDay[day] = (data.doneByDay[day] ?? 0) + 1;
  } else {
    // Unticking on the same day takes the completion back out of the stats
    const day = task.doneAt ? dayKey(new Date(task.doneAt)) : undefined;
    if (day && data.doneByDay[day]) {
      data.doneByDay[day] -= 1;
      if (!data.doneByDay[day]) {
        delete data.doneByDay[day];
      }
    }
    task.state = "new";
    delete task.doneAt;
  }
};

// Clears done tasks whose column's period (day, week, month) is over and old history. Returns whether anything changed
export const clearFinished = (data: TaskData, now = new Date()): boolean => {
  let changed = false;
  for (const column of data.columns) {
    const start = periodStart[column.name](now).getTime();
    const kept = column.list.filter((task) => task.state !== "done" || (task.doneAt ?? 0) >= start);
    if (kept.length !== column.list.length) {
      column.list = kept;
      changed = true;
    }
  }

  const oldest = startOfDay(now);
  oldest.setDate(oldest.getDate() - HISTORY_DAYS);
  const oldestKey = dayKey(oldest);
  for (const day of Object.keys(data.doneByDay)) {
    if (day < oldestKey) {
      delete data.doneByDay[day];
      changed = true;
    }
  }
  return changed;
};

export interface MoveOffer {
  period: "week" | "month";
  key: string;
  from: ColumnName;
  to: ColumnName;
  ids: string[];
}

// Open tasks left over from last week (→ Today) or last month (→ Week)
export const moveOffers = (data: TaskData, now = new Date()): MoveOffer[] => {
  const offers: MoveOffer[] = [];
  const candidates: [MoveOffer["period"], string, ColumnName, ColumnName, Date][] = [
    ["week", weekKey(now), "Week", "Today", startOfWeek(now)],
    ["month", monthKey(now), "Month", "Week", startOfMonth(now)],
  ];
  for (const [period, key, from, to, start] of candidates) {
    if (data.offered[period] === key) {
      continue;
    }
    const ids = columnByName(data, from).list
        .filter((task) => task.state === "new" && task.createdAt < start.getTime())
        .map((task) => task.id);
    offers.push({ period, key, from, to, ids });
  }
  return offers;
};

export const answerOffer = (data: TaskData, offer: MoveOffer, accept: boolean) => {
  data.offered[offer.period] = offer.key;
  if (!accept) {
    return;
  }
  const from = columnByName(data, offer.from);
  const to = columnByName(data, offer.to);
  const moving = from.list.filter((task) => offer.ids.includes(task.id));
  from.list = from.list.filter((task) => !offer.ids.includes(task.id));
  to.list.push(...moving);
};

export const openCount = (data: TaskData, name: ColumnName) =>
  columnByName(data, name).list.filter((task) => task.state !== "done").length;

export const doneSince = (data: TaskData, since: Date) => {
  const from = dayKey(since);
  return Object.entries(data.doneByDay).reduce((sum, [day, count]) => day >= from ? sum + count : sum, 0);
};

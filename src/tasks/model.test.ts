import { expect, test } from "vitest";
import {
  answerOffer, clearFinished, columnByName, createTask, doneSince, emptyData, mergeData, moveOffers, normalizeData,
  setDone, startOfWeek, weekKey,
} from "./model";
import { joinChunks, splitChunks } from "./store";

// Wednesday 23 December 2026, noon
const NOW = new Date(2026, 11, 23, 12);
const at = (...args: [number, number, number, number?]) => new Date(...args).getTime();

test("old saves get ids, timestamps and all three columns", () => {
  const data = normalizeData({
    columns: [{ name: "Week", list: [{ id: () => "x", description: "Old", state: "done", editing: true }] }],
  }, NOW.getTime());

  expect(data.columns.map((c) => c.name)).toEqual(["Today", "Week", "Month"]);
  const [task] = columnByName(data, "Week").list;
  expect(typeof task.id).toBe("string");
  expect(task).toMatchObject({ description: "Old", state: "done", createdAt: NOW.getTime(), doneAt: NOW.getTime() });
  expect(task).not.toHaveProperty("editing");
});

test("a task that appears twice is kept once", () => {
  const task = { id: "a", description: "Twice", state: "new" };
  const data = normalizeData({ columns: [{ name: "Today", list: [task] }, { name: "Week", list: [task] }] });
  expect(data.columns.flatMap((c) => c.list)).toHaveLength(1);
});

test("weeks start on Monday", () => {
  expect(startOfWeek(NOW)).toEqual(new Date(2026, 11, 21));
  expect(startOfWeek(new Date(2026, 11, 27, 23))).toEqual(new Date(2026, 11, 21));
  expect(weekKey(new Date(2026, 11, 28))).toBe("2026-12-28");
});

test("done tasks are cleared when their column's period is over", () => {
  const data = emptyData();
  const done = (description: string, doneAt: number) => ({ ...createTask(description, 0), state: "done" as const, doneAt });
  columnByName(data, "Today").list.push(done("yesterday", at(2026, 11, 22, 18)), done("this morning", at(2026, 11, 23, 8)));
  columnByName(data, "Week").list.push(done("last week", at(2026, 11, 20)), done("monday", at(2026, 11, 21, 9)));
  columnByName(data, "Month").list.push(done("november", at(2026, 10, 30)), done("december", at(2026, 11, 2)));
  columnByName(data, "Today").list.push(createTask("open", 0));

  expect(clearFinished(data, NOW)).toBe(true);
  expect(data.columns.map((c) => c.list.map((t) => t.description))).toEqual([
    ["this morning", "open"], ["monday"], ["december"],
  ]);
  expect(clearFinished(data, NOW)).toBe(false);
});

test("ticking off counts towards the stats and unticking takes it back", () => {
  const data = emptyData();
  const task = createTask("Write", 0);
  columnByName(data, "Today").list.push(task);

  setDone(data, task, true, NOW.getTime());
  expect(task.doneAt).toBe(NOW.getTime());
  expect(doneSince(data, startOfWeek(NOW))).toBe(1);

  setDone(data, task, false, NOW.getTime());
  expect(task).not.toHaveProperty("doneAt");
  expect(data.doneByDay).toEqual({});
});

test("old history is dropped", () => {
  const data = emptyData();
  data.doneByDay = { "2026-10-01": 3, "2026-12-20": 2 };
  clearFinished(data, NOW);
  expect(data.doneByDay).toEqual({ "2026-12-20": 2 });
});

test("open tasks from last week are offered for today, once per week", () => {
  const data = emptyData();
  const week = columnByName(data, "Week");
  week.list.push(createTask("from last week", at(2026, 11, 18)), createTask("from this week", at(2026, 11, 22)));

  const [offer, monthOffer] = moveOffers(data, NOW);
  expect(offer).toMatchObject({ period: "week", from: "Week", to: "Today", ids: [week.list[0].id] });
  expect(monthOffer.ids).toEqual([]);

  answerOffer(data, offer, true);
  expect(columnByName(data, "Today").list.map((t) => t.description)).toEqual(["from last week"]);
  expect(week.list.map((t) => t.description)).toEqual(["from this week"]);
  expect(moveOffers(data, NOW).map((o) => o.period)).toEqual(["month"]);
});

test("declining an offer moves nothing", () => {
  const data = emptyData();
  columnByName(data, "Month").list.push(createTask("from november", at(2026, 10, 20)));
  const offer = moveOffers(data, NOW).find((o) => o.period === "month")!;
  answerOffer(data, offer, false);
  expect(columnByName(data, "Month").list).toHaveLength(1);
  expect(moveOffers(data, NOW).some((o) => o.period === "month")).toBe(false);
});

test("merging keeps the newer copy's edits and the older copy's extra tasks", () => {
  const shared = createTask("Shared", 0);
  const a = emptyData();
  columnByName(a, "Today").list.push({ ...shared, description: "Shared, renamed" });
  a.updatedAt = 2;
  const b = emptyData();
  columnByName(b, "Today").list.push(shared);
  columnByName(b, "Month").list.push(createTask("Only on the other device", 0));
  b.doneByDay = { "2026-12-22": 4 };
  b.updatedAt = 1;

  const merged = mergeData(b, a);
  expect(merged.columns.map((c) => c.list.map((t) => t.description))).toEqual([
    ["Shared, renamed"], [], ["Only on the other device"],
  ]);
  expect(merged.doneByDay).toEqual({ "2026-12-22": 4 });
  expect(merged.updatedAt).toBe(2);
});

test("sync chunks round-trip and stay under 8 KB each even with three-byte characters", () => {
  const json = JSON.stringify({ text: "Задача ".repeat(3000) + "漢字".repeat(2000) });
  const items = splitChunks(json);
  expect(joinChunks(items)).toBe(json);
  for (const [key, value] of Object.entries(items)) {
    expect(new TextEncoder().encode(key + JSON.stringify(value)).length).toBeLessThan(8192);
  }
});

test("a missing chunk reads as nothing instead of broken data", () => {
  const items = splitChunks("x".repeat(5000));
  delete items["tasks:1"];
  expect(joinChunks(items)).toBeUndefined();
});

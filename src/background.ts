import { loadSettings } from "./settings/settings";
import { columnByName, createTask, findTask, openCount } from "./tasks/model";
import { loadTasks, onTasksStored, saveTasks } from "./tasks/store";
import { FOCUS_ALARM, FOCUS_KEY, type FocusSession } from "./focus/focus";
import type { TaskData } from "./types";

const MENU_ID = "add-to-todofy";
const REMIND_PREFIX = "remind:";

const load = async () => loadTasks((await loadSettings()).syncTasks);

// Open tasks for today on the toolbar icon
const updateBadge = async (data: TaskData) => {
  const count = openCount(data, "Today");
  await chrome.action.setBadgeBackgroundColor({ color: "#007aff" });
  await chrome.action.setBadgeText({ text: count ? String(count) : "" });
};

// One alarm per open task with a reminder still ahead
const updateReminders = async (data: TaskData) => {
  const now = Date.now();
  const wanted = new Map<string, number>();
  for (const column of data.columns) {
    for (const task of column.list) {
      if (task.state === "new" && task.remindAt && task.remindAt > now) {
        wanted.set(`${REMIND_PREFIX}${task.id}`, task.remindAt);
      }
    }
  }
  const alarms = await chrome.alarms.getAll();
  for (const alarm of alarms) {
    if (alarm.name.startsWith(REMIND_PREFIX) && wanted.get(alarm.name) !== alarm.scheduledTime) {
      await chrome.alarms.clear(alarm.name);
    }
  }
  const existing = new Set(alarms.filter((a) => wanted.get(a.name) === a.scheduledTime).map((a) => a.name));
  for (const [name, when] of wanted) {
    if (!existing.has(name)) {
      await chrome.alarms.create(name, { when });
    }
  }
};

const refresh = async () => {
  const data = await load();
  await Promise.all([updateBadge(data), updateReminders(data)]);
};

const notify = (id: string, message: string) =>
  chrome.notifications.create(id, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon-128.png"),
    title: "Todofy",
    message,
  });

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Add to Todofy",
    contexts: ["selection", "link", "page"],
  });
});

// Selected text, a link or the page itself becomes a task for today
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) {
    return;
  }
  const url = info.linkUrl ?? info.pageUrl ?? tab?.url;
  const description = (info.selectionText ?? (info.linkUrl ? info.linkUrl : tab?.title) ?? url ?? "").trim();
  if (!description) {
    return;
  }
  const settings = await loadSettings();
  const data = await loadTasks(settings.syncTasks);
  columnByName(data, "Today").list.push(
      createTask(description.slice(0, 500), Date.now(), url && /^https?:\/\//.test(url) ? { url } : {}),
  );
  data.updatedAt = Date.now();
  await saveTasks(data, settings.syncTasks);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === FOCUS_ALARM) {
    const { [FOCUS_KEY]: session } = await chrome.storage.local.get(FOCUS_KEY) as { [FOCUS_KEY]?: FocusSession };
    const task = session && findTask(await load(), session.taskId);
    await notify(FOCUS_ALARM, task ? `Focus session finished: ${task.description}` : "Focus session finished");
    return;
  }
  if (alarm.name.startsWith(REMIND_PREFIX)) {
    const task = findTask(await load(), alarm.name.slice(REMIND_PREFIX.length));
    if (task && task.state === "new") {
      await notify(alarm.name, task.description);
    }
  }
});

// The new tab page is Todofy
chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  chrome.tabs.create({});
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({});
});

onTasksStored(refresh);
chrome.runtime.onStartup.addListener(refresh);
refresh();

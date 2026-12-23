import { ref } from "vue";
import { hasChromeStorage, loadValue, saveValue } from "../utils/storage";

export const FOCUS_KEY = "focus";
export const FOCUS_ALARM = "focus";
export const FOCUS_MINUTES = 25;

// One focus session per device; either running towards `endsAt` or paused with `remaining` left
export interface FocusSession {
  taskId: string;
  endsAt?: number;
  remaining?: number;
}

export const remainingMs = (session: FocusSession, now: number) =>
  session.endsAt !== undefined ? Math.max(0, session.endsAt - now) : session.remaining ?? 0;

export const formatRemaining = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

const isSession = (value: unknown): value is FocusSession =>
  !!value && typeof value === "object" && typeof (value as FocusSession).taskId === "string";

const createFocus = () => {
  const session = ref<FocusSession | null>(null);

  // The service worker shows the "time is up" notification, even with every tab closed
  const store = (next: FocusSession | null) => {
    session.value = next;
    saveValue("local", FOCUS_KEY, next);
    if (hasChromeStorage() && chrome.alarms) {
      chrome.alarms.clear(FOCUS_ALARM);
      if (next?.endsAt) {
        chrome.alarms.create(FOCUS_ALARM, { when: next.endsAt });
      }
    }
  };

  loadValue<unknown>("local", FOCUS_KEY).then((stored) => {
    session.value = isSession(stored) ? stored : null;
  });

  if (hasChromeStorage()) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && FOCUS_KEY in changes) {
        const next = changes[FOCUS_KEY].newValue;
        session.value = isSession(next) ? next : null;
      }
    });
  }

  return {
    session,
    start: (taskId: string, minutes = FOCUS_MINUTES) => store({ taskId, endsAt: Date.now() + minutes * 60_000 }),
    pause: () => session.value?.endsAt && store({ taskId: session.value.taskId, remaining: remainingMs(session.value, Date.now()) }),
    resume: () => session.value && store({ taskId: session.value.taskId, endsAt: Date.now() + remainingMs(session.value, Date.now()) }),
    stop: () => store(null),
  };
};

let focus: ReturnType<typeof createFocus> | undefined;

export const useFocus = () => focus ??= createFocus();

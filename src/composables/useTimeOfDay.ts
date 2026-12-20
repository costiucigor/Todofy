import { computed, onMounted, onUnmounted, ref } from "vue";
import { frameFor, pictureById, STATIC_PICTURES, type Picture } from "../backgrounds/catalog";
import type { Settings } from "../settings/settings";
import { currentLocation } from "../time/location";
import { FADE_MINUTES, nextTransition, periodAt, themeFor, type Theme } from "../time/period";

// Dev only: `?now=2026-12-21T14:45:00Z` shifts the clock to check every period
const clockOffset = () => {
  if (!import.meta.env.DEV) {
    return 0;
  }
  const override = Date.parse(new URLSearchParams(location.search).get("now") ?? "");
  return Number.isNaN(override) ? 0 : override - Date.now();
};

export const useTimeOfDay = (settings: Settings) => {
  const offset = clockOffset();
  const location = currentLocation();
  const now = ref(new Date(Date.now() + offset));

  const tick = () => {
    now.value = new Date(Date.now() + offset);
  };

  const period = computed(() => periodAt(now.value, location));
  const transition = computed(() => (settings.auto ? nextTransition(now.value, location) : null));

  const current = computed<Picture>(() =>
    settings.auto
      ? frameFor(settings.set, period.value)
      : pictureById(settings.picture) ?? STATIC_PICTURES[0]);

  const next = computed<Picture | null>(() =>
    transition.value ? frameFor(settings.set, transition.value.period) : null);

  // 0 → only the current frame is visible, 1 → the next one fully covers it
  const fade = computed(() => {
    if (!transition.value) {
      return 0;
    }
    const minutesLeft = (transition.value.at.getTime() - now.value.getTime()) / 60_000;
    return Math.min(1, Math.max(0, 1 - minutesLeft / FADE_MINUTES));
  });

  const theme = computed<Theme>(() => {
    if (!settings.auto) {
      return settings.theme;
    }
    return themeFor(transition.value && fade.value >= 0.5 ? transition.value.period : period.value);
  });

  let timer: ReturnType<typeof setInterval>;
  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      tick();
    }
  };

  onMounted(() => {
    timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", onVisibility);
  });

  onUnmounted(() => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  });

  return { current, next, fade, theme };
};

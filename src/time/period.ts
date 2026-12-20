import { isAfterSolarNoon, sunElevation } from "./sun";
import type { GeoPoint } from "./location";

export type Period = "morning" | "day" | "sunset" | "dusk" | "night";
export type Theme = "light" | "dark";

export const PERIODS: Period[] = ["morning", "day", "sunset", "dusk", "night"];

// Minutes before a period boundary during which the next background fades in
export const FADE_MINUTES = 20;

export const periodAt = (date: Date, { lat, lon }: GeoPoint): Period => {
  const elevation = sunElevation(date, lat, lon);
  if (elevation < -6) return "night";
  if (elevation > 10) return "day";
  if (!isAfterSolarNoon(date, lon)) return "morning";
  return elevation >= 0 ? "sunset" : "dusk";
};

export const nextTransition = (
  date: Date,
  loc: GeoPoint,
  windowMinutes = FADE_MINUTES,
): { period: Period; at: Date } | null => {
  const current = periodAt(date, loc);
  const start = Math.floor(date.getTime() / 60_000) * 60_000;
  for (let minute = 1; minute <= windowMinutes; minute++) {
    const at = new Date(start + minute * 60_000);
    const period = periodAt(at, loc);
    if (period !== current) return { period, at };
  }
  return null;
};

export const themeFor = (period: Period): Theme =>
  period === "morning" || period === "day" ? "light" : "dark";

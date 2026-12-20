import { expect, test } from "vitest";
import { nextTransition, periodAt, themeFor, type Period } from "./period";

const CHI = { lat: 47.01, lon: 28.86 };

// Dec 21: sunrise ≈ 05:48, +10° ≈ 07:15 / 12:51, sunset ≈ 14:30, civil dusk ends ≈ 15:05 UTC
test.each<[string, Period]>([
  ["2026-12-21T04:00:00Z", "night"],
  ["2026-12-21T06:30:00Z", "morning"],
  ["2026-12-21T10:00:00Z", "day"],
  ["2026-12-21T13:30:00Z", "sunset"],
  ["2026-12-21T14:45:00Z", "dusk"],
  ["2026-12-21T20:00:00Z", "night"],
])("%s is %s", (iso, period) => {
  expect(periodAt(new Date(iso), CHI)).toBe(period);
});

test("transition inside window", () => {
  const transition = nextTransition(new Date("2026-12-21T12:40:00Z"), CHI, 20);
  expect(transition?.period).toBe("sunset");
  expect(Math.abs(transition!.at.getTime() - Date.parse("2026-12-21T12:51:00Z"))).toBeLessThan(3 * 60_000);
});

test("no transition mid-day", () => {
  expect(nextTransition(new Date("2026-12-21T10:00:00Z"), CHI)).toBeNull();
});

test("theme", () => {
  expect(themeFor("morning")).toBe("light");
  expect(themeFor("day")).toBe("light");
  expect(themeFor("sunset")).toBe("dark");
  expect(themeFor("dusk")).toBe("dark");
  expect(themeFor("night")).toBe("dark");
});

test("evening far west of UTC is not morning", () => {
  // Los Angeles, Dec 21 17:05 PST = 01:05 UTC next day, ~17 min after sunset
  const LA = { lat: 34.05, lon: -118.24 };
  expect(periodAt(new Date("2026-12-22T01:05:00Z"), LA)).toBe("dusk");
});

test("default window is the short fade", () => {
  expect(nextTransition(new Date("2026-12-21T12:40:00Z"), CHI)).toBeNull();
});

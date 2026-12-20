import { expect, test } from "vitest";
import { solarNoon, sunElevation } from "./sun";

const CHI = { lat: 47.01, lon: 28.86 };

test("summer solstice noon elevation", () => {
  const noon = solarNoon(new Date("2026-06-21T00:00:00Z"), CHI.lon);
  expect(sunElevation(noon, CHI.lat, CHI.lon)).toBeCloseTo(66.4, 0);
});

test("winter solstice noon elevation", () => {
  const noon = solarNoon(new Date("2026-12-21T00:00:00Z"), CHI.lon);
  expect(sunElevation(noon, CHI.lat, CHI.lon)).toBeCloseTo(19.6, 0);
});

test("solar noon includes equation of time", () => {
  // 12:00 UTC − 4 min × 28.86° − EoT (≈ +16.4 min on Nov 3)
  const noon = solarNoon(new Date("2026-11-03T00:00:00Z"), CHI.lon);
  expect(Math.abs(noon.getTime() - Date.parse("2026-11-03T09:48:10Z"))).toBeLessThan(2 * 60_000);
});

test("midnight is below -6°", () => {
  expect(sunElevation(new Date("2026-12-21T22:00:00Z"), CHI.lat, CHI.lon)).toBeLessThan(-6);
});

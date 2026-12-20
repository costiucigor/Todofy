import { expect, test } from "vitest";
import { approxLocation } from "./location";

test("known zone", () => {
  expect(approxLocation("Europe/Chisinau", 120)).toEqual({ lat: 47.01, lon: 28.86 });
});

test.each(["UTC", "Etc/GMT+5", "America/Boise"])("fallback for %s", (tz) => {
  expect(approxLocation(tz, -300)).toEqual({ lat: 45, lon: -75 });
});

import { expect, test } from "vitest";
import { DEFAULT_SETTINGS, migrateSettings } from "./settings";

test("new user", () => {
  expect(migrateSettings(undefined, undefined)).toEqual(DEFAULT_SETTINGS);
});

test.each([
  ["./forest_bg.jpg", "static/forest"],
  ["./japan_bg.jpg", "static/japan"],
  ["./mountain_bg.jpg", "static/mountain"],
  ["", "static/mountain"],
  ["src/assets/JMiyEP.jpg", "static/mountain"],
  ["https://example.com/x.jpg", "static/mountain"],
])("legacy picture %s", (legacy, picture) => {
  expect(migrateSettings(undefined, legacy)).toEqual({ ...DEFAULT_SETTINGS, auto: false, picture, theme: "light" });
});

test("stored settings win and are completed with defaults", () => {
  expect(migrateSettings({ auto: false, set: "hongkong" }, "./forest_bg.jpg"))
    .toEqual({ ...DEFAULT_SETTINGS, auto: false, set: "hongkong" });
});

test("invalid stored values are replaced", () => {
  expect(migrateSettings({ auto: "yes", set: "paris", picture: "nope", theme: "blue" }, undefined))
    .toEqual(DEFAULT_SETTINGS);
});

test("mail providers keep their list order and drop unknown ones", () => {
  expect(migrateSettings({ mail: ["outlook", "hotmail", "gmail"] }, undefined).mail).toEqual(["gmail", "outlook"]);
  expect(migrateSettings({ mail: [] }, undefined).mail).toEqual([]);
});

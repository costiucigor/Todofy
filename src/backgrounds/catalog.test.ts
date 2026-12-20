import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { PERIODS } from "../time/period";
import { BACKGROUND_SETS, allPictures, frameFor, pictureById, type SetId } from "./catalog";

test.each(Object.keys(BACKGROUND_SETS) as SetId[])("%s resolves every period", (set) => {
  for (const period of PERIODS) {
    expect(frameFor(set, period)).toBeDefined();
  }
});

test("every picture file exists", () => {
  for (const pic of allPictures()) {
    expect(existsSync(join("public", pic.url)), pic.url).toBe(true);
  }
});

test("hongkong dusk falls back to night", () => {
  expect(frameFor("hongkong", "dusk").id).toBe("hongkong/night");
});

test("every set frame has attribution", () => {
  for (const set of Object.values(BACKGROUND_SETS)) {
    for (const pic of Object.values(set.frames)) {
      expect(pic!.author && pic!.authorUrl && pic!.photoUrl).toBeTruthy();
    }
  }
});

test("pictureById", () => {
  expect(pictureById("static/forest")?.url).toBe("backgrounds/static/forest.webp");
  expect(pictureById("nope")).toBeUndefined();
});

import { expect, test } from "vitest";
import { cornerWeights, createQuad, quadSettled, rectCorners, stepQuad } from "./softQuad";

test("corners settle on their targets", () => {
  const quad = createQuad(rectCorners(0, 0, 100, 40));
  const targets = rectCorners(50, 20, 100, 40);
  for (let i = 0; i < 240; i++) stepQuad(quad, targets, 1 / 60, [300, 300, 300, 300], 12);
  expect(quadSettled(quad, targets)).toBe(true);
});

test("a softer corner lags behind a moving target, deforming the shape", () => {
  const quad = createQuad(rectCorners(0, 0, 100, 40));
  for (let frame = 1; frame <= 10; frame++) {
    stepQuad(quad, rectCorners(frame * 15, 0, 100, 40), 1 / 60, [900, 150, 150, 900], 12);
  }
  const width = quad.pos[1].x - quad.pos[0].x;
  expect(width).toBeLessThan(100);
});

test("an underdamped quad overshoots before resting (jelly wobble)", () => {
  const quad = createQuad(rectCorners(0, 0, 100, 40));
  const targets = rectCorners(30, 0, 100, 40);
  let max = 0;
  for (let i = 0; i < 300; i++) {
    stepQuad(quad, targets, 1 / 60, [260, 260, 260, 260], 6);
    max = Math.max(max, quad.pos[0].x);
  }
  expect(max).toBeGreaterThan(33);
  expect(quadSettled(quad, targets)).toBe(true);
});

test("corner weights favour the grabbed side", () => {
  const w = cornerWeights(rectCorners(0, 0, 270, 36), { x: 20, y: 18 }, 270, 36);
  expect(w[0]).toBeGreaterThan(w[1]);
  expect(w[3]).toBeGreaterThan(w[2]);
  expect(Math.max(...w)).toBeLessThanOrEqual(1);
  expect(Math.min(...w)).toBeGreaterThanOrEqual(0);
});

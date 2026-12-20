import { expect, test } from "vitest";
import { createSpring, isSettled, stepSpring } from "./spring";

const JELLY = { stiffness: 400, damping: 10 };

const run = (seconds: number, onStep: (value: number) => void, kick = 0) => {
  const spring = createSpring(0, kick);
  spring.target = kick ? 0 : 1;
  for (let t = 0; t < seconds; t += 1 / 60) {
    stepSpring(spring, 1 / 60, JELLY);
    onStep(spring.value);
  }
  return spring;
};

test("underdamped spring overshoots, then settles on target", () => {
  let max = 0;
  const spring = run(3, (v) => (max = Math.max(max, v)));
  expect(max).toBeGreaterThan(1.1);
  expect(isSettled(spring)).toBe(true);
  expect(spring.value).toBeCloseTo(1, 3);
});

test("a kicked spring swings both ways and comes to rest", () => {
  let min = 0;
  let max = 0;
  const spring = run(3, (v) => { min = Math.min(min, v); max = Math.max(max, v); }, 40);
  expect(max).toBeGreaterThan(0);
  expect(min).toBeLessThan(0);
  expect(isSettled(spring)).toBe(true);
});

test("a long frame does not blow up", () => {
  const spring = createSpring(0);
  spring.target = 1;
  stepSpring(spring, 0.5, JELLY);
  expect(Number.isFinite(spring.value)).toBe(true);
  expect(Math.abs(spring.value)).toBeLessThan(3);
});

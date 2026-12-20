import { expect, test } from "vitest";
import { applyMatrix3d, quadToMatrix3d, type Point } from "./homography";

const W = 270;
const H = 36;
const box: Point[] = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];

const expectCornersMapped = (quad: Point[]) => {
  const m = quadToMatrix3d(W, H, quad);
  box.forEach((corner, i) => {
    const p = applyMatrix3d(m, corner.x, corner.y);
    expect(p.x).toBeCloseTo(quad[i].x, 6);
    expect(p.y).toBeCloseTo(quad[i].y, 6);
  });
};

test("identity", () => {
  expect(quadToMatrix3d(W, H, box)).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
});

test("translated rectangle", () => {
  expectCornersMapped(box.map(({ x, y }) => ({ x: x + 300, y: y + 120 })));
});

test("each corner moved independently (jelly shape)", () => {
  expectCornersMapped([
    { x: 310, y: 118 },
    { x: 610, y: 104 },
    { x: 590, y: 168 },
    { x: 296, y: 150 },
  ]);
});

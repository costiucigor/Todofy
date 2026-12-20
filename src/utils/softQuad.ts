import type { Point } from "./homography";

/** Four corner masses (top-left, top-right, bottom-right, bottom-left), each on its own spring. */
export interface SoftQuad {
  pos: Point[];
  vel: Point[];
}

export const rectCorners = (x: number, y: number, width: number, height: number): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

export const createQuad = (corners: Point[]): SoftQuad => ({
  pos: corners.map((p) => ({ ...p })),
  vel: corners.map(() => ({ x: 0, y: 0 })),
});

// Semi-implicit Euler in small substeps; per-corner stiffness lets the held corner lead
export const stepQuad = (quad: SoftQuad, targets: Point[], dt: number, stiffness: number[], damping: number) => {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let s = 0; s < steps; s++) {
    quad.pos.forEach((p, i) => {
      const v = quad.vel[i];
      v.x += (-stiffness[i] * (p.x - targets[i].x) - damping * v.x) * h;
      v.y += (-stiffness[i] * (p.y - targets[i].y) - damping * v.y) * h;
      p.x += v.x * h;
      p.y += v.y * h;
    });
  }
};

export const quadSettled = (quad: SoftQuad, targets: Point[], epsilon = 0.05) =>
  quad.pos.every((p, i) =>
    Math.abs(p.x - targets[i].x) < epsilon && Math.abs(p.y - targets[i].y) < epsilon
    && Math.abs(quad.vel[i].x) < epsilon * 10 && Math.abs(quad.vel[i].y) < epsilon * 10);

/** 1 for the corner nearest to `point`, falling towards 0 for the farthest (wide boxes weigh x more). */
export const cornerWeights = (corners: Point[], point: Point, width: number, height: number): number[] =>
  corners.map((c) => {
    const distance = 0.8 * Math.abs(c.x - point.x) / width + 0.2 * Math.abs(c.y - point.y) / height;
    return Math.max(0, 1 - distance);
  });

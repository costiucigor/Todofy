export interface Point {
  x: number;
  y: number;
}

/**
 * CSS `matrix3d` values (column-major) that warp a `width × height` box with
 * `transform-origin: 0 0` onto any quadrilateral (corners: top-left, top-right,
 * bottom-right, bottom-left). Unlike scale/skew, each corner can move on its own.
 */
export const quadToMatrix3d = (width: number, height: number, quad: Point[]): number[] => {
  const [p0, p1, p2, p3] = quad;

  // Unit square → quad (Heckbert, "Fundamentals of Texture Mapping")
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;

  let g = 0;
  let h = 0;
  if (Math.abs(det) > 1e-9 && (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9)) {
    g = (dx3 * dy2 - dx2 * dy3) / det;
    h = (dx1 * dy3 - dx3 * dy1) / det;
  }

  const a = p1.x - p0.x + g * p1.x;
  const b = p3.x - p0.x + h * p3.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + h * p3.y;

  // Pre-scale pixels to the unit square
  return [
    a / width, d / width, 0, g / width,
    b / height, e / height, 0, h / height,
    0, 0, 1, 0,
    p0.x, p0.y, 0, 1,
  ];
};

export const applyMatrix3d = (m: number[], x: number, y: number): Point => {
  const w = m[3] * x + m[7] * y + m[15];
  return {
    x: (m[0] * x + m[4] * y + m[12]) / w,
    y: (m[1] * x + m[5] * y + m[13]) / w,
  };
};

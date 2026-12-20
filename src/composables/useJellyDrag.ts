import { nextTick, onUnmounted } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { quadToMatrix3d, type Point } from "../utils/homography";
import { cornerWeights, createQuad, quadSettled, rectCorners, stepQuad, type SoftQuad } from "../utils/softQuad";

// Pull distance at which the task tears out of its slot; matches `fallback-tolerance` on the list
export const TEAR_DISTANCE = 28;

// Corner springs relative to the card's rigid frame
const SOFT = { stiffness: 140, damping: 6 };
const RIGID = { stiffness: 2600, damping: 100 };
// How strongly the frame's acceleration throws the corners around
const INERTIA = 0.9;
// Deformation limits as a share of the card size, so corners never cross over
const MAX_DEFORM_X = 0.2;
const MAX_DEFORM_Y = 0.85;
// The frame flying into the drop slot
const LANDING = { stiffness: 520, damping: 40 };
const COLUMN = { stiffness: 300, damping: 5 };
// Distance to the drop slot at which the task starts to harden, and is fully solid
const SOLID_FROM = 200;
const SOLID_AT = 12;
// Pointer speed (px/s) above which the task stays fully soft, even right over a slot
const CALM_SPEED = 700;

type Phase = "idle" | "press" | "tear" | "drag" | "land" | "release";

interface SortableEvent {
  item: HTMLElement;
  from: HTMLElement;
  to: HTMLElement;
}

interface ColumnBody {
  el: HTMLElement;
  quad: SoftQuad;
  rest: Point[];
  width: number;
  height: number;
  // Set while the task is still stuck in this column and drags it along
  pull: { weights: number[]; amount: number } | null;
}

const ZERO: Point[] = [0, 1, 2, 3].map(() => ({ x: 0, y: 0 }));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const toMatrix = (width: number, height: number, quad: Point[]) =>
  `matrix3d(${quadToMatrix3d(width, height, quad).join(",")})`;

export const useJellyDrag = (onLanded: (taskId: string) => void) => {
  const reducedMotion = usePreferredReducedMotion();

  let phase: Phase = "idle";
  let frame = 0;
  let lastTime = 0;

  let row: HTMLElement | null = null;
  let overlay: HTMLElement | null = null;
  let width = 0;
  let height = 0;
  let origin: Point = { x: 0, y: 0 };
  let grab: Point = { x: 0, y: 0 };
  let down: Point = { x: 0, y: 0 };
  let pointer: Point = { x: 0, y: 0 };
  let pointerTime = 0;
  let speed = 0;
  let hardness = 0;
  let weights: number[] = [1, 1, 1, 1];

  // The card is a rigid frame (top-left corner) plus a soft offset for each corner
  let cardFrame: Point = { x: 0, y: 0 };
  let cardVelocity: Point = { x: 0, y: 0 };
  let offsets: SoftQuad | null = null;
  let landing: { el: HTMLElement; at: Point; startedAt: number } | null = null;

  const columns = new Map<HTMLElement, ColumnBody>();

  const columnBody = (el: HTMLElement): ColumnBody => {
    let column = columns.get(el);
    if (!column) {
      const box = el.getBoundingClientRect();
      const rest = rectCorners(0, 0, box.width, box.height);
      column = { el, quad: createQuad(rest), rest, width: box.width, height: box.height, pull: null };
      el.style.transformOrigin = "0 0";
      columns.set(el, column);
    }
    return column;
  };

  // Weights of a column's corners around a viewport point (the slot the task leaves or enters)
  const columnWeights = (column: ColumnBody, at: Point) => {
    const box = column.el.getBoundingClientRect();
    return cornerWeights(column.rest, { x: at.x - box.left, y: at.y - box.top }, column.width, column.height);
  };

  const kickColumn = (el: HTMLElement | null, at: Point, impulse: Point) => {
    if (!el) {
      return;
    }
    const column = columnBody(el);
    columnWeights(column, at).forEach((w, i) => {
      column.quad.vel[i].x += impulse.x * w;
      column.quad.vel[i].y += impulse.y * w;
    });
    start();
  };

  const cardCorners = () => {
    const pos = offsets!.pos;
    // Jelly keeps its volume: the end that stretches gets thinner, the one that squashes bulges
    const stretch = (pos[1].x + pos[2].x - pos[0].x - pos[3].x) / 2 / width;
    const thickness = 1 / (1 + stretch) - 1;
    return rectCorners(cardFrame.x, cardFrame.y, width, height).map((c, i) => {
      const fromMiddle = (i < 2 ? -1 : 1) * height / 2;
      return {
        x: c.x + pos[i].x,
        y: c.y + pos[i].y + fromMiddle * thickness * (1 - weights[i]),
      };
    });
  };

  // 0 → 1 as the task is brought slowly towards its slot (the placeholder Sortable moves around)
  const targetHardness = () => {
    if (phase !== "drag" || !row) {
      return 0;
    }
    const slot = row.getBoundingClientRect();
    const distance = Math.hypot(
      cardFrame.x + width / 2 - (slot.left + slot.width / 2),
      cardFrame.y + height / 2 - (slot.top + slot.height / 2),
    );
    const near = 1 - clamp01((distance - SOLID_AT) / (SOLID_FROM - SOLID_AT));
    const calm = 1 - clamp01(speed / CALM_SPEED);
    return near * near * calm;
  };

  // Moves the rigid frame for this phase and returns its acceleration
  const moveFrame = (dt: number): Point => {
    if (phase === "land" && landing) {
      const ax = -LANDING.stiffness * (cardFrame.x - landing.at.x) - LANDING.damping * cardVelocity.x;
      const ay = -LANDING.stiffness * (cardFrame.y - landing.at.y) - LANDING.damping * cardVelocity.y;
      cardVelocity = { x: cardVelocity.x + ax * dt, y: cardVelocity.y + ay * dt };
      cardFrame = { x: cardFrame.x + cardVelocity.x * dt, y: cardFrame.y + cardVelocity.y * dt };
      return { x: ax, y: ay };
    }

    const next = phase === "drag" ? { x: pointer.x - grab.x, y: pointer.y - grab.y } : origin;
    const velocity = { x: (next.x - cardFrame.x) / dt, y: (next.y - cardFrame.y) / dt };
    // Smooth the velocity first: raw pointer jitter would read as huge accelerations
    const smoothed = {
      x: cardVelocity.x + (velocity.x - cardVelocity.x) * 0.5,
      y: cardVelocity.y + (velocity.y - cardVelocity.y) * 0.5,
    };
    const acceleration = { x: (smoothed.x - cardVelocity.x) / dt, y: (smoothed.y - cardVelocity.y) / dt };
    cardVelocity = smoothed;
    cardFrame = next;
    return acceleration;
  };

  const offsetTargets = (): Point[] => {
    if (phase === "press" || phase === "tear") {
      // Still stuck in the slot: the held side follows the pointer, the far side resists
      const pull = { x: pointer.x - down.x, y: pointer.y - down.y };
      return weights.map((w) => ({ x: pull.x * (0.12 + 0.6 * w), y: pull.y * (0.12 + 0.6 * w) }));
    }
    return ZERO;
  };

  const stepCard = (dt: number) => {
    if (!offsets || !overlay) {
      return;
    }
    const acceleration = moveFrame(dt);

    // Inertia: when the frame speeds up or stops, the loosely held corners are thrown the other way
    if (phase === "drag" || phase === "land") {
      offsets.vel.forEach((v, i) => {
        // The corners next to the pointer are held; the farther away, the more they get thrown
        const looseness = INERTIA * Math.pow(1 - weights[i], 1.5) * (1 - hardness);
        v.x -= acceleration.x * looseness * dt;
        v.y -= acceleration.y * looseness * dt;
      });
    }

    const stiff = phase === "land" ? 0.6 : hardness;
    stepQuad(
      offsets,
      offsetTargets(),
      dt,
      // The held corners are stiffer, so the free ones trail behind and swing
      weights.map((w) => lerp(SOFT.stiffness * (0.35 + 0.65 * w), RIGID.stiffness, stiff)),
      lerp(SOFT.damping, RIGID.damping, stiff),
    );

    if (phase !== "tear" && phase !== "press") {
      offsets.pos.forEach((p) => {
        p.x = clamp(p.x, width * MAX_DEFORM_X);
        p.y = clamp(p.y, height * MAX_DEFORM_Y);
      });
    }
    overlay.style.transform = toMatrix(width, height, cardCorners());
  };

  const finishCard = () => {
    overlay?.remove();
    overlay = null;
    offsets = null;
    if (row) {
      row.style.visibility = "";
    }
    if (landing) {
      landing.el.style.visibility = "";
      if (landing.el.dataset.taskId) {
        onLanded(landing.el.dataset.taskId);
      }
    }
    row = null;
    landing = null;
    phase = "idle";
  };

  const tick = (time: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (time - lastTime) / 1000));
    lastTime = time;

    // The pointer stops sending events when it stops, so its speed fades out on its own
    speed *= Math.pow(0.05, dt);
    // Harden gradually instead of snapping between soft and solid
    hardness += (targetHardness() - hardness) * (1 - Math.exp(-dt * 5));

    stepCard(dt);

    if (offsets && phase === "land" && landing) {
      const arrived = Math.hypot(cardFrame.x - landing.at.x, cardFrame.y - landing.at.y) < 0.5
        && quadSettled(offsets, ZERO, 0.3);
      if (arrived || time - landing.startedAt > 700) {
        finishCard();
      }
    } else if (offsets && phase === "release" && quadSettled(offsets, ZERO, 0.1)) {
      finishCard();
    }

    for (const column of columns.values()) {
      // Columns animate their height while they shake, so follow their current size
      const grownBy = { x: column.el.offsetWidth - column.width, y: column.el.offsetHeight - column.height };
      if (grownBy.x || grownBy.y) {
        column.width += grownBy.x;
        column.height += grownBy.y;
        column.rest = rectCorners(0, 0, column.width, column.height);
        // Move the right/bottom corners with the new size, keeping their wobble
        column.quad.pos.forEach((p, i) => {
          p.x += i === 1 || i === 2 ? grownBy.x : 0;
          p.y += i >= 2 ? grownBy.y : 0;
        });
      }
      const { pull } = column;
      const targets = pull
        ? column.rest.map((c, i) => ({
          x: c.x + (pointer.x - down.x) * pull.amount * pull.weights[i],
          y: c.y + (pointer.y - down.y) * pull.amount * pull.weights[i],
        }))
        : column.rest;
      stepQuad(column.quad, targets, dt, column.rest.map(() => COLUMN.stiffness), COLUMN.damping);

      if (!pull && quadSettled(column.quad, targets, 0.02)) {
        column.el.style.transform = "";
        column.el.style.transformOrigin = "";
        columns.delete(column.el);
      } else {
        column.el.style.transform = toMatrix(column.width, column.height, column.quad.pos);
      }
    }

    frame = phase !== "idle" || columns.size ? requestAnimationFrame(tick) : 0;
  };

  const start = () => {
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const createOverlay = () => {
    if (!row) {
      return;
    }
    overlay = row.cloneNode(true) as HTMLElement;
    overlay.classList.remove("task-dropped", "drag-ghost", "sortable-chosen");
    overlay.classList.add("drag-overlay");
    overlay.removeAttribute("data-task-id");
    Object.assign(overlay.style, {
      position: "fixed",
      left: "0",
      top: "0",
      margin: "0",
      width: `${width}px`,
      height: `${height}px`,
      transformOrigin: "0 0",
      transform: toMatrix(width, height, rectCorners(origin.x, origin.y, width, height)),
    });
    document.body.appendChild(overlay);
    // The real row keeps its place in the list while the overlay is drawn on top
    row.style.visibility = "hidden";
    cardFrame = { ...origin };
    cardVelocity = { x: 0, y: 0 };
    offsets = createQuad(ZERO);
  };

  const onPointerMove = (event: PointerEvent) => {
    const now = performance.now();
    if (pointerTime) {
      const instant = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) / (Math.max(8, now - pointerTime) / 1000);
      speed += (instant - speed) * 0.3;
    }
    pointerTime = now;
    pointer = { x: event.clientX, y: event.clientY };

    if (phase === "press" && Math.hypot(pointer.x - down.x, pointer.y - down.y) > 2) {
      phase = "tear";
      createOverlay();
      const el = row?.closest<HTMLElement>("section");
      if (el) {
        const column = columnBody(el);
        column.pull = { weights: columnWeights(column, down), amount: 0.08 };
      }
      start();
    }
  };

  const stopTracking = () => {
    window.removeEventListener("pointermove", onPointerMove, true);
    window.removeEventListener("pointerup", onPointerUp, true);
  };

  // Let go before tearing out: the task snaps back into its slot and wobbles
  const onPointerUp = () => {
    stopTracking();
    for (const column of columns.values()) {
      column.pull = null;
    }
    if (phase === "tear") {
      phase = "release";
      start();
    } else if (phase === "press") {
      phase = "idle";
      row = null;
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    const target = event.target as HTMLElement;
    const pressed = target.closest<HTMLElement>("[data-task-id]");
    if (reducedMotion.value === "reduce" || event.button !== 0 || !pressed || target.closest("input") || phase !== "idle") {
      return;
    }
    row = pressed;
    const box = row.getBoundingClientRect();
    width = box.width;
    height = box.height;
    origin = { x: box.left, y: box.top };
    down = pointer = { x: event.clientX, y: event.clientY };
    grab = { x: down.x - box.left, y: down.y - box.top };
    weights = cornerWeights(rectCorners(0, 0, width, height), grab, width, height);
    pointerTime = 0;
    speed = 0;
    hardness = 0;
    phase = "press";
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
  };

  // Sortable starts the drag once the pull passes TEAR_DISTANCE: the task tears out
  const onStart = () => {
    if (phase !== "tear" || !row || !offsets) {
      return;
    }
    // Re-anchor the frame on the pointer, keeping the stretched shape: it then snaps together
    const corners = cardCorners();
    cardFrame = { x: pointer.x - grab.x, y: pointer.y - grab.y };
    rectCorners(cardFrame.x, cardFrame.y, width, height).forEach((c, i) => {
      offsets!.pos[i] = { x: corners[i].x - c.x, y: corners[i].y - c.y };
    });
    cardVelocity = { x: 0, y: 0 };
    phase = "drag";
    row.style.visibility = "";
    document.body.classList.add("jelly-dragging");

    const pullX = pointer.x - down.x;
    const pullY = pointer.y - down.y;
    const length = Math.hypot(pullX, pullY) || 1;
    for (const column of columns.values()) {
      if (column.pull) {
        // Recoil: the column snaps back the other way and keeps shaking
        column.pull.weights.forEach((w, i) => {
          column.quad.vel[i].x -= (pullX / length) * 160 * w;
          column.quad.vel[i].y -= (pullY / length) * 160 * w;
        });
        column.pull = null;
      }
    }
  };

  const onEnd = async (event: SortableEvent) => {
    stopTracking();
    document.body.classList.remove("jelly-dragging");
    if (phase !== "drag" || !offsets) {
      return;
    }

    const id = event.item.dataset.taskId;
    const velocity = { ...cardVelocity };
    await nextTick();
    const slot = id ? document.querySelector<HTMLElement>(`[data-task-id="${CSS.escape(id)}"]`) : null;
    if (!slot) {
      finishCard();
      return;
    }

    const box = slot.getBoundingClientRect();
    slot.style.visibility = "hidden";
    landing = { el: slot, at: { x: box.left, y: box.top }, startedAt: performance.now() };
    phase = "land";
    // The receiving column gives a little under the landing task
    kickColumn(slot.closest<HTMLElement>("section"), { x: box.left + box.width / 2, y: box.top + box.height / 2 }, {
      x: clamp(velocity.x * 0.08, 120),
      y: clamp(velocity.y * 0.08, 120) + 70,
    });
    start();
  };

  // While true, the landing animation reports the drop through `onLanded`
  const isDragging = () => phase === "drag";

  onUnmounted(() => {
    stopTracking();
    cancelAnimationFrame(frame);
    finishCard();
    for (const column of columns.values()) {
      column.el.style.transform = "";
    }
    columns.clear();
    document.body.classList.remove("jelly-dragging");
  });

  return { onPointerDown, onStart, onEnd, isDragging };
};

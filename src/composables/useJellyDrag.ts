import { onUnmounted } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { createSpring, isSettled, stepSpring, type Spring } from "../utils/spring";

// Carried card: soft and bouncy. Column: looser, so it sways a few times before resting
const JELLY = { stiffness: 380, damping: 13 };
const SWAY = { stiffness: 220, damping: 6 };

const MAX_TILT = 10;
const MAX_STRETCH = 0.1;

interface SortableEvent {
  item: HTMLElement;
  from: HTMLElement;
  to: HTMLElement;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export const useJellyDrag = () => {
  const reducedMotion = usePreferredReducedMotion();

  let frame = 0;
  let ghost: HTMLElement | null = null;
  let last = { x: 0, y: 0, time: 0 };
  let velocity = { x: 0, y: 0 };
  const tilt = createSpring(0);
  const stretchX = createSpring(1);
  const stretchY = createSpring(1);
  const lift = createSpring(1);

  const onPointerMove = (event: PointerEvent) => {
    const now = performance.now();
    if (last.time) {
      const dt = Math.max(8, now - last.time) / 1000;
      // Smooth the raw speed so one jittery event does not jerk the card
      velocity.x += ((event.clientX - last.x) / dt - velocity.x) * 0.35;
      velocity.y += ((event.clientY - last.y) / dt - velocity.y) * 0.35;
    }
    last = { x: event.clientX, y: event.clientY, time: now };
  };

  const animateGhost = (previous: number) => (time: number) => {
    const dt = Math.min(0.05, (time - previous) / 1000);
    // Sortable creates the floating clone only after the pointer starts moving
    ghost ??= document.querySelector<HTMLElement>(".drag-fallback");

    // The pointer stops sending events when it stops, so let the speed fade out
    velocity.x *= Math.pow(0.02, dt);
    velocity.y *= Math.pow(0.02, dt);

    const speed = Math.hypot(velocity.x, velocity.y);
    const stretch = Math.min(speed * 0.00012, MAX_STRETCH);
    const alongX = speed ? Math.abs(velocity.x) / speed : 0;
    const alongY = speed ? Math.abs(velocity.y) / speed : 0;

    // The card hangs from the grab point: moving right swings its body to the left
    tilt.target = clamp(velocity.x * 0.008, MAX_TILT);
    stretchX.target = 1 + stretch * (alongX - alongY * 0.5);
    stretchY.target = 1 + stretch * (alongY - alongX * 0.5);

    for (const spring of [tilt, stretchX, stretchY, lift]) {
      stepSpring(spring, dt, JELLY);
    }

    if (ghost) {
      ghost.style.rotate = `${tilt.value}deg`;
      ghost.style.scale = `${stretchX.value * lift.value} ${stretchY.value * lift.value}`;
    }
    frame = requestAnimationFrame(animateGhost(time));
  };

  const swaying = new WeakMap<HTMLElement, { angle: Spring; drop: Spring; frame: number }>();

  const sway = (column: HTMLElement | null, strength: number) => {
    if (!column || reducedMotion.value === "reduce") {
      return;
    }
    cancelAnimationFrame(swaying.get(column)?.frame ?? 0);

    const state = { angle: createSpring(0, 26 * strength), drop: createSpring(0, 110 * Math.abs(strength)), frame: 0 };
    swaying.set(column, state);

    const step = (previous: number) => (time: number) => {
      const dt = Math.min(0.05, (time - previous) / 1000);
      stepSpring(state.angle, dt, SWAY);
      stepSpring(state.drop, dt, SWAY);
      column.style.rotate = `${state.angle.value}deg`;
      column.style.translate = `0 ${state.drop.value}px`;

      if (isSettled(state.angle, 0.01) && isSettled(state.drop, 0.05)) {
        column.style.rotate = "";
        column.style.translate = "";
        swaying.delete(column);
        return;
      }
      state.frame = requestAnimationFrame(step(time));
    };
    state.frame = requestAnimationFrame(step(performance.now()));
  };

  // Swing direction depends on which side of the column the task left from
  const swayDirection = (column: HTMLElement, item: HTMLElement) => {
    const columnBox = column.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    return itemBox.left + itemBox.width / 2 < columnBox.left + columnBox.width / 2 ? -1 : 1;
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", onPointerMove, true);
    ghost = null;
  };

  const onStart = (event: SortableEvent) => {
    if (reducedMotion.value === "reduce") {
      return;
    }
    stop();
    last = { x: 0, y: 0, time: 0 };
    velocity = { x: 0, y: 0 };
    Object.assign(tilt, createSpring(0));
    Object.assign(stretchX, createSpring(1));
    Object.assign(stretchY, createSpring(1));
    // Pick-up "pop": the card lifts a little above the board
    Object.assign(lift, { value: 1, velocity: 2.5, target: 1.04 });

    window.addEventListener("pointermove", onPointerMove, true);
    frame = requestAnimationFrame(animateGhost(performance.now()));

    const column = event.from.closest<HTMLElement>("section");
    if (column) {
      sway(column, swayDirection(column, event.item));
    }
  };

  const onEnd = (event: SortableEvent) => {
    stop();
    if (event.to !== event.from) {
      const column = event.to.closest<HTMLElement>("section");
      if (column) {
        sway(column, 0.6 * swayDirection(column, event.item));
      }
    }
  };

  onUnmounted(stop);

  return { onStart, onEnd };
};

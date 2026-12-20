import type { Directive } from "vue";

const observers = new WeakMap<HTMLElement, ResizeObserver>();

/**
 * Animates an element's height to fit its first child. CSS cannot transition `height: auto`,
 * so the content is observed and the outer height is set explicitly (the transition lives in CSS).
 */
export const vSmoothHeight: Directive<HTMLElement> = {
  mounted(el) {
    const content = el.firstElementChild as HTMLElement | null;
    if (!content) {
      return;
    }
    const style = getComputedStyle(el);
    const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
      + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);

    const fit = () => {
      el.style.height = `${content.offsetHeight + chrome}px`;
    };

    // The first size is applied without animating
    fit();
    requestAnimationFrame(() => el.classList.add("smooth-height"));

    const observer = new ResizeObserver(fit);
    observer.observe(content);
    observers.set(el, observer);
  },
  unmounted(el) {
    observers.get(el)?.disconnect();
    observers.delete(el);
  },
};

import type { BulbType, Layout, LightOptions } from "./lightsTypes";
import { sequenceLevel } from "./lightsSequences";
import { createLayout } from "./lightsLayout";
import { getOptimizedC9 } from "./lightsSprites";
import { startLightsInterface } from "./lightsInterface";

export function startLights(
  doc: Document,
  type: BulbType,
  brightness: number,
  options: LightOptions,
): () => void {
  if (type !== "c9") {
    return mountLights(doc, type, brightness, options);
  }

  if (!doc.defaultView || !doc.body) {
    return () => {};
  }

  let cancelled = false;
  let cleanup: (() => void) | null = null;

  const original = createLayout(type, options.style, options.palette);

  getOptimizedC9(doc, original)
    .then((layout) => {
      if (cancelled) return;

      cleanup = mountLights(doc, type, brightness, options, layout);
    })
    .catch((error) => {
      if (cancelled) return;

      console.warn("[DeckScapes] C9 sprite optimization failed", error);

      // Retain the original renderer as a fallback.
      cleanup = mountLights(doc, type, brightness, options, original);
    });

  return () => {
    cancelled = true;
    cleanup?.();
  };
}

function mountLights(
  doc: Document,
  type: BulbType,
  brightness: number,
  options: LightOptions,
  preparedLayout?: Layout,
): () => void {
  const view = doc.defaultView;
  if (!view || !doc.body) return () => {};
  const win = view;

  const { style, palette, sequence, speed } = options;

  const power = Math.max(0.1, Math.min(1, brightness / 100));
  const layout = preparedLayout ?? createLayout(type, style, palette);
  const overlay = doc.createElement("div");

  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("data-deckscapes-lights", "");

  Object.assign(overlay.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100%",
    aspectRatio: "720 / 112",
    pointerEvents: "none",
    zIndex: "4999",
    overflow: "hidden",
    contain: "layout paint style",
  });

  overlay.innerHTML = layout.markup;

  const nodes = Array.from(overlay.querySelectorAll<SVGElement>("[data-emission]"));

  nodes.forEach((node) => {
    node.setAttribute("opacity", String(power));
  });

  const stopInterface = startLightsInterface(doc, overlay);

  // Steady illumination has no active timer.
  if (sequence === "steady") {
    return () => {
      stopInterface();
      overlay.remove();
    };
  }

  // Animated sequences update only cached illumination.
  const start = win.performance.now();
  let stopped = false;
  let frame = 0;
  let last = -Infinity;

  const previous = new Float32Array(nodes.length);
  previous.fill(-1);

  function tick(now: number) {
    if (stopped) return;

    // Cap illumination updates at about 30 fps.
    if (now - last >= 32) {
      last = now;
      const t = ((now - start) / 1000) * (speed === "fast" ? 1.7 : 1);

      nodes.forEach((node, i) => {
        const level = sequenceLevel(sequence, type, t, i, layout.count);
        const value = Math.round(level * power * 100) / 100;

        if (Math.abs(previous[i] - value) > 0.005) {
          previous[i] = value;
          node.setAttribute("opacity", String(value));
        }
      });
    }

    frame = win.requestAnimationFrame(tick);
  }

  frame = win.requestAnimationFrame(tick);

  return () => {
    stopped = true;
    win.cancelAnimationFrame(frame);
    stopInterface();
    overlay.remove();
  };
}

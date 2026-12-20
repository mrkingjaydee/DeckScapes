import type { SnowState } from "./snowbank";
import { snowbankWidth } from "./snowbank";
import { trackCover } from "./coverTracking";

export type Surface = {
  mount: HTMLElement;
  observer?: MutationObserver;
  stopTracking?: () => void;
  layer: HTMLDivElement;
  bank: HTMLDivElement;
  originalPosition: string;
  originalPriority: string;
  changedPosition: boolean;
  state: SnowState;
};

export function createCoverMounts(deferScan: () => void) {
  const surfaces = new Map<HTMLElement, Surface>();
  const stackedCarousels = new Map<HTMLElement, HTMLStyleElement>();

  function canShowOverflow(style: CSSStyleDeclaration) {
    return (
      style.overflowX === "visible" &&
      style.overflowY === "visible" &&
      style.clipPath === "none" &&
      !/paint|strict|content/.test(style.contain)
    );
  }

  function applyCarouselStacking(host: HTMLElement) {
    const grid = host.closest<HTMLElement>(".ReactVirtualized__Grid");
    if (!grid || stackedCarousels.has(grid)) return;

    const w = grid.ownerDocument.defaultView;
    if (!w) return;

    const css = w.getComputedStyle(grid);
    const horizontal = css.overflowX === "auto" && css.overflowY === "hidden";
    // Vertical library grids do not need horizontal carousel stacking.
    if (!horizontal && /^(auto|scroll|overlay)$/.test(css.overflowY) && !host.closest(".gh-cap"))
      return;

    const d = grid.ownerDocument;
    const style = d.createElement("style");
    let id = 1;
    while (d.querySelector(`[data-deckscapes-cell-stacking="${id}"]`)) id++;
    const scope = `.ReactVirtualized__Grid[data-deckscapes-cell-stacking="${id}"]`;
    const stacking = `
      /* Focus stacking belongs on the outer cell. */
      ${scope} > .ReactVirtualized__Grid__innerScrollContainer > :is(.gpfocus, :focus-visible, :has(.gpfocus, :focus-visible)):has([data-deckscapes-snowbank]) {
        z-index: 102 !important;
      }
    `;
    // Preserve expanded, vertically repositioned carousel layouts.
    const expandedLayout =
      parseFloat(css.height) >= w.innerHeight &&
      parseFloat(css.top) < 0 &&
      css.transform !== "none";

    // Retain the original clipping protection for standard carousels.
    style.textContent =
      (horizontal && !expandedLayout
        ? `
      ${scope} {
        padding-top: calc(${css.paddingTop} + 48px) !important;
        margin-top: calc(${css.marginTop} - 48px) !important;
        margin-bottom: calc(${css.marginBottom} + 48px) !important;
      }
    `
        : "") + stacking;
    grid.setAttribute("data-deckscapes-cell-stacking", String(id));
    d.head.appendChild(style);

    stackedCarousels.set(grid, style);
  }

  function restoreCarouselStacking(documents?: Set<Document>) {
    for (const [grid, style] of stackedCarousels) {
      if (documents && grid.isConnected && documents.has(grid.ownerDocument)) continue;
      grid.removeAttribute("data-deckscapes-cell-stacking");
      style.remove();
      stackedCarousels.delete(grid);
    }
  }

  function removeSurface(host: HTMLElement) {
    const surface = surfaces.get(host);
    if (!surface) return;

    surface.observer?.disconnect();
    surface.stopTracking?.();
    surface.layer.remove();

    if (surface.changedPosition && surface.mount.style.position === "relative") {
      if (surface.originalPosition) {
        surface.mount.style.setProperty(
          "position",
          surface.originalPosition,
          surface.originalPriority,
        );
      } else {
        surface.mount.style.removeProperty("position");
      }
    }

    surfaces.delete(host);
  }

  function attach(host: HTMLElement, state: SnowState): Surface {
    const d = host.ownerDocument;
    const w = d.defaultView!;

    applyCarouselStacking(host);

    let mount = host;

    const sibling =
      w.getComputedStyle(host).position === "absolute" &&
      host.parentElement !== null &&
      host.offsetParent === host.parentElement;

    if (sibling) {
      mount = host.parentElement!;
    } else {
      const rect = host.getBoundingClientRect();

      for (let i = 0; i < 4; i++) {
        const parent = mount.parentElement;
        if (!parent || parent === d.body) break;

        const r = parent.getBoundingClientRect();

        if (
          Math.abs(r.width - rect.width) > 4 ||
          Math.abs(r.height - rect.height) > 4 ||
          Math.abs(r.left - rect.left) > 4 ||
          Math.abs(r.top - rect.top) > 4
        )
          break;

        mount = parent;
      }
    }

    if (!sibling) {
      const rect = mount.getBoundingClientRect();

      for (let i = 0; i < 4; i++) {
        const style = w.getComputedStyle(mount);

        if (canShowOverflow(style)) break;

        const parent = mount.parentElement;
        if (!parent || parent === d.body) break;

        const bounds = parent.getBoundingClientRect();

        if (
          Math.abs(bounds.width - rect.width) > 16 ||
          Math.abs(bounds.height - rect.height) > 16 ||
          Math.abs(bounds.left - rect.left) > 8 ||
          Math.abs(bounds.top - rect.top) > 8
        )
          break;

        mount = parent;
      }
    }

    const sourceMount = mount;

    if (sibling) {
      const style = w.getComputedStyle(mount);
      const parent = mount.parentElement;

      if (parent && parent !== d.body && /hidden|clip/.test(style.overflowY)) {
        const parentStyle = w.getComputedStyle(parent);

        if (canShowOverflow(parentStyle)) {
          mount = parent;
        }
      }
    }

    const relocated = mount !== sourceMount;

    const originalPosition = mount.style.position;
    const originalPriority = mount.style.getPropertyPriority("position");

    const changedPosition = w.getComputedStyle(mount).position === "static";

    if (changedPosition) {
      mount.style.position = "relative";
    }

    const layer = d.createElement("div");
    layer.setAttribute("data-deckscapes-snowbank", "");
    layer.setAttribute("aria-hidden", "true");

    Object.assign(layer.style, {
      position: "absolute",
      inset: "0",
      overflow: "visible",
      pointerEvents: "none",
      zIndex: relocated ? "100" : "5",
      borderRadius: "inherit",
    });

    const bank = d.createElement("div");

    Object.assign(bank.style, {
      position: "absolute",
      top: "0",
      left: "50%",
      right: "auto",
      width: `${snowbankWidth}%`,
      height: "auto",
      aspectRatio: "336 / 120",
      transformOrigin: "50% 45%",
      transition: "none",
      backgroundImage: "none",
      backgroundRepeat: "no-repeat",
      backgroundSize: "100% 100%",
      backgroundPosition: "left top",
      borderRadius: "0",
      pointerEvents: "none",
    });
    layer.appendChild(bank);
    const surface: Surface = {
      mount,
      layer,
      bank,
      originalPosition,
      originalPriority,
      changedPosition,
      state,
    };

    surfaces.set(host, surface);

    if (sibling) trackCover(host, sourceMount, surface, deferScan);
    else mount.appendChild(layer);

    return surface;
  }

  function prune(seen: Set<HTMLElement>, documents: Set<Document> | null) {
    for (const host of surfaces.keys()) if (!seen.has(host)) removeSurface(host);
    if (documents) restoreCarouselStacking(documents);
  }

  function dispose() {
    restoreCarouselStacking();
    for (const host of surfaces.keys()) removeSurface(host);
  }
  return { surfaces, attach, prune, dispose };
}

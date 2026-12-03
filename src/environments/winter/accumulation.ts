import { SnowbankRenderer } from "./accumulationRenderer";
import { libraryAssetImageClasses } from "@decky/ui";

type SnowState = {
  progress: number;
  seed: number;
};

let elementStates = new WeakMap<Element, SnowState>();
const gameStates = new Map<string, SnowState>();

export function resetAccumulation() {
  elementStates = new WeakMap<Element, SnowState>();
  gameStates.clear();
}

type Surface = {
  mount: HTMLElement;
  observer?: MutationObserver;
  cleanupOpacity?: () => void;
  layer: HTMLDivElement;
  bank: HTMLDivElement;
  originalPosition: string;
  originalPriority: string;
  changedPosition: boolean;
  state: SnowState;
};

function growthDuration(intensity: number): number {
  const level = Math.max(10, Math.min(100, intensity));

  const points = [
    [10, 600],
    [35, 300],
    [50, 180],
    [75, 120],
    [100, 60]
  ];

  for (let i = 1; i < points.length; i++) {
    const [a, start] = points[i - 1];
    const [b, end] = points[i];

    if (level <= b) {
      return start +
        (end - start) * (level - a) / (b - a);
    }
  }

  return 60;
}

type SnowbankFormat = "portrait" | "extended";
type SnowbankPlan = ReturnType<typeof SnowbankRenderer.plan>;
const snowPatterns = new WeakMap<SnowState, Partial<Record<SnowbankFormat, SnowbankPlan>>>();
const bankFormats = new WeakMap<HTMLElement, { state: SnowState; format: SnowbankFormat }>();
const renderedPatterns = new WeakMap<HTMLElement, { state: SnowState; step: number; format: SnowbankFormat }>();
const visualGrowth = new WeakMap<SnowState, { from: number; to: number; at: number }>();
const sharedPatterns = new WeakMap<SnowState, Map<SnowbankFormat, { step: number; path: string }>>();
const bankPaths = new WeakMap<HTMLElement, SVGPathElement>();
let snowSvgId = 0;
function displayedProgress(state: SnowState): number {
  const v=visualGrowth.get(state);
  if (!v || v.to!==state.progress) return state.progress;
  const t=Math.max(0,Math.min(1,(performance.now()-v.at)/500));
  return v.from+(v.to-v.from)*t;
}

function getSnowbankPlan(state: SnowState, format: SnowbankFormat): SnowbankPlan {
  let plans = snowPatterns.get(state);
  if (!plans) {
    plans = {};
    snowPatterns.set(state, plans);
  }
  return plans[format] ?? (plans[format] = SnowbankRenderer.plan(state.seed >>> 0, format));
}

function syncPattern(bank: HTMLElement, state: SnowState, format: SnowbankFormat) {
  const step = Math.min(600, Math.floor(displayedProgress(state) * 600 + 1e-8));
  const previous = renderedPatterns.get(bank);
  if (previous?.state === state && previous.step === step && previous.format === format) return;
  renderedPatterns.set(bank, { state, step, format });
  let cache=sharedPatterns.get(state);
  if (!cache) { cache=new Map(); sharedPatterns.set(state,cache); }
  const prior=cache.get(format);
  const path=step===0 ? "" : prior?.step===step ? prior.path : createPattern(state, step/600, format);
  cache.set(format,{step,path});
  let node=bankPaths.get(bank);
  if (!node) {
    const d=bank.ownerDocument, ns="http://www.w3.org/2000/svg";
    const svg=d.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","12 -19 336 120");
    svg.setAttribute("preserveAspectRatio","xMidYMid meet");
    Object.assign(svg.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none",overflow:"hidden"});
    const defs=d.createElementNS(ns,"defs");
    const id="deckscapes-snow-"+(++snowSvgId);
    defs.innerHTML=SnowbankRenderer.gradient.replace('id="snow"',`id="${id}"`);
    node=d.createElementNS(ns,"path");
    node.setAttribute("fill",`url(#${id})`);
    svg.append(defs,node);
    bank.appendChild(svg);
    bankPaths.set(bank,node);
  }
  if(node.getAttribute("d")!==path) node.setAttribute("d",path);
}

function syncBank(
  bank: HTMLElement,
  state: SnowState,
  layer: HTMLElement,
  rect: DOMRect
) {
  // Reserve border coverage throughout growth without focus-dependent resizing.
  const edge = 3 * state.progress;
  const width = "107.6923077%";
  if (bank.style.width !== width) bank.style.width = width;
  if (bank.style.left !== "50%") bank.style.left = "50%";
  if (bank.style.right !== "auto") bank.style.right = "auto";
  if (bank.style.height !== "auto") bank.style.height = "auto";
  if (bank.style.aspectRatio !== "336 / 120") bank.style.aspectRatio = "336 / 120";
  if (bank.style.backgroundSize !== "100% 100%") bank.style.backgroundSize = "100% 100%";
  if (bank.style.transition !== "none") bank.style.transition = "none";

  // Cache the layout type for this surface/state. Selection expansion
  // must not randomly replace its hanging arrangement mid-animation.
  const previousFormat = bankFormats.get(bank);
  const layerHeight = previousFormat?.state === state ? 0 : layer.offsetHeight;
  const layerWidth = previousFormat?.state === state ? 0 : layer.offsetWidth;
  const format: SnowbankFormat = previousFormat?.state === state
    ? previousFormat.format
    : (layerHeight > 0 ? layerWidth / layerHeight : rect.width / Math.max(1, rect.height)) >= 1.2
      ? "extended" : "portrait";
  if (previousFormat?.state !== state) bankFormats.set(bank, { state, format });

  syncPattern(bank, state, format);

  // Keep the same uniform expansion around the artwork-contact line.
  const baseWidth = edge > 0
    ? Math.max(1, layer.offsetWidth)
    : 1;

  const coverageScale = 1 + (2 * edge / baseWidth);

  if (bank.style.transformOrigin !== "50% 45%") {
    bank.style.transformOrigin = "50% 45%";
  }

  const transform =
    `translate(-50%, -45%) scale(${coverageScale.toFixed(8)})`;

  if (bank.style.transform !== transform) {
    bank.style.transform = transform;
  }
}

function createPattern(state: SnowState, progress: number, format: SnowbankFormat): string {
  return SnowbankRenderer.render(getSnowbankPlan(state, format), progress, format === "portrait" ? 1 : 0);
}


export function startAccumulation(
  doc: Document,
  getIntensity: () => number
): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  const win = view;

  const surfaces = new Map<HTMLElement, Surface>();

  const selectors = [
    ".gh-cap",
    '[class*="libraryassetimage_PortraitImage"]',
    '[class*="libraryassetimage_LandscapeImage"]'
  ];

  for (const value of [
    libraryAssetImageClasses?.PortraitImage,
    libraryAssetImageClasses?.LandscapeImage
  ]) {
    if (value) {
      selectors.push(
        "." + value.trim().split(/\s+/)
          .map(token => CSS.escape(token)).join(".")
      );
    }
  }

  const selector = selectors.join(",");

  const expandedCarousels = new Map<HTMLElement, HTMLStyleElement>();

  function expandCarousel(host: HTMLElement) {
    const grid = host.closest<HTMLElement>(".ReactVirtualized__Grid");
    if (!grid || expandedCarousels.has(grid)) return;

    const w = grid.ownerDocument.defaultView;
    if (!w) return;

    const css = w.getComputedStyle(grid);

    const expand = css.overflowX === "auto" && css.overflowY === "hidden";
    // Vertical library grids do not need horizontal carousel stacking.
    if (!expand && /^(auto|scroll|overlay)$/.test(css.overflowY) &&
        !host.closest(".gh-cap")) return;

    const style = grid.ownerDocument.createElement("style");

    style.textContent = (expand ? `
      .ReactVirtualized__Grid[data-deckscapes-expanded] {
        padding-top: calc(${css.paddingTop} + 48px) !important;
        margin-top: calc(${css.marginTop} - 48px) !important;
        margin-bottom: calc(${css.marginBottom} + 48px) !important;
      }
    ` : "") + `
      /* Elevate the carousel cell rather than its inner perspective wrapper. */
      .ReactVirtualized__Grid[data-deckscapes-cell-stacking] > .ReactVirtualized__Grid__innerScrollContainer > :is(.gpfocus, :focus-visible, :has(.gpfocus, :focus-visible)):has([data-deckscapes-snowbank]) {
        z-index: 102 !important;
      }
    `;

    if (expand) grid.setAttribute("data-deckscapes-expanded", "");
    grid.setAttribute("data-deckscapes-cell-stacking", "");
    grid.ownerDocument.head.appendChild(style);
    expandedCarousels.set(grid, style);
  }

  function restoreCarousels() {
    for (const [grid, style] of expandedCarousels) {
      grid.removeAttribute("data-deckscapes-expanded");
      grid.removeAttribute("data-deckscapes-cell-stacking");
      style.remove();
    }

    expandedCarousels.clear();
  }


  function getDocuments(): Set<Document> {
    const documents = new Set<Document>([doc]);

    try {
      documents.add(window.document);
      if (win.top?.document) {
        documents.add(win.top.document);
      }
    } catch {}

    for (const d of documents) {
      for (const frame of d.querySelectorAll("iframe")) {
        try {
          if (frame.contentDocument) {
            documents.add(frame.contentDocument);
          }
        } catch {}
      }
    }

    return documents;
  }

  function getState(
    target: HTMLElement,
    host: HTMLElement
  ): SnowState {
    const w = target.ownerDocument.defaultView;

    const artwork =
      host.querySelector<HTMLElement>(".gh-cap-cover") ||
      target;

    function extractAppId(source: string) {
      return source.match(
        /(?:apps|app|assets)\/(\d+)(?:\/|$)/
      )?.[1] || source.match(
        /customimages\/(\d+)p?\.(?:png|jpe?g|webp)(?:[?"'#)]|$)/i
      )?.[1];
    }

    let source =
      artwork.getAttribute("src") ||
      w?.getComputedStyle(artwork).backgroundImage ||
      "";

    let appId = extractAppId(source);

    if (!appId) {
      for (const image of artwork.querySelectorAll("img")) {
        const imageSource =
          image.getAttribute("src") ||
          image.currentSrc ||
          "";

        const imageId = extractAppId(imageSource);

        if (imageId) {
          source = imageSource;
          appId = imageId;
          break;
        }
      }
    }

    const artworkUrl = source.match(
      /url\(["']?([^"')]+)["']?\)/
    )?.[1] || (source === "none" ? "" : source);

    const key = appId
      ? `app:${appId}`
      : artworkUrl
        ? `art:${artworkUrl}`
        : null;

    let state = key
      ? gameStates.get(key)
      : elementStates.get(host);

    if (!state) {
      state = {
        progress: 0,
        seed: Math.floor(Math.random() * 4294967296)
      };

      if (key) {
        if (gameStates.size >= 500) {
          const first = gameStates.keys().next().value;
          if (first !== undefined) gameStates.delete(first);
        }

        gameStates.set(key, state);

      }
    }

    elementStates.set(host, state);

    return state;
  }

  function removeSurface(host: HTMLElement) {
    const surface = surfaces.get(host);
    if (!surface) return;

    surface.observer?.disconnect();
    surface.cleanupOpacity?.();
    surface.layer.remove();

    if (
      surface.changedPosition &&
      surface.mount.style.position === "relative"
    ) {
      if (surface.originalPosition) {
        surface.mount.style.setProperty(
          "position",
          surface.originalPosition,
          surface.originalPriority
        );
      } else {
        surface.mount.style.removeProperty("position");
      }
    }

    surfaces.delete(host);
  }

  function attach(
    host: HTMLElement,
    state: SnowState
  ): Surface {
    const d = host.ownerDocument;
    const w = d.defaultView!;

    expandCarousel(host);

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
        ) break;

        mount = parent;
      }
    }

    if (!sibling) {
      const rect = mount.getBoundingClientRect();

      for (let i = 0; i < 4; i++) {
        const style = w.getComputedStyle(mount);

        if (
          style.overflowX === "visible" &&
          style.overflowY === "visible" &&
          style.clipPath === "none" &&
          !/paint|strict|content/.test(style.contain)
        ) break;

        const parent = mount.parentElement;
        if (!parent || parent === d.body) break;

        const bounds = parent.getBoundingClientRect();

        if (
          Math.abs(bounds.width - rect.width) > 16 ||
          Math.abs(bounds.height - rect.height) > 16 ||
          Math.abs(bounds.left - rect.left) > 8 ||
          Math.abs(bounds.top - rect.top) > 8
        ) break;

        mount = parent;
      }
    }

    const sourceMount = mount;

    if (sibling) {
      const style = w.getComputedStyle(mount);
      const parent = mount.parentElement;

      if (
        parent &&
        parent !== d.body &&
        /hidden|clip/.test(style.overflowY)
      ) {
        const parentStyle = w.getComputedStyle(parent);

        if (
          parentStyle.overflowX === "visible" &&
          parentStyle.overflowY === "visible" &&
          parentStyle.clipPath === "none" &&
          !/paint|strict|content/.test(parentStyle.contain)
        ) {
          mount = parent;
        }
      }
    }

    const relocated = mount !== sourceMount;

    const originalPosition = mount.style.position;
    const originalPriority =
      mount.style.getPropertyPriority("position");

    const changedPosition =
      w.getComputedStyle(mount).position === "static";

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
      borderRadius: "inherit"
    });

    const bank = d.createElement("div");

    Object.assign(bank.style, {
      position: "absolute",
      top: "0",
      left: "calc(-4% - 2px)",
      right: "calc(-4% - 2px)",
      height: "0px",
      transform: "scaleY(0) translateY(-45%)",
      transformOrigin: "center top",
      transition: host.closest(".gh-cap")
        ? "transform 100ms ease-out, left 100ms ease-out, right 100ms ease-out"
        : "none",
      pointerEvents: "none",
      backgroundImage: "none",
      backgroundRepeat: "no-repeat",
      backgroundSize: "100% 100%",
      borderRadius: "0",
      backgroundPosition: "left top"
    });

    layer.appendChild(bank);

    let observer: MutationObserver | undefined;
    let cleanupOpacity: (() => void) | undefined;

    if (sibling) {
      layer.style.inset = "auto";

      const sync = () => {
        if (
          host.parentElement !== sourceMount ||
          !mount.contains(host)
        ) {
          layer.remove();
          return;
        }

        const style = w.getComputedStyle(host);

        if (relocated) {
          const h = host.getBoundingClientRect();
          const m = mount.getBoundingClientRect();

          const sx = m.width / Math.max(1, mount.offsetWidth);
          const sy = m.height / Math.max(1, mount.offsetHeight);

          Object.assign(layer.style, {
            left: `${(h.left - m.left) / sx - mount.clientLeft + mount.scrollLeft}px`,
            top: `${(h.top - m.top) / sy - mount.clientTop + mount.scrollTop}px`,
            width: `${h.width / sx}px`,
            height: `${h.height / sy}px`,
            transform: "none",
            opacity: style.opacity
          });

          syncBank(
            bank,
            surfaces.get(host)?.state ?? state,
            layer,
            h
          );

          return;
        }

        Object.assign(layer.style, {
          left: host.style.left || `${host.offsetLeft}px`,
          top: host.style.top || `${host.offsetTop}px`,
          width: host.style.width || `${host.offsetWidth}px`,
          height: `${host.offsetHeight}px`,
          transform: style.transform,
          transformOrigin: style.transformOrigin,
          opacity: style.opacity
        });

        syncBank(
          bank,
          surfaces.get(host)?.state ?? state,
          layer,
          host.getBoundingClientRect()
        );
      };

      sync();
      layer.style.transition = relocated
        ? "none"
        : w.getComputedStyle(host).transition;

      mount.appendChild(layer);

      let sourceAnimation: Animation | undefined;
      let opacityAnimation: Animation | undefined;

      const syncOpacity = () => {
        if (!host.isConnected || !layer.isConnected) return;

        const opacity = w.getComputedStyle(host).opacity;

        const source = host.getAnimations().find(animation =>
          animation.playState === "running" &&
          (animation as CSSTransition).transitionProperty === "opacity"
        );

        if (
          source &&
          source === sourceAnimation &&
          opacityAnimation
        ) return;

        opacityAnimation?.cancel();
        opacityAnimation = undefined;
        sourceAnimation = undefined;
        layer.style.opacity = opacity;

        if (!source || source.startTime === null) return;

        const effect = source.effect as KeyframeEffect | null;
        if (!effect) return;

        const frames = effect.getKeyframes();

        if (!frames.length) return;

        opacityAnimation = layer.animate(
          frames.map(frame => ({
            opacity: frame.opacity as string,
            offset: frame.computedOffset,
            easing: frame.easing
          })),
          effect.getTiming()
        );

        opacityAnimation.playbackRate = source.playbackRate;
        opacityAnimation.startTime = source.startTime;
        sourceAnimation = source;
      };

      let geometryFrame = 0;
      let geometryUntil = 0;

      const syncGeometry = () => {
        geometryFrame = 0;

        if (!host.isConnected || !layer.isConnected) return;

        sync();

        if (w.performance.now() < geometryUntil) {
          geometryFrame = w.requestAnimationFrame(syncGeometry);
        }
      };

      const trackGeometry = () => {
        geometryUntil = w.performance.now() + 500;

        if (!geometryFrame) {
          geometryFrame = w.requestAnimationFrame(syncGeometry);
        }
      };

      const onOpacityTransition = (event: TransitionEvent) => {
        if (event.target !== host && event.target !== sourceMount) return;

        sync();
        trackGeometry();

        if (
          event.target === host &&
          event.propertyName === "opacity"
        ) {
          syncOpacity();
        }
      };

      layer.style.transition += ", opacity 0s";

      host.addEventListener("transitionrun", onOpacityTransition);
      host.addEventListener("transitionend", onOpacityTransition);
      host.addEventListener("transitioncancel", onOpacityTransition);

      if (relocated) {
        sourceMount.addEventListener("transitionrun", onOpacityTransition);
        sourceMount.addEventListener("transitionend", onOpacityTransition);
        sourceMount.addEventListener("transitioncancel", onOpacityTransition);
      }

      cleanupOpacity = () => {
        if (geometryFrame) {
          w.cancelAnimationFrame(geometryFrame);
        }

        if (relocated) {
          sourceMount.removeEventListener("transitionrun", onOpacityTransition);
          sourceMount.removeEventListener("transitionend", onOpacityTransition);
          sourceMount.removeEventListener("transitioncancel", onOpacityTransition);
        }

        opacityAnimation?.cancel();
        host.removeEventListener("transitionrun", onOpacityTransition);
        host.removeEventListener("transitionend", onOpacityTransition);
        host.removeEventListener("transitioncancel", onOpacityTransition);
      };

      observer = new w.MutationObserver(() => {
        sync();
        syncOpacity();
        trackGeometry();
      });

      syncOpacity();

      observer.observe(host, {
        attributes: true,
        attributeFilter: ["style", "class"]
      });

      observer.observe(mount, {
        childList: true
      });

      if (relocated) {
        observer.observe(sourceMount, {
          attributes: true,
          attributeFilter: ["style", "class"],
          childList: true
        });
      }
    } else {
      mount.appendChild(layer);
    }

    const surface: Surface = {
      mount,
      observer,
      cleanupOpacity,
      layer,
      bank,
      originalPosition,
      originalPriority,
      changedPosition,
      state
    };

    surfaces.set(host, surface);

    return surface;
  }

  const observers = new Map<Document, IntersectionObserver>();
  const observed = new Set<Element>();
  const preloadMargin = 120;
  let stopped = false;

  let previous = win.performance.now();
  let visualTimer = 0;
  let growingBanks = new Set<Surface>();
  let visualCursor = 0;
  let visualFrame = 0;
  let visualQueue: Surface[] = [];
  const scrollDocuments = new Set<Document>();
  const scrollPositions = new WeakMap<Element, number>();
  let navigationUntil = 0;

  function onScroll(event: Event) {
    const target = event.target;
    if (!target || !("nodeType" in target)) return;
    const element = target as Element;
    const scroller = element.nodeType === 9
      ? (target as Document).scrollingElement
      : element.nodeType === 1 ? element : null;
    if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 1) return;
    const current = scroller.scrollTop;
    const prior = scrollPositions.get(scroller);
    scrollPositions.set(scroller, current);
    if (prior === current) return;
    navigationUntil = win.performance.now() + 200;
  }

  function navigationActive() {
    return win.performance.now() < navigationUntil;
  }

  function clearScrollListeners() {
    for (const d of scrollDocuments) d.removeEventListener("scroll", onScroll, true);
    scrollDocuments.clear();
  }
  function stopVisualGrowth() {
    if (visualTimer) win.clearInterval(visualTimer);
    visualTimer = 0;
    if (visualFrame) win.cancelAnimationFrame(visualFrame);
    visualFrame = 0;
    visualQueue = [];
    growingBanks.clear();
  }
  function refreshVisualGrowth() {
    if (stopped || doc.hidden || navigationActive()) { stopVisualGrowth(); return; }
    if (visualQueue.length || visualFrame) return;
    const active = [...growingBanks];
    const count = Math.min(6, active.length);
    for (let i=0;i<count;i++) visualQueue.push(active[(visualCursor+i)%active.length]);
    visualCursor+=count;
    const flush=()=>{
      visualFrame=0;
      if(stopped || doc.hidden || navigationActive()){stopVisualGrowth();return;}
      const surface=visualQueue.shift();
      if(surface && growingBanks.has(surface)) {
        if(!surface.bank.isConnected || surface.bank.ownerDocument.hidden) growingBanks.delete(surface);
        else {
          const format=bankFormats.get(surface.bank)?.format;
          if(format) syncPattern(surface.bank,surface.state,format);
          if(displayedProgress(surface.state)>=1) growingBanks.delete(surface);
        }
      }
      if(visualQueue.length) visualFrame=win.requestAnimationFrame(flush);
      else if(!growingBanks.size) stopVisualGrowth();
    };
    if(count) visualFrame=win.requestAnimationFrame(flush);
  }


  function update(advance = true) {
    const now = win.performance.now();

    const dt = Math.min(
      (now - previous) / 1000,
      0.75
    );

    if (advance) previous = now;

    for (const node of observed) {
      if (!node.isConnected) {
        observers.get(node.ownerDocument)?.unobserve(node);
        observed.delete(node);
      }
    }

    const seen = new Set<HTMLElement>();
    const grown = new Set<SnowState>();
    const visibleGrowing = new Set<Surface>();

    if (!doc.hidden) {
      for (const d of getDocuments()) {
        const w = d.defaultView;
        if (!w || d.hidden) continue;
        if (!scrollDocuments.has(d)) {
          d.addEventListener("scroll", onScroll, { capture: true, passive: true });
          scrollDocuments.add(d);
        }

        let observer = observers.get(d);

        if (!observer && typeof w.IntersectionObserver === "function") {
          observer = new w.IntersectionObserver(
            () => safeUpdate(false),
            { rootMargin: `${preloadMargin}px` }
          );

          observers.set(d, observer);
        }

        const targets = Array.from(
          d.querySelectorAll<HTMLElement>(selector)
        );

        const counts = new Map<SnowState, number>();

        for (const target of targets) {
          const host = target.tagName === "IMG"
            ? target.parentElement
            : target;

          if (!host) continue;

          const state = getState(target, host);
          counts.set(state, (counts.get(state) || 0) + 1);
        }

        for (const node of targets) {
          if (observer && !observed.has(node)) {
            observer.observe(node);
            observed.add(node);
          }
          if (seen.size >= 40) break;

          const target = node as HTMLElement;
          const r = target.getBoundingClientRect();

          const onscreen =
            r.right > 0 &&
            r.left < w.innerWidth &&
            r.bottom > 0 &&
            r.top < w.innerHeight;

          if (
            r.width < 65 ||
            r.height < 75 ||
            r.width > w.innerWidth * 0.85
          ) continue;

          const css = w.getComputedStyle(target);

          if (
            css.visibility === "hidden" ||
            css.display === "none" ||
            Number(css.opacity) < 0.1
          ) continue;

          const x = Math.max(
            1,
            Math.min(w.innerWidth - 1, r.left + r.width / 2)
          );

          const y = Math.max(
            1,
            Math.min(w.innerHeight - 1, r.top + 10)
          );

          const hit = d.elementFromPoint(x, y);

          if (
            onscreen &&
            !surfaces.has(target) &&
            !surfaces.has(target.parentElement!) &&
            (!hit ||
              (!target.contains(hit) &&
               !target.parentElement?.contains(hit)))
          ) continue;

          let host = target;

          if (target.tagName === "IMG") {
            const parent = target.parentElement;
            if (!parent) continue;

            const pr = parent.getBoundingClientRect();

            if (
              Math.abs(pr.width - r.width) > 16 ||
              Math.abs(pr.height - r.height) > 16
            ) continue;

            host = parent;
          }

          if (seen.has(host)) continue;

          const state = getState(target, host);
          const duplicate = (counts.get(state) || 0) > 1;

          const nearby =
            r.right > -preloadMargin &&
            r.left < w.innerWidth + preloadMargin &&
            r.bottom > -preloadMargin &&
            r.top < w.innerHeight + preloadMargin;

          if (!nearby && !duplicate) continue;

          seen.add(host);

          let surface = surfaces.get(host);

          if (!surface) {
            surface = attach(host, state);
          }

          if (surface.state !== state) {
            surface.state = state;
          }

          if (advance && onscreen && !grown.has(state)) {
            const from = displayedProgress(state);
            state.progress = Math.min(
              1,
              state.progress +
                dt / growthDuration(getIntensity())
            );

            if (from < state.progress) visualGrowth.set(state, { from, to: state.progress, at: performance.now() });
            grown.add(state);
          }

          if (onscreen && displayedProgress(state)<1) visibleGrowing.add(surface);
          const hostCSS = w.getComputedStyle(host);

          if (
            surface.observer &&
            surface.mount !== host.parentElement
          ) {
            const mount = surface.mount;
            const h = host.getBoundingClientRect();
            const m = mount.getBoundingClientRect();

            const sx = m.width / Math.max(1, mount.offsetWidth);
            const sy = m.height / Math.max(1, mount.offsetHeight);

            if (sx > 0 && sy > 0) {
              Object.assign(surface.layer.style, {
                left: `${(h.left - m.left) / sx - mount.clientLeft + mount.scrollLeft}px`,
                top: `${(h.top - m.top) / sy - mount.clientTop + mount.scrollTop}px`,
                width: `${h.width / sx}px`,
                height: `${h.height / sy}px`
              });
            }
          }

          if (
            surface.observer &&
            surface.layer.style.opacity !== hostCSS.opacity
          ) {
            surface.layer.style.opacity = hostCSS.opacity;
          }

          surface.layer.style.borderRadius =
            css.borderRadius !== "0px"
              ? css.borderRadius
              : hostCSS.borderRadius;


          syncBank(
            surface.bank,
            state,
            surface.layer,
            r
          );
        }
      }
    }


    growingBanks = visibleGrowing;
    if (growingBanks.size && !visualTimer) visualTimer = win.setInterval(refreshVisualGrowth, 100);
    else if (!growingBanks.size) stopVisualGrowth();
    for (const host of surfaces.keys()) {
      if (!seen.has(host)) {
        removeSurface(host);
      }
    }
  }

  let timer = 0;

  function safeUpdate(advance = true) {
    if (stopped) return;
    if (!doc.hidden && navigationActive()) {
      if (advance) previous = win.performance.now();
      stopVisualGrowth();
      return;
    }

    try {
      update(advance);
    } catch (error) {
      stopped = true;
      clearScrollListeners();
      stopVisualGrowth();
      win.clearInterval(timer);
    restoreCarousels();

      for (const observer of observers.values()) {
        observer.disconnect();
      }

      observers.clear();
      observed.clear();


      for (const host of surfaces.keys()) {
        removeSurface(host);
      }

      console.warn(
        "[DeckScapes] Accumulation stopped",
        error
      );
    }
  }

  timer = win.setInterval(safeUpdate, 500);

  return () => {
    stopped = true;
    clearScrollListeners();
    stopVisualGrowth();
    win.clearInterval(timer);
    restoreCarousels();

    for (const observer of observers.values()) {
      observer.disconnect();
    }

    observers.clear();
    observed.clear();


    for (const host of surfaces.keys()) {
      removeSurface(host);
    }

  };
}

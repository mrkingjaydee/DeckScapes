import { libraryAssetImageClasses } from "@decky/ui";
import {
  advanceGrowth,
  displayedProgress,
  getState,
  measureBank,
  refreshPattern,
  syncBank,
  type BankDimensions,
  type SnowState,
} from "./snowbank";
import { createCoverMounts, type Surface } from "./coverMount";
import { positionLayer } from "./coverTracking";

export { resetAccumulation } from "./snowbank";

type Scan = {
  advance: boolean;
  dt: number;
  grown: Set<SnowState>;
  visibleGrowing: Set<Surface>;
};

type PendingSurface = {
  host: HTMLElement;
  state: SnowState;
  onscreen: boolean;
  bounds: DOMRect;
  css: CSSStyleDeclaration;
  measured?: {
    opacity: string;
    borderRadius: string;
    dimensions: BankDimensions;
  };
};

export function startAccumulation(doc: Document, getIntensity: () => number): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  const win = view;

  const selectors = [
    ".gh-cap",
    '[class*="libraryassetimage_PortraitImage"]',
    '[class*="libraryassetimage_LandscapeImage"]',
  ];

  for (const value of [
    libraryAssetImageClasses?.PortraitImage,
    libraryAssetImageClasses?.LandscapeImage,
  ]) {
    if (value) {
      selectors.push(
        "." +
          value
            .trim()
            .split(/\s+/)
            .map((token) => CSS.escape(token))
            .join("."),
      );
    }
  }

  const selector = selectors.join(",");

  function getDocuments(): Set<Document> {
    const documents = new Set<Document>([doc]);

    try {
      documents.add(window.document);
      if (win.top?.document) {
        documents.add(win.top.document);
      }
    } catch {
      // Steam can host frames from another origin.
    }

    for (const d of documents) {
      for (const frame of d.querySelectorAll("iframe")) {
        try {
          if (frame.contentDocument) {
            documents.add(frame.contentDocument);
          }
        } catch {
          // Skip inaccessible frames.
        }
      }
    }

    return documents;
  }

  const observers = new Map<Document, IntersectionObserver>();
  const observed = new Set<Element>();
  const preloadMargin = 120;
  let stopped = false;

  let previous = win.performance.now();
  let timer = 0;
  let visualTimer = 0;
  let growingBanks = new Set<Surface>();
  let visualCursor = 0;
  let visualFrame = 0;
  let visualQueue: Surface[] = [];
  const scrollDocuments = new Set<Document>();
  const scrollPositions = new WeakMap<Element, number>();
  let navigationUntil = 0;
  const { surfaces, attach, prune, dispose } = createCoverMounts(() => {
    navigationUntil = win.performance.now() + 300;
  });

  function onScroll(event: Event) {
    const target = event.target;
    if (!target || !("nodeType" in target)) return;
    const element = target as Element;
    const scroller =
      element.nodeType === 9
        ? (target as Document).scrollingElement
        : element.nodeType === 1
          ? element
          : null;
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

  function releaseDocuments(retain?: Set<Document>) {
    for (const current of scrollDocuments) {
      if (retain?.has(current)) continue;
      current.removeEventListener("scroll", onScroll, true);
      scrollDocuments.delete(current);
      observers.get(current)?.disconnect();
      observers.delete(current);
    }
    for (const node of observed) {
      if (node.isConnected && retain?.has(node.ownerDocument)) continue;
      observers.get(node.ownerDocument)?.unobserve(node);
      observed.delete(node);
    }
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
    if (stopped || doc.hidden || navigationActive()) {
      stopVisualGrowth();
      return;
    }
    if (visualQueue.length || visualFrame) return;
    const active = [...growingBanks];
    const count = Math.min(6, active.length);
    for (let i = 0; i < count; i++) visualQueue.push(active[(visualCursor + i) % active.length]);
    visualCursor += count;
    const flush = () => {
      visualFrame = 0;
      if (stopped || doc.hidden || navigationActive()) {
        stopVisualGrowth();
        return;
      }
      const surface = visualQueue.shift();
      if (surface && growingBanks.has(surface)) {
        if (!surface.bank.isConnected || surface.bank.ownerDocument.hidden)
          growingBanks.delete(surface);
        else {
          refreshPattern(surface.bank, surface.state);
          if (displayedProgress(surface.state) >= 1) growingBanks.delete(surface);
        }
      }
      if (visualQueue.length) visualFrame = win.requestAnimationFrame(flush);
      else if (!growingBanks.size) stopVisualGrowth();
    };
    if (count) visualFrame = win.requestAnimationFrame(flush);
  }

  function measureCover(
    target: HTMLElement,
    state: SnowState,
    duplicate: boolean,
  ): PendingSurface | undefined {
    const d = target.ownerDocument;
    const w = d.defaultView!;
    const bounds = target.getBoundingClientRect();

    const onscreen =
      bounds.right > 0 &&
      bounds.left < w.innerWidth &&
      bounds.bottom > 0 &&
      bounds.top < w.innerHeight;

    if (bounds.width < 65 || bounds.height < 75 || bounds.width > w.innerWidth * 0.85) return;

    const css = w.getComputedStyle(target);

    if (css.visibility === "hidden" || css.display === "none" || Number(css.opacity) < 0.1) return;

    if (
      onscreen &&
      !surfaces.has(target) &&
      !(target.parentElement && surfaces.has(target.parentElement))
    ) {
      const x = Math.max(1, Math.min(w.innerWidth - 1, bounds.left + bounds.width / 2));

      const y = Math.max(1, Math.min(w.innerHeight - 1, bounds.top + 10));

      const hit = d.elementFromPoint(x, y);

      if (!hit || (!target.contains(hit) && !target.parentElement?.contains(hit))) return;
    }

    let host = target;

    if (target.tagName === "IMG") {
      const parent = target.parentElement;
      if (!parent) return;

      const parentBounds = parent.getBoundingClientRect();

      if (
        Math.abs(parentBounds.width - bounds.width) > 16 ||
        Math.abs(parentBounds.height - bounds.height) > 16
      )
        return;

      host = parent;
    }

    const nearby =
      bounds.right > -preloadMargin &&
      bounds.left < w.innerWidth + preloadMargin &&
      bounds.bottom > -preloadMargin &&
      bounds.top < w.innerHeight + preloadMargin;

    if (!nearby && !duplicate) return;

    return { host, state, onscreen, bounds, css };
  }

  function syncSurface(
    { host, state, onscreen, bounds, css, measured }: PendingSurface,
    { advance, dt, grown, visibleGrowing }: Scan,
  ) {
    const w = host.ownerDocument.defaultView!;
    const surface = surfaces.get(host) ?? attach(host, state);
    surface.state = state;

    if (advance && onscreen && !grown.has(state)) {
      advanceGrowth(state, dt, getIntensity());
      grown.add(state);
    }

    if (onscreen && displayedProgress(state) < 1) visibleGrowing.add(surface);

    const hostStyle = measured ?? w.getComputedStyle(host);
    if (surface.observer && surface.mount !== host.parentElement) {
      positionLayer(host, surface.mount, surface.layer);
    }

    if (surface.observer) {
      const opacity = hostStyle.opacity;
      if (surface.layer.style.opacity !== opacity) {
        surface.layer.style.opacity = opacity;
      }
    }

    const borderRadius =
      measured?.borderRadius ??
      (css.borderRadius !== "0px" ? css.borderRadius : hostStyle.borderRadius);
    if (surface.layer.style.borderRadius !== borderRadius) {
      surface.layer.style.borderRadius = borderRadius;
    }

    syncBank(surface.bank, state, surface.layer, bounds, measured?.dimensions);
  }

  function update(advance: boolean) {
    const now = win.performance.now();

    const dt = Math.min((now - previous) / 1000, 0.75);

    if (advance) previous = now;

    const documents = doc.hidden ? null : getDocuments();
    if (documents) releaseDocuments(documents);

    const seen = new Set<HTMLElement>();
    const scan: Scan = { advance, dt, grown: new Set(), visibleGrowing: new Set() };

    if (documents) {
      for (const d of documents) {
        const w = d.defaultView;
        if (!w || d.hidden) continue;
        if (!scrollDocuments.has(d)) {
          d.addEventListener("scroll", onScroll, { capture: true, passive: true });
          scrollDocuments.add(d);
        }

        let observer = observers.get(d);

        if (!observer && typeof w.IntersectionObserver === "function") {
          observer = new w.IntersectionObserver(() => safeUpdate(false), {
            rootMargin: `${preloadMargin}px`,
          });

          observers.set(d, observer);
        }

        const targets = d.querySelectorAll<HTMLElement>(selector);

        const counts = new Map<SnowState, number>();

        const states = new Map<HTMLElement, SnowState>();
        for (const target of targets) {
          const host = target.tagName === "IMG" ? target.parentElement : target;

          if (!host) continue;

          const state = getState(target, host);

          states.set(target, state);
          counts.set(state, (counts.get(state) || 0) + 1);
        }

        // Measure existing surfaces before updating their snowbanks.
        const pending: PendingSurface[] = [];

        const flushPending = () => {
          for (const surface of pending) syncSurface(surface, scan);
          pending.length = 0;
        };

        for (const [target, state] of states) {
          if (observer && !observed.has(target)) {
            observer.observe(target);
            observed.add(target);
          }
          if (seen.size >= 40) break;

          const duplicate = (counts.get(state) ?? 0) > 1;
          const item = measureCover(target, state, duplicate);
          if (!item || seen.has(item.host)) continue;
          const { host, css } = item;
          seen.add(host);
          const existing = surfaces.get(host);
          if (existing && !(existing.observer && existing.mount !== host.parentElement)) {
            const hostCSS = w.getComputedStyle(host);
            const targetRadius = css.borderRadius;
            item.measured = {
              opacity: hostCSS.opacity,
              borderRadius: targetRadius !== "0px" ? targetRadius : hostCSS.borderRadius,
              dimensions: measureBank(existing.bank, existing.layer, state),
            };
            pending.push(item);
          } else {
            // New and relocated mounts retain their original geometry ordering.
            flushPending();
            syncSurface(item, scan);
          }
        }
        flushPending();
      }
    }

    growingBanks = scan.visibleGrowing;
    if (growingBanks.size && !visualTimer) visualTimer = win.setInterval(refreshVisualGrowth, 100);
    else if (!growingBanks.size) stopVisualGrowth();

    prune(seen, documents);
  }

  function cleanup() {
    stopped = true;
    releaseDocuments();
    stopVisualGrowth();
    win.clearInterval(timer);

    dispose();
  }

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
      cleanup();
      console.warn("[DeckScapes] Accumulation stopped", error);
    }
  }

  timer = win.setInterval(safeUpdate, 500);

  return cleanup;
}

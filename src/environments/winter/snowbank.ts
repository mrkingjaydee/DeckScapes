import { SnowbankRenderer, type SnowbankFormat } from "./accumulationRenderer";

export type SnowState = {
  progress: number;
  seed: number;
};

export const snowbankWidth = 107.6923077;
const liveWidthBanks = new WeakSet<HTMLElement>();

export function followCoverWidth(bank: HTMLElement) {
  liveWidthBanks.add(bank);
}

let elementStates = new WeakMap<Element, SnowState>();
const gameStates = new Map<string, SnowState>();

export function resetAccumulation() {
  elementStates = new WeakMap<Element, SnowState>();
  gameStates.clear();
}

function extractAppId(source: string) {
  return (
    source.match(/(?:apps|app|assets)\/(\d+)(?:\/|$)/)?.[1] ||
    source.match(/customimages\/(\d+)p?\.(?:png|jpe?g|webp)(?:[?"'#)]|$)/i)?.[1]
  );
}

export function getState(target: HTMLElement, host: HTMLElement): SnowState {
  const w = target.ownerDocument.defaultView;

  const artwork = host.querySelector<HTMLElement>(".gh-cap-cover") || target;

  let source = artwork.getAttribute("src") || w?.getComputedStyle(artwork).backgroundImage || "";

  let appId = extractAppId(source);

  if (!appId) {
    for (const image of artwork.querySelectorAll("img")) {
      const imageSource = image.getAttribute("src") || image.currentSrc || "";

      const imageId = extractAppId(imageSource);

      if (imageId) {
        source = imageSource;
        appId = imageId;
        break;
      }
    }
  }

  const artworkUrl =
    source.match(/url\(["']?([^"')]+)["']?\)/)?.[1] || (source === "none" ? "" : source);

  const key = appId ? `app:${appId}` : artworkUrl ? `art:${artworkUrl}` : null;

  let state = key ? gameStates.get(key) : elementStates.get(host);

  if (!state) {
    state = {
      progress: 0,
      seed: Math.floor(Math.random() * 4294967296),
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

function growthDuration(intensity: number): number {
  const level = Math.max(10, Math.min(100, intensity));

  const points = [
    [10, 600],
    [35, 300],
    [50, 180],
    [75, 120],
    [100, 60],
  ];

  for (let i = 1; i < points.length; i++) {
    const [a, start] = points[i - 1];
    const [b, end] = points[i];

    if (level <= b) {
      return start + ((end - start) * (level - a)) / (b - a);
    }
  }

  return 60;
}

type SnowbankPlan = ReturnType<typeof SnowbankRenderer.plan>;
const snowPatterns = new WeakMap<SnowState, Partial<Record<SnowbankFormat, SnowbankPlan>>>();
const bankFormats = new WeakMap<HTMLElement, { state: SnowState; format: SnowbankFormat }>();
const renderedPatterns = new WeakMap<
  HTMLElement,
  { state: SnowState; step: number; format: SnowbankFormat }
>();
const visualGrowth = new WeakMap<SnowState, { from: number; to: number; at: number }>();
const sharedPatterns = new WeakMap<
  SnowState,
  Map<SnowbankFormat, { step: number; path: string }>
>();
const bankPaths = new WeakMap<HTMLElement, SVGPathElement>();
let snowSvgId = 0;

export function displayedProgress(state: SnowState): number {
  const v = visualGrowth.get(state);
  if (!v || v.to !== state.progress) return state.progress;
  const t = Math.max(0, Math.min(1, (performance.now() - v.at) / 500));
  return v.from + (v.to - v.from) * t;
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
  let cache = sharedPatterns.get(state);
  if (!cache) {
    cache = new Map();
    sharedPatterns.set(state, cache);
  }
  const prior = cache.get(format);
  const path =
    step === 0 ? "" : prior?.step === step ? prior.path : createPattern(state, step / 600, format);
  cache.set(format, { step, path });
  let node = bankPaths.get(bank);
  if (!node) {
    const d = bank.ownerDocument;
    const ns = "http://www.w3.org/2000/svg";
    const svg = d.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "12 -19 336 120");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    Object.assign(svg.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      overflow: "hidden",
    });
    const defs = d.createElementNS(ns, "defs");
    const id = "deckscapes-snow-" + ++snowSvgId;
    defs.innerHTML = SnowbankRenderer.gradient.replace('id="snow"', `id="${id}"`);
    node = d.createElementNS(ns, "path");
    node.setAttribute("fill", `url(#${id})`);
    svg.append(defs, node);
    bank.appendChild(svg);
    bankPaths.set(bank, node);
  }
  if (node.getAttribute("d") !== path) node.setAttribute("d", path);
}

export type BankDimensions = { width: number; height?: number };

export function syncBank(
  bank: HTMLElement,
  state: SnowState,
  layer: HTMLElement,
  rect: DOMRect,
  dimensions?: BankDimensions,
) {
  // Reserve border coverage throughout growth without focus-dependent resizing.
  const edge = 3 * state.progress;

  // Cache the layout type for this surface/state. Selection expansion
  // must not randomly replace its hanging arrangement mid-animation.
  const previousFormat = bankFormats.get(bank);

  let format = previousFormat?.format;
  if (previousFormat?.state !== state || !format) {
    const height = dimensions?.height ?? layer.offsetHeight;
    const width = dimensions?.width ?? layer.offsetWidth;
    const ratio = height > 0 ? width / height : rect.width / Math.max(1, rect.height);
    format = ratio >= 1.2 ? "extended" : "portrait";
    bankFormats.set(bank, { state, format });
  }
  syncPattern(bank, state, format);

  if (liveWidthBanks.has(bank)) {
    // Keep the same proportional artwork width and border allowance as the
    // shared cover animates. CSS resolves this against the current layer width,
    // including while navigation temporarily defers accumulation scans.
    const width = `calc(${snowbankWidth}% + ${((2 * edge * snowbankWidth) / 100).toFixed(8)}px)`;
    if (bank.style.width !== width) bank.style.width = width;
    const transform = "translate(-50%, -45%)";
    if (bank.style.transform !== transform) bank.style.transform = transform;
    return;
  }

  // Keep the same uniform expansion around the artwork-contact line.
  const baseWidth = edge > 0 ? Math.max(1, dimensions?.width ?? layer.offsetWidth) : 1;

  const coverageScale = 1 + (2 * edge) / baseWidth;

  const transform = `translate(-50%, -45%) scale(${coverageScale.toFixed(8)})`;

  if (bank.style.transform !== transform) {
    bank.style.transform = transform;
  }
}

function createPattern(state: SnowState, progress: number, format: SnowbankFormat): string {
  return SnowbankRenderer.render(
    getSnowbankPlan(state, format),
    progress,
    format === "portrait" ? 1 : 0,
  );
}

export function refreshPattern(bank: HTMLElement, state: SnowState) {
  const format = bankFormats.get(bank)?.format;
  if (format) syncPattern(bank, state, format);
}

export function measureBank(
  bank: HTMLElement,
  layer: HTMLElement,
  state: SnowState,
): BankDimensions {
  return {
    width: layer.offsetWidth,
    height: bankFormats.get(bank)?.state === state ? undefined : layer.offsetHeight,
  };
}

export function advanceGrowth(state: SnowState, dt: number, intensity: number) {
  const from = displayedProgress(state);
  state.progress = Math.min(1, state.progress + dt / growthDuration(intensity));

  if (from < state.progress)
    visualGrowth.set(state, { from, to: state.progress, at: performance.now() });
}

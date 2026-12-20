import { followCoverWidth, syncBank } from "./snowbank";
import type { Surface } from "./coverMount";

let anchorId = 0;

function listenForTransitions(elements: HTMLElement[], listener: (event: TransitionEvent) => void) {
  const events = ["transitionrun", "transitionend", "transitioncancel"] as const;
  for (const element of elements) {
    for (const event of events) element.addEventListener(event, listener);
  }
  return () => {
    for (const element of elements) {
      for (const event of events) element.removeEventListener(event, listener);
    }
  };
}

// The cover can be nested under a clipping container. Express its bounds in the outer mount's coordinates.
export function positionLayer(host: HTMLElement, mount: HTMLElement, layer: HTMLElement) {
  const h = host.getBoundingClientRect();
  const m = mount.getBoundingClientRect();

  const sx = m.width / Math.max(1, mount.offsetWidth);
  const sy = m.height / Math.max(1, mount.offsetHeight);

  if (sx > 0 && sy > 0) {
    Object.assign(layer.style, {
      left: `${(h.left - m.left) / sx - mount.clientLeft + mount.scrollLeft}px`,
      top: `${(h.top - m.top) / sy - mount.clientTop + mount.scrollTop}px`,
      width: `${h.width / sx}px`,
      height: `${h.height / sy}px`,
    });
  }
  return h;
}

export function trackCover(
  host: HTMLElement,
  sourceMount: HTMLElement,
  surface: Surface,
  deferScan: () => void,
) {
  const { mount, layer } = surface;
  const w = host.ownerDocument.defaultView!;
  const relocated = mount !== sourceMount;
  layer.style.inset = "auto";
  // Both elements move with the recents track. Bind only their local boxes.
  const sharedTrack = !relocated && host.matches(".gh-cap") && mount.matches(".gh-recents-track");
  const anchored =
    sharedTrack &&
    CSS.supports("anchor-name", "--ds-cover") &&
    CSS.supports("left", "anchor(--ds-cover left)") &&
    CSS.supports("width", "anchor-size(--ds-cover width)") &&
    !host.style.getPropertyValue("anchor-name") &&
    w.getComputedStyle(host).getPropertyValue("anchor-name") === "none";

  if (anchored || (sharedTrack && host.style.left && host.style.width)) {
    trackSharedCover(host, surface, anchored, deferScan);
  } else {
    trackSibling(host, sourceMount, surface);
  }
}

function trackSharedCover(
  host: HTMLElement,
  surface: Surface,
  anchored: boolean,
  deferScan: () => void,
) {
  const { mount, layer, bank } = surface;
  const w = host.ownerDocument.defaultView!;
  const name = "--deckscapes-cover-" + ++anchorId;
  const css = w.getComputedStyle(host);
  layer.style.opacity = css.opacity;
  followCoverWidth(bank);

  const follow = () => {
    if (anchored) {
      if (!host.style.getPropertyValue("anchor-name")) {
        host.style.setProperty("anchor-name", name);
      }
    } else {
      if (host.style.left) layer.style.left = host.style.left;
      if (host.style.width) layer.style.width = host.style.width;
    }
    if (host.style.opacity) layer.style.opacity = host.style.opacity;
  };

  if (anchored) {
    layer.style.left = `anchor(${name} left)`;
    layer.style.top = `anchor(${name} top)`;
    layer.style.width = `anchor-size(${name} width)`;
    layer.style.height = `anchor-size(${name} height)`;
    layer.style.transition = "none";
  } else {
    layer.style.top = host.style.top || host.offsetTop + "px";
    layer.style.height = host.style.height || host.offsetHeight + "px";
    layer.style.transition = css.transition;
  }
  follow();
  mount.appendChild(layer);
  syncBank(bank, surface.state, layer, host.getBoundingClientRect());
  const onCoverTransition = (event: TransitionEvent) => {
    if (event.target !== host) return;
    if (event.propertyName === "left" || event.propertyName === "width") {
      deferScan();
    } else if (event.propertyName === "opacity" && !host.style.opacity) {
      layer.style.opacity = w.getComputedStyle(host).opacity;
    }
  };

  let lastLeft = host.style.left;
  let lastWidth = host.style.width;
  let selected = host.matches(".gh-cap-sel");
  const observer = new w.MutationObserver(() => {
    if (host.parentElement !== mount) {
      layer.remove();
      return;
    }
    const nextSelected = host.matches(".gh-cap-sel");
    if (
      host.style.left !== lastLeft ||
      host.style.width !== lastWidth ||
      nextSelected !== selected
    ) {
      lastLeft = host.style.left;
      lastWidth = host.style.width;
      selected = nextSelected;
      deferScan();
    }
    follow();
  });
  surface.observer = observer;
  observer.observe(host, { attributes: true, attributeFilter: ["style", "class"] });

  observer.observe(mount, { childList: true });

  const stop = listenForTransitions([host], onCoverTransition);
  surface.stopTracking = () => {
    stop();
    if (anchored && host.style.getPropertyValue("anchor-name") === name) {
      host.style.removeProperty("anchor-name");
    }
  };
}

function trackSibling(host: HTMLElement, sourceMount: HTMLElement, surface: Surface) {
  const { mount, layer, bank } = surface;
  const w = host.ownerDocument.defaultView!;
  const relocated = mount !== sourceMount;
  const sync = () => {
    if (host.parentElement !== sourceMount || !mount.contains(host)) {
      layer.remove();
      return;
    }

    const style = w.getComputedStyle(host);

    if (relocated) {
      const h = positionLayer(host, mount, layer);
      layer.style.transform = "none";
      layer.style.opacity = style.opacity;
      syncBank(bank, surface.state, layer, h);

      return;
    }

    Object.assign(layer.style, {
      left: host.style.left || `${host.offsetLeft}px`,
      top: host.style.top || `${host.offsetTop}px`,
      width: host.style.width || `${host.offsetWidth}px`,
      height: `${host.offsetHeight}px`,
      transform: style.transform,
      transformOrigin: style.transformOrigin,
      opacity: style.opacity,
    });

    syncBank(bank, surface.state, layer, host.getBoundingClientRect());
  };

  sync();
  // Opacity is synchronized with the host animation separately.
  layer.style.transition = relocated
    ? "none"
    : w.getComputedStyle(host).transition + ", opacity 0s";

  mount.appendChild(layer);

  let sourceAnimation: Animation | undefined;
  let opacityAnimation: Animation | undefined;

  const syncOpacity = () => {
    if (!host.isConnected || !layer.isConnected) return;

    const opacity = w.getComputedStyle(host).opacity;

    const source = host
      .getAnimations()
      .find(
        (animation) =>
          animation.playState === "running" &&
          (animation as CSSTransition).transitionProperty === "opacity",
      );

    if (source && source === sourceAnimation && opacityAnimation) return;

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
      frames.map((frame) => ({
        opacity: frame.opacity as string,
        offset: frame.computedOffset,
        easing: frame.easing,
      })),
      effect.getTiming(),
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

  const onTransition = (event: TransitionEvent) => {
    if (event.target !== host && event.target !== sourceMount) return;

    sync();
    trackGeometry();

    if (event.target === host && event.propertyName === "opacity") {
      syncOpacity();
    }
  };

  const stop = listenForTransitions(relocated ? [host, sourceMount] : [host], onTransition);
  surface.stopTracking = () => {
    stop();
    if (geometryFrame) w.cancelAnimationFrame(geometryFrame);
    opacityAnimation?.cancel();
  };
  const observer = new w.MutationObserver(() => {
    sync();
    syncOpacity();
    trackGeometry();
  });

  syncOpacity();

  surface.observer = observer;
  observer.observe(host, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });

  observer.observe(mount, {
    childList: true,
  });

  if (relocated) {
    observer.observe(sourceMount, {
      attributes: true,
      attributeFilter: ["style", "class"],
      childList: true,
    });
  }
}

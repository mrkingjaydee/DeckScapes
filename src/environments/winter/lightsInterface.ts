import { getGamepadNavigationTrees } from "@decky/ui";

// Adaptive status indicator readability.
// Independent of third-party themes and plugins.
export function startLightsInterface(doc: Document, overlay: HTMLElement): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  const win = view;

  const currentHeaderSelector = ".FlexGrowUniversalSearch.GamepadMode";
  const legacyHeaderSelector = "._1E_SL1bTibeQ3PQRBZoS_-.GamepadMode";

  function findHeader() {
    return doc.querySelector(currentHeaderSelector) ?? doc.querySelector(legacyHeaderSelector);
  }

  let quickAccessDoc: Document | null = null;
  let previewHeader: Element | null = null;
  const foreground = new Set<Element>();

  function clearPreview() {
    previewHeader?.removeAttribute("data-deckscapes-preview-header");
    previewHeader = null;

    for (const el of foreground) {
      el.removeAttribute("data-deckscapes-preview-control");
    }

    foreground.clear();
  }

  function protectForeground(header: Element) {
    if (previewHeader !== header) {
      clearPreview();
      previewHeader = header;
      header.setAttribute("data-deckscapes-preview-header", "");
    }

    const desired = new Set(
      Array.from(header.children).filter((el) => el !== overlay && el.matches(".Panel")),
    );

    for (const el of foreground) {
      if (!desired.has(el)) {
        el.removeAttribute("data-deckscapes-preview-control");
        foreground.delete(el);
      }
    }

    for (const el of desired) {
      if (foreground.has(el)) continue;

      el.setAttribute(
        "data-deckscapes-preview-control",
        win.getComputedStyle(el).position === "static" ? "static" : "",
      );

      foreground.add(el);
    }
  }

  function bindQuickAccess() {
    let next: Document | null = null;
    try {
      next =
        getGamepadNavigationTrees().find(
          (tree: { id?: string } | null | undefined) => tree?.id === "QuickAccess-NA",
        )?.m_Root?.m_element?.ownerDocument ?? null;
    } catch {
      // Keep normal layering if navigation is unavailable.
    }

    if (next === doc) next = null;
    if (next === quickAccessDoc) return;

    quickAccessDoc?.removeEventListener("visibilitychange", schedule);
    quickAccessDoc = next;
    quickAccessDoc?.addEventListener("visibilitychange", schedule);
  }

  function previewAboveHeader(header: Element | null): boolean {
    if (!header?.matches(currentHeaderSelector) || doc.hidden) return false;

    // A transparent header still passes hit testing but hides all its children.
    const css = win.getComputedStyle(header);
    if (css.display === "none" || css.visibility !== "visible" || Number(css.opacity) === 0)
      return false;

    // Active text entry retains the original background placement.
    const focused = doc.activeElement;
    if (
      focused &&
      header.contains(focused) &&
      focused.matches("input, textarea, [contenteditable='true']")
    )
      return false;

    // Menus and dropdowns can intercept hit testing while this header remains
    // visible. Its own bounds distinguish it from a compact status panel.
    const bounds = header.getBoundingClientRect();
    return Boolean(
      bounds.width > 0 &&
        bounds.height > 0 &&
        Math.abs(bounds.left) <= 1 &&
        Math.abs(bounds.right - win.innerWidth) <= 1,
    );
  }

  function ensureMount(header: Element | null) {
    const root = header?.closest(".BasicUI") ?? doc.querySelector(".BasicUI.GamepadMode");
    const preview = root && header && previewAboveHeader(header) ? header : null;

    if (preview) protectForeground(preview);
    else clearPreview();

    // Preview between the header background and foreground controls.
    const target = preview ?? root ?? doc.body;
    if (!target) return;

    const zIndex = preview ? "1" : root ? "5999" : "4999";
    if (overlay.style.zIndex !== zIndex) overlay.style.zIndex = zIndex;
    if (overlay.parentElement !== target) target.appendChild(overlay);
  }

  const legacyStatusSelector = [
    "._1Ka4TMacsEnWHBXCx3gp52",
    "._2HnVd7wV6yVaTiXfrBe3gq:has(svg):not(:has(.avatarHolder))",
    "._3alLbwNuYFj9rbo1Lh31eQ",
    "._1_6kL0vUt78Sy-ZAp63E3e",
    "._1HhLUvHH6BZLIOyOE80TVh",
  ].join(",");

  const marker = "data-deckscapes-adaptive-shadow";

  const style = doc.createElement("style");

  style.textContent = `
    [data-deckscapes-adaptive-shadow],
    [data-deckscapes-adaptive-shadow] span,
    [data-deckscapes-adaptive-shadow] div {
      text-shadow:
        0 1px 2px rgba(0,0,0,.75),
        0 0 1px rgba(0,0,0,.35) !important;
    }

    svg[data-deckscapes-adaptive-shadow],
    [data-deckscapes-adaptive-shadow] svg:not(svg svg) {
      filter:
        drop-shadow(0 1px 2px rgba(0,0,0,.65));
    }

    [data-deckscapes-preview-header] {
      overflow: visible !important;
    }

    [data-deckscapes-preview-header] > [data-deckscapes-preview-control] {
      z-index: 2 !important;
    }

    [data-deckscapes-preview-header] > [data-deckscapes-preview-control="static"] {
      position: relative !important;
    }
  `;

  overlay.appendChild(style);

  const marked = new Set<Element>();

  function alpha(color: string): number {
    if (!color || color === "transparent") return 0;

    const values = color.match(/[0-9.]+%?/g);

    if (color.startsWith("rgba(") && values && values.length === 4) {
      const value = values[3];
      return value.endsWith("%") ? parseFloat(value) / 100 : parseFloat(value);
    }

    return 1;
  }

  function hasProtectiveSurface(el: Element, header: Element): boolean {
    let current: Element | null = el;

    while (current) {
      const css = win.getComputedStyle(current);

      if (alpha(css.backgroundColor) >= 0.18) return true;

      if (css.backgroundImage !== "none") return true;

      const blur = css.getPropertyValue("backdrop-filter").trim();

      if (blur && blur !== "none") return true;

      if (current === header) break;
      current = current.parentElement;
    }

    return false;
  }

  let watchedHeader: Element | null | undefined;

  function onHeaderFade(event: TransitionEvent) {
    if (event.target === watchedHeader && event.propertyName === "opacity") schedule();
  }

  function refresh() {
    const desired = new Set<Element>();
    const header = findHeader();
    bindQuickAccess();
    ensureMount(header);

    if (watchedHeader !== header) {
      watchedHeader = header;
      observer.disconnect();
      observer.observe(doc.body, { childList: true, subtree: true });
      if (header) {
        observer.observe(header, {
          attributes: true,
          attributeFilter: ["class", "style"],
        });
      }
    }

    if (header) {
      // Recognize foreground SVG icons and text in the current header
      // without relying on Steam's randomized internal class names.
      const elements = header.matches(currentHeaderSelector)
        ? Array.from(header.querySelectorAll("svg:not(svg svg), span, div")).filter((el) => {
            if (el.closest(".avatarHolder")) return false;
            if (el.matches("svg")) return true;
            return Array.from(el.childNodes).some(
              (node) => node.nodeType === 3 && Boolean(node.textContent?.trim()),
            );
          })
        : Array.from(header.querySelectorAll(legacyStatusSelector));

      for (const el of elements) {
        const css = win.getComputedStyle(el);
        const bounds = el.getBoundingClientRect();

        if (!bounds.width || !bounds.height) continue;
        if (css.display === "none" || css.visibility === "hidden" || Number(css.opacity) === 0)
          continue;

        if (!hasProtectiveSurface(el, header)) desired.add(el);
      }
    }

    for (const el of marked) {
      if (!desired.has(el)) {
        el.removeAttribute(marker);
        marked.delete(el);
      }
    }

    for (const el of desired) {
      if (!marked.has(el)) {
        el.setAttribute(marker, "");
        marked.add(el);
      }
    }
  }

  // Reevaluate on interface changes, not every frame.
  let pending = 0;

  function schedule() {
    if (pending) return;

    pending = win.requestAnimationFrame(() => {
      pending = 0;
      refresh();
    });
  }

  const observer = new MutationObserver((records) => {
    const relevant = records.some(
      (record) =>
        !overlay.contains(record.target) &&
        (!overlay.isConnected ||
          !watchedHeader?.isConnected ||
          watchedHeader.contains(record.target) ||
          record.target.contains(watchedHeader)),
    );

    if (relevant) schedule();
  });

  doc.addEventListener("transitionend", onHeaderFade, true);
  doc.addEventListener("transitioncancel", onHeaderFade, true);
  win.addEventListener("resize", schedule);
  win.addEventListener("focus", schedule);
  win.addEventListener("blur", schedule);
  doc.addEventListener("focusin", schedule);
  doc.addEventListener("focusout", schedule);
  doc.addEventListener("visibilitychange", schedule);

  refresh();

  return () => {
    observer.disconnect();
    clearPreview();

    if (pending) win.cancelAnimationFrame(pending);

    quickAccessDoc?.removeEventListener("visibilitychange", schedule);
    quickAccessDoc = null;
    doc.removeEventListener("transitionend", onHeaderFade, true);
    doc.removeEventListener("transitioncancel", onHeaderFade, true);
    win.removeEventListener("resize", schedule);
    win.removeEventListener("focus", schedule);
    win.removeEventListener("blur", schedule);
    doc.removeEventListener("focusin", schedule);
    doc.removeEventListener("focusout", schedule);
    doc.removeEventListener("visibilitychange", schedule);

    for (const el of marked) el.removeAttribute(marker);

    marked.clear();
    style.remove();
  };
}

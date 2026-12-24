/* No dependencies. Include CSS before initializing. */
(function (global) {
  "use strict";
  const script = document.currentScript;
  const defaultBase = new URL("./assets/", script ? script.src : location.href).href;
  const states = {
    default: [5, 2, "default"],
    pointer: [11, 2, "pointer"],
    pressed: [6, 7, "pointer"],
    text: [16, 16, "text"],
    grab: [16, 16, "grab"],
    grabbing: [16, 16, "grabbing"],
    "not-allowed": [16, 16, "not-allowed"],
    help: [5, 7, "help"],
    crosshair: [16, 16, "crosshair"],
    "resize-ew": [16, 16, "ew-resize"],
    "resize-ns": [16, 16, "ns-resize"],
    loading: [2, 3, "progress"],
  };
  let active = null;
  function init(options = {}) {
    if (active) active.destroy();
    const root = document.documentElement;
    const fine = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const contrast = matchMedia("(forced-colors: active)");
    const base = new URL(options.baseUrl || defaultBase, document.baseURI).href.replace(
      /\/?$/,
      "/",
    );
    const urls = {};
    for (const [state, [x, y, fallback]] of Object.entries(states)) {
      const png = new URL("cursor-" + state + ".png", base).href;
      urls[state] = 'url("' + png + '") ' + x + " " + y + ", " + fallback;
      const preload = new Image();
      preload.src = png;
    }
    let enabled = options.enabled !== false,
      loading = false,
      down = false;
    let drag = false,
      inside = false,
      target = null,
      x = 0,
      y = 0,
      destroyed = false;
    const cleanups = [],
      timers = new Set(),
      bursts = new Set();
    const spinner = document.createElement("span");
    spinner.className = "aq-cursor-fx aq-cursor-loading";
    spinner.setAttribute("aria-hidden", "true");
    spinner.hidden = true;
    spinner.style.backgroundImage = 'url("' + new URL("effect-loading-sheet.png", base).href + '")';
    document.body.appendChild(spinner);
    function resolve() {
      if (loading) return "loading";
      if (!target || !target.closest) return "default";
      if (target.closest('[disabled], [aria-disabled="true"]')) return "not-allowed";
      if (target.closest('[aria-busy="true"]')) return "loading";
      if (drag) return "grabbing";
      const explicit = target.closest("[data-cursor]");
      if (explicit && explicit.dataset.cursor in states) {
        const state = explicit.dataset.cursor;
        if (down && state === "grab") return "grabbing";
        if (down && (state === "default" || state === "pointer")) return "pressed";
        return state;
      }
      if (
        target.closest(
          'textarea, [contenteditable=""], [contenteditable="true"], input:not([type]), input[type="text"], input[type="email"], input[type="password"], input[type="search"], input[type="url"], input[type="tel"], input[type="number"]',
        )
      )
        return "text";
      if (target.closest('[draggable="true"]')) return down ? "grabbing" : "grab";
      if (
        target.closest(
          'a[href], button, select, summary, label[for], [role="button"], input[type="checkbox"], input[type="radio"], input[type="range"], input[type="submit"], input[type="button"]',
        )
      )
        return down ? "pressed" : "pointer";
      return down ? "pressed" : "default";
    }
    function clearBursts() {
      for (const b of bursts) b.remove();
      bursts.clear();
    }
    function sync() {
      const available = enabled && fine.matches && !contrast.matches;
      if (available) root.setAttribute("data-aq-cursor-on", "");
      else {
        root.removeAttribute("data-aq-cursor-on");
        clearBursts();
      }
      const state = resolve();
      root.dataset.aqCursorState = state;
      root.style.setProperty("--aq-cursor", urls[state]);
      spinner.hidden = !available || !inside || state !== "loading";
      spinner.style.left = x + 12 + "px";
      spinner.style.top = y + 12 + "px";
    }
    function listen(el, event, fn, opts) {
      el.addEventListener(event, fn, opts);
      cleanups.push(() => el.removeEventListener(event, fn, opts));
    }
    function update(e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return false;
      inside = true;
      x = e.clientX;
      y = e.clientY;
      target = document.elementFromPoint(x, y) || e.target;
      return true;
    }
    function burst() {
      if (
        !enabled ||
        !fine.matches ||
        reduced.matches ||
        contrast.matches ||
        bursts.size >= 12 ||
        ["not-allowed", "loading"].includes(resolve())
      )
        return;
      const b = document.createElement("span");
      b.className = "aq-cursor-fx aq-cursor-click";
      b.setAttribute("aria-hidden", "true");
      b.style.backgroundImage = 'url("' + new URL("effect-click-sheet.png", base).href + '")';
      b.style.left = x - 32 + "px";
      b.style.top = y - 32 + "px";
      document.body.appendChild(b);
      bursts.add(b);
      const id = setTimeout(() => {
        b.remove();
        bursts.delete(b);
        timers.delete(id);
      }, 400);
      timers.add(id);
    }
    listen(
      document,
      "pointermove",
      (e) => {
        if (update(e)) sync();
      },
      { passive: true },
    );
    listen(
      document,
      "pointerover",
      (e) => {
        if (update(e)) sync();
      },
      { passive: true },
    );
    listen(
      document,
      "pointerdown",
      (e) => {
        if (e.button !== 0 || !update(e)) return;
        burst();
        down = true;
        sync();
      },
      { passive: true },
    );
    listen(
      global,
      "pointerup",
      () => {
        down = false;
        drag = false;
        sync();
      },
      { passive: true },
    );
    listen(
      global,
      "pointercancel",
      () => {
        down = false;
        drag = false;
        sync();
      },
      { passive: true },
    );
    listen(document, "dragstart", () => {
      drag = true;
      sync();
    });
    listen(document, "dragend", () => {
      drag = false;
      down = false;
      sync();
    });
    listen(document, "pointerout", (e) => {
      if (!e.relatedTarget) {
        inside = false;
        down = false;
        drag = false;
        sync();
      }
    });
    listen(global, "blur", () => {
      inside = false;
      down = false;
      drag = false;
      sync();
    });
    listen(
      global,
      "scroll",
      () => {
        if (inside) {
          target = document.elementFromPoint(x, y);
          sync();
        }
      },
      { passive: true, capture: true },
    );
    listen(fine, "change", sync);
    listen(contrast, "change", sync);
    listen(reduced, "change", () => {
      if (reduced.matches) clearBursts();
    });
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        "aria-busy",
        "disabled",
        "aria-disabled",
        "data-cursor",
        "draggable",
        "contenteditable",
      ],
    });
    const oldValue = root.style.getPropertyValue("--aq-cursor");
    const oldPriority = root.style.getPropertyPriority("--aq-cursor");
    const controller = {
      setLoading(value) {
        if (destroyed) return;
        loading = Boolean(value);
        sync();
      },
      setEnabled(value) {
        if (destroyed) return;
        enabled = Boolean(value);
        sync();
      },
      getState() {
        return { enabled, loading, state: resolve() };
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cleanups.forEach((fn) => fn());
        observer.disconnect();
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        clearBursts();
        spinner.remove();
        root.removeAttribute("data-aq-cursor-on");
        delete root.dataset.aqCursorState;
        if (oldValue) root.style.setProperty("--aq-cursor", oldValue, oldPriority);
        else root.style.removeProperty("--aq-cursor");
        if (active === controller) active = null;
      },
    };
    active = controller;
    sync();
    return controller;
  }
  global.AwsQuestCursor = { init };
})(window);

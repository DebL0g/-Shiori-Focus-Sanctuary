// Zen mode: a small Hyprland-style "dwindle" tiling window manager.
// Every new window splits the focused one (side-by-side if it is wide,
// stacked if it is tall). Gaps, an animated gradient border on the active
// window, focus-follows-mouse, draggable splits and Alt keybinds.
window.ShioriZen = (() => {
  const { bus, state, $, toast } = window.Shiori;
  const storage = window.ShioriStorage;
  const creative = window.ShioriCreative;

  const GAP_OUT = 18; // gap to the screen edge
  const GAP_IN = 12; // gap between windows

  const WINDOWS = {
    art: { el: $("art-stage"), label: "Artwork", key: "1" },
    timer: { el: $("focus-console"), label: "Timer", key: "2" },
    sound: { el: $("zen-win-sound"), label: "Sound", key: "3" },
    gallery: { el: $("zen-win-gallery"), label: "Gallery", key: "4" },
    stats: { el: $("zen-win-stats"), label: "Rhythm", key: "5" },
  };

  const shell = $("app-shell");
  const container = $("sanctuary-grid");
  const dock = $("zen-dock");
  const handleLayer = $("zen-handles");

  let root = null; // tiling tree
  let focused = null; // window name
  let fullscreen = null; // window name shown alone
  let active = false;

  // ---------------------------------------------------------------- tree helpers
  const leaf = (win) => ({ type: "leaf", win });
  function findLeaf(node, win, parent = null) {
    if (!node) return null;
    if (node.type === "leaf") return node.win === win ? { node, parent } : null;
    return findLeaf(node.a, win, node) || findLeaf(node.b, win, node);
  }
  function leaves(node, out = []) {
    if (!node) return out;
    if (node.type === "leaf") out.push(node.win);
    else { leaves(node.a, out); leaves(node.b, out); }
    return out;
  }
  const isOpen = (win) => Boolean(findLeaf(root, win));

  // ---------------------------------------------------------------- layout math
  let rects = {}; // win -> {x,y,w,h}
  let splits = []; // [{node, dir, x, y, w, h}] for drag handles

  function layoutNode(node, x, y, w, h) {
    if (node.type === "leaf") { rects[node.win] = { x, y, w, h }; return; }
    if (node.dir === "h") {
      const aw = Math.round((w - GAP_IN) * node.ratio);
      layoutNode(node.a, x, y, aw, h);
      layoutNode(node.b, x + aw + GAP_IN, y, w - aw - GAP_IN, h);
      splits.push({ node, dir: "h", x: x + aw, y, w: GAP_IN, h, span: w - GAP_IN, origin: x });
    } else {
      const ah = Math.round((h - GAP_IN) * node.ratio);
      layoutNode(node.a, x, y, w, ah);
      layoutNode(node.b, x, y + ah + GAP_IN, w, h - ah - GAP_IN);
      splits.push({ node, dir: "v", x, y: y + ah, w, h: GAP_IN, span: h - GAP_IN, origin: y });
    }
  }

  function bounds() {
    const r = container.getBoundingClientRect();
    return { x: GAP_OUT, y: GAP_OUT, w: Math.max(200, r.width - GAP_OUT * 2), h: Math.max(160, r.height - GAP_OUT * 2) };
  }

  function apply({ animate = true } = {}) {
    rects = {};
    splits = [];
    const b = bounds();
    if (root) layoutNode(root, b.x, b.y, b.w, b.h);

    Object.entries(WINDOWS).forEach(([name, def]) => {
      const elw = def.el;
      const open = isOpen(name);
      elw.classList.toggle("zen-open", open);
      elw.classList.toggle("zen-focused", open && name === focused);
      elw.classList.toggle("zen-no-anim", !animate);
      if (!open) return;
      let r = rects[name];
      const hiddenByFs = fullscreen && fullscreen !== name;
      if (fullscreen === name) r = b;
      elw.classList.toggle("zen-fs-hidden", Boolean(hiddenByFs));
      elw.style.left = `${r.x}px`;
      elw.style.top = `${r.y}px`;
      elw.style.width = `${r.w}px`;
      elw.style.height = `${r.h}px`;
      elw.dataset.zenShape = r.w / r.h > 1.35 ? "wide" : r.h / r.w > 1.35 ? "tall" : "square";
    });

    renderHandles();
    renderDock();
    // Let the pixel art re-wrap around the moving windows during the animation
    const t0 = performance.now();
    const follow = () => {
      creative.refreshPanels();
      if (performance.now() - t0 < 480) requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    bus.emit("zen:layout");
  }

  function renderHandles() {
    handleLayer.innerHTML = "";
    if (fullscreen) return;
    splits.forEach((s) => {
      const hnd = document.createElement("div");
      hnd.className = `zen-split-handle ${s.dir}`;
      hnd.style.left = `${s.x}px`;
      hnd.style.top = `${s.y}px`;
      hnd.style.width = `${s.w}px`;
      hnd.style.height = `${s.h}px`;
      hnd.addEventListener("pointerdown", (e) => startDrag(e, s, hnd));
      hnd.addEventListener("dblclick", () => { s.node.ratio = 0.5; apply(); save(); });
      handleLayer.appendChild(hnd);
    });
  }

  function startDrag(e, s, hnd) {
    e.preventDefault();
    hnd.setPointerCapture(e.pointerId);
    shell.classList.add("zen-resizing");
    const cRect = container.getBoundingClientRect();
    const move = (ev) => {
      const pos = s.dir === "h" ? ev.clientX - cRect.left : ev.clientY - cRect.top;
      s.node.ratio = Math.max(0.18, Math.min(0.82, (pos - s.origin) / s.span));
      apply({ animate: false });
    };
    const up = () => {
      hnd.removeEventListener("pointermove", move);
      hnd.removeEventListener("pointerup", up);
      shell.classList.remove("zen-resizing");
      apply();
      save();
    };
    hnd.addEventListener("pointermove", move);
    hnd.addEventListener("pointerup", up);
  }

  // ---------------------------------------------------------------- window ops
  function open(win) {
    if (!WINDOWS[win]) return;
    if (isOpen(win)) { focus(win); return; }
    fullscreen = null;
    if (!root) {
      root = leaf(win);
    } else {
      const targetName = focused && isOpen(focused) ? focused : leaves(root).slice(-1)[0];
      const found = findLeaf(root, targetName);
      const r = rects[targetName] || bounds();
      const split = {
        type: "split",
        dir: r.w >= r.h ? "h" : "v",
        ratio: 0.5,
        a: { ...found.node },
        b: leaf(win),
      };
      // Replace the target leaf in place with the new split
      Object.keys(found.node).forEach((k) => delete found.node[k]);
      Object.assign(found.node, split);
    }
    focused = win;
    const elw = WINDOWS[win].el;
    elw.classList.remove("zen-pop");
    void elw.offsetWidth;
    elw.classList.add("zen-pop");
    bus.emit("zen:open", win);
    apply();
    save();
  }

  function close(win) {
    const found = findLeaf(root, win);
    if (!found) return;
    if (leaves(root).length === 1) { toast("Zen keeps at least one window — press Esc to leave Zen"); return; }
    const { parent } = found;
    const sibling = parent.a === found.node ? parent.b : parent.a;
    Object.keys(parent).forEach((k) => delete parent[k]);
    Object.assign(parent, sibling);
    if (fullscreen === win) fullscreen = null;
    if (focused === win) focused = leaves(root)[0];
    apply();
    save();
  }

  function toggle(win) {
    if (!isOpen(win)) open(win);
    else if (focused !== win) focus(win);
    else close(win);
  }

  function focus(win) {
    if (!isOpen(win) || focused === win) return;
    focused = win;
    Object.entries(WINDOWS).forEach(([n, d]) => d.el.classList.toggle("zen-focused", n === win && isOpen(n)));
    renderDock();
  }

  function neighbour(dir) {
    const from = rects[focused];
    if (!from) return null;
    const cx = from.x + from.w / 2, cy = from.y + from.h / 2;
    let best = null, bestScore = Infinity;
    leaves(root).forEach((n) => {
      if (n === focused) return;
      const r = rects[n];
      const x = r.x + r.w / 2, y = r.y + r.h / 2;
      const dx = x - cx, dy = y - cy;
      const ok = dir === "left" ? dx < -4 : dir === "right" ? dx > 4 : dir === "up" ? dy < -4 : dy > 4;
      if (!ok) return;
      const primary = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
      const secondary = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2;
      if (score < bestScore) { bestScore = score; best = n; }
    });
    return best;
  }

  function swap(dir) {
    const other = neighbour(dir);
    if (!other) return;
    const a = findLeaf(root, focused).node;
    const b = findLeaf(root, other).node;
    [a.win, b.win] = [b.win, a.win];
    apply();
    save();
  }

  function toggleSplit() {
    const found = findLeaf(root, focused);
    if (!found?.parent) return;
    found.parent.dir = found.parent.dir === "h" ? "v" : "h";
    apply();
    save();
  }

  function toggleFullscreen() {
    if (!focused) return;
    fullscreen = fullscreen === focused ? null : focused;
    apply();
  }

  function resetLayout() {
    root = null;
    focused = null;
    fullscreen = null;
    open("art");
    open("timer");
  }

  // ---------------------------------------------------------------- persistence
  function serialize(node) {
    if (!node) return null;
    if (node.type === "leaf") return { w: node.win };
    return { d: node.dir, r: Math.round(node.ratio * 1000) / 1000, a: serialize(node.a), b: serialize(node.b) };
  }
  function deserialize(o) {
    if (!o) return null;
    if (o.w) return WINDOWS[o.w] ? leaf(o.w) : null;
    const a = deserialize(o.a), b = deserialize(o.b);
    if (!a || !b) return a || b;
    return { type: "split", dir: o.d === "v" ? "v" : "h", ratio: Math.max(0.18, Math.min(0.82, o.r || 0.5)), a, b };
  }
  const save = () => storage.setPref("zenLayout", { tree: serialize(root), focused });

  // ---------------------------------------------------------------- dock
  function renderDock() {
    dock.querySelectorAll("[data-zen-win]").forEach((btn) => {
      const n = btn.dataset.zenWin;
      btn.classList.toggle("open", isOpen(n));
      btn.classList.toggle("active", n === focused);
      btn.setAttribute("aria-pressed", String(isOpen(n)));
    });
  }

  dock.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-zen-win]");
    if (btn) toggle(btn.dataset.zenWin);
  });

  // Focus follows mouse (Hyprland default)
  Object.entries(WINDOWS).forEach(([name, def]) => {
    def.el.addEventListener("pointerenter", () => { if (active && !shell.classList.contains("zen-resizing")) focus(name); });
    def.el.addEventListener("pointerdown", () => { if (active) focus(name); });
    def.el.querySelector("[data-zen-close]")?.addEventListener("click", () => close(name));
  });

  // ---------------------------------------------------------------- enter / exit
  let resizeObs = null;
  function enter() {
    if (active) return;
    active = true;
    state.zen = true;
    shell.classList.add("zen-mode");
    dock.classList.remove("hidden");
    $("zen-bottom-vis").classList.remove("hidden");
    creative.setZenBoost(true);

    const saved = storage.getPrefs().zenLayout;
    root = deserialize(saved?.tree);
    if (!root) { resetLayout(); }
    else {
      focused = saved.focused && isOpen(saved.focused) ? saved.focused : leaves(root)[0];
      leaves(root).forEach((n) => bus.emit("zen:open", n));
      requestAnimationFrame(() => apply({ animate: false }));
    }
    resizeObs = new ResizeObserver(() => apply({ animate: false }));
    resizeObs.observe(container);
    bus.emit("zen:change", true);
  }

  function exit() {
    if (!active) return;
    active = false;
    state.zen = false;
    resizeObs?.disconnect();
    shell.classList.remove("zen-mode", "zen-resizing");
    dock.classList.add("hidden");
    $("zen-bottom-vis").classList.add("hidden");
    handleLayer.innerHTML = "";
    Object.values(WINDOWS).forEach((d) => {
      d.el.classList.remove("zen-open", "zen-focused", "zen-pop", "zen-fs-hidden", "zen-no-anim");
      d.el.removeAttribute("style");
      delete d.el.dataset.zenShape;
    });
    creative.setZenBoost(false);
    setTimeout(() => creative.refreshPanels(), 60);
    bus.emit("zen:change", false);
  }

  // ---------------------------------------------------------------- keybinds
  // Alt stands in for Hyprland's Super key (Windows reserves Win+... shortcuts)
  function handleKey(e) {
    if (!active) return false;
    if (e.key === "Escape") {
      if (fullscreen) { fullscreen = null; apply(); return true; }
      exit();
      return true;
    }
    if (!e.altKey) return false;
    const k = e.key.toLowerCase();
    const dirMap = { arrowleft: "left", arrowright: "right", arrowup: "up", arrowdown: "down", h: "left", l: "right", k: "up", j: "down" };
    if (dirMap[k] && k.startsWith("arrow")) {
      if (e.shiftKey) swap(dirMap[k]);
      else { const n = neighbour(dirMap[k]); if (n) focus(n); }
      return true;
    }
    if (k === "q" || k === "w") { close(focused); return true; }
    if (k === "f") { toggleFullscreen(); return true; }
    if (k === "s") { toggleSplit(); return true; }
    if (k === "r") { resetLayout(); return true; }
    const byKey = Object.entries(WINDOWS).find(([, d]) => d.key === e.key);
    if (byKey) { toggle(byKey[0]); return true; }
    return false;
  }

  return {
    enter,
    exit,
    toggle: () => (active ? exit() : enter()),
    isActive: () => active,
    open,
    handleKey,
  };
})();

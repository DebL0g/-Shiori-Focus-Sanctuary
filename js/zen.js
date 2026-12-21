// Zen mode: supports both Hyprland-style "dwindle" tiling and Niri-style
// scrollable column/tabbing strips. Gaps, animated active-window border,
// draggable splits/widths, focus-follows-mouse, and Alt keybinds.
window.ShioriZen = (() => {
  const { bus, state, $, toast } = window.Shiori;
  const storage = window.ShioriStorage;
  const creative = window.ShioriCreative;

  const GAP_PRESETS = {
    compact: { out: 10, inn: 8 },
    cozy: { out: 18, inn: 12 },
    spacious: { out: 26, inn: 18 },
  };
  const NIRI_WIDTH_STEPS = [0.5, 0.66, 0.85, 1.0];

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

  let root = null; // Hyprland dwindle tiling tree
  let niriCols = []; // Niri scrollable columns: [{ win, width }]
  let focused = null; // window name
  let fullscreen = null; // window name shown alone
  let active = false;

  // Preferences (loaded from shiori.prefs.v1)
  function readZenPrefs() {
    const p = storage.getPrefs();
    return {
      style: p.zenStyle === "niri" ? "niri" : "hyprland",
      niriWidth: NIRI_WIDTH_STEPS.includes(Number(p.zenNiriWidth)) ? Number(p.zenNiriWidth) : 0.66,
      gaps: GAP_PRESETS[p.zenGaps] ? p.zenGaps : "cozy",
      focusHover: p.zenFocusHover !== false,
      showBorder: p.zenShowBorder !== false,
      showVis: p.zenShowVis !== false,
    };
  }
  let prefs = readZenPrefs();
  const gaps = () => GAP_PRESETS[prefs.gaps] || GAP_PRESETS.cozy;

  // ---------------------------------------------------------------- tree & column helpers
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
  function openList() {
    return prefs.style === "niri" ? niriCols.map((c) => c.win) : leaves(root);
  }
  function isOpen(win) {
    return prefs.style === "niri"
      ? niriCols.some((c) => c.win === win)
      : Boolean(findLeaf(root, win));
  }

  function syncNiriFromTree() {
    const wins = leaves(root);
    const existing = new Map(niriCols.map((c) => [c.win, c.width]));
    niriCols = (wins.length ? wins : ["art", "timer"]).map((w) => ({
      win: w,
      width: existing.get(w) || prefs.niriWidth,
    }));
  }

  function syncTreeFromNiri() {
    const wins = niriCols.map((c) => c.win);
    root = null;
    for (const w of (wins.length ? wins : ["art", "timer"])) {
      if (!root) root = leaf(w);
      else root = { type: "split", dir: "h", ratio: 0.5, a: root, b: leaf(w) };
    }
  }

  // ---------------------------------------------------------------- layout math
  let rects = {}; // win -> {x,y,w,h}
  let splits = []; // Hyprland drag handles
  let niriHandles = []; // Niri column edge resize handles

  function layoutNode(node, x, y, w, h, gapIn) {
    if (node.type === "leaf") { rects[node.win] = { x, y, w, h }; return; }
    if (node.dir === "h") {
      const aw = Math.round((w - gapIn) * node.ratio);
      layoutNode(node.a, x, y, aw, h, gapIn);
      layoutNode(node.b, x + aw + gapIn, y, w - aw - gapIn, h, gapIn);
      splits.push({ node, dir: "h", x: x + aw, y, w: gapIn, h, span: w - gapIn, origin: x });
    } else {
      const ah = Math.round((h - gapIn) * node.ratio);
      layoutNode(node.a, x, y, w, ah, gapIn);
      layoutNode(node.b, x, y + ah + gapIn, w, h - ah - gapIn, gapIn);
      splits.push({ node, dir: "v", x, y: y + ah, w, h: gapIn, span: h - gapIn, origin: y });
    }
  }

  function layoutNiri(b, gapIn) {
    if (!niriCols.length) return;
    const widths = niriCols.map((c) => {
      const frac = Math.max(0.32, Math.min(1, c.width || prefs.niriWidth));
      return Math.round(b.w * frac);
    });
    const positions = [];
    let cur = 0;
    for (let i = 0; i < niriCols.length; i++) {
      positions.push(cur);
      cur += widths[i] + gapIn;
    }
    const totalW = Math.max(0, cur - gapIn);
    let focusIdx = niriCols.findIndex((c) => c.win === focused);
    if (focusIdx < 0) focusIdx = 0;

    // Classic Niri camera: center the focused column, or center the whole strip if it all fits
    let offset = 0;
    if (totalW <= b.w) {
      offset = Math.round((b.w - totalW) / 2);
    } else {
      const focusCenter = positions[focusIdx] + widths[focusIdx] / 2;
      offset = Math.round(b.w / 2 - focusCenter);
      // Soft clamp: allow a small peek margin on ends without leaving huge voids
      const minOffset = b.w - totalW;
      offset = Math.max(minOffset, Math.min(0, offset));
    }

    for (let i = 0; i < niriCols.length; i++) {
      const col = niriCols[i];
      const x = b.x + positions[i] + offset;
      const w = widths[i];
      rects[col.win] = { x, y: b.y, w, h: b.h };
      if (col.win === focused && !fullscreen) {
        niriHandles.push({ col, x: x + w, y: b.y, w: Math.max(10, gapIn), h: b.h, fullW: b.w, colLeft: x });
      }
    }
  }

  function bounds() {
    const r = container.getBoundingClientRect();
    const g = gaps();
    const topPad = g.out + 38; // clear the floating zen dock
    const bottomPad = prefs.showVis ? g.out + 32 : g.out;
    return {
      x: g.out,
      y: topPad,
      w: Math.max(220, r.width - g.out * 2),
      h: Math.max(160, r.height - topPad - bottomPad),
    };
  }

  function apply({ animate = true } = {}) {
    if (!active) return;
    rects = {};
    splits = [];
    niriHandles = [];
    const b = bounds();
    const g = gaps();

    shell.classList.toggle("zen-niri", prefs.style === "niri");
    shell.classList.toggle("zen-no-border", !prefs.showBorder);
    $("zen-bottom-vis").classList.toggle("hidden", !prefs.showVis);

    if (prefs.style === "niri") {
      layoutNiri(b, g.inn);
    } else if (root) {
      layoutNode(root, b.x, b.y, b.w, b.h, g.inn);
    }

    Object.entries(WINDOWS).forEach(([name, def]) => {
      const elw = def.el;
      const open = isOpen(name);
      elw.classList.toggle("zen-open", open);
      elw.classList.toggle("zen-focused", open && name === focused);
      elw.classList.toggle("zen-no-anim", !animate);
      if (!open) return;
      let r = rects[name] || b;
      const hiddenByFs = fullscreen && fullscreen !== name;
      if (fullscreen === name) r = b;
      // In Niri mode, mark columns peeking off-screen so they dim gracefully
      const offscreen = prefs.style === "niri" && !fullscreen && (r.x + r.w < b.x + 24 || r.x > b.x + b.w - 24);
      elw.classList.toggle("zen-fs-hidden", Boolean(hiddenByFs));
      elw.classList.toggle("zen-niri-peek", Boolean(offscreen));
      elw.style.left = `${r.x}px`;
      elw.style.top = `${r.y}px`;
      elw.style.width = `${r.w}px`;
      elw.style.height = `${r.h}px`;
      elw.dataset.zenShape = r.w / r.h > 1.35 ? "wide" : r.h / r.w > 1.35 ? "tall" : "square";
    });

    renderHandles();
    renderDock();

    const t0 = performance.now();
    const follow = () => {
      creative.refreshPanels();
      if (performance.now() - t0 < (animate ? 440 : 60)) requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    bus.emit("zen:layout");
  }

  function renderHandles() {
    handleLayer.innerHTML = "";
    if (fullscreen) return;
    if (prefs.style === "niri") {
      niriHandles.forEach((h) => {
        const hnd = document.createElement("div");
        hnd.className = "zen-split-handle h";
        hnd.title = "Drag to resize column width (double-click to cycle)";
        hnd.style.left = `${h.x}px`;
        hnd.style.top = `${h.y}px`;
        hnd.style.width = `${h.w}px`;
        hnd.style.height = `${h.h}px`;
        hnd.addEventListener("pointerdown", (e) => startNiriDrag(e, h, hnd));
        hnd.addEventListener("dblclick", () => cycleNiriWidth());
        handleLayer.appendChild(hnd);
      });
      return;
    }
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

  function startNiriDrag(e, h, hnd) {
    e.preventDefault();
    hnd.setPointerCapture(e.pointerId);
    shell.classList.add("zen-resizing");
    const startX = e.clientX;
    const startW = h.col.width || prefs.niriWidth;
    const move = (ev) => {
      const dx = ev.clientX - startX;
      h.col.width = Math.max(0.35, Math.min(1, startW + dx / Math.max(200, h.fullW)));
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

    if (prefs.style === "niri") {
      const focusIdx = niriCols.findIndex((c) => c.win === focused);
      const col = { win, width: prefs.niriWidth };
      if (focusIdx >= 0) niriCols.splice(focusIdx + 1, 0, col);
      else niriCols.push(col);
    } else {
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
        Object.keys(found.node).forEach((k) => delete found.node[k]);
        Object.assign(found.node, split);
      }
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
    if (!isOpen(win)) return;
    if (openList().length === 1) {
      toast("Zen keeps at least one window — press Esc to leave Zen");
      return;
    }

    if (prefs.style === "niri") {
      const idx = niriCols.findIndex((c) => c.win === win);
      if (idx < 0) return;
      niriCols.splice(idx, 1);
      if (fullscreen === win) fullscreen = null;
      if (focused === win) focused = niriCols[Math.min(idx, niriCols.length - 1)]?.win || null;
    } else {
      const found = findLeaf(root, win);
      if (!found) return;
      const { parent } = found;
      const sibling = parent.a === found.node ? parent.b : parent.a;
      Object.keys(parent).forEach((k) => delete parent[k]);
      Object.assign(parent, sibling);
      if (fullscreen === win) fullscreen = null;
      if (focused === win) focused = leaves(root)[0];
    }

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
    if (prefs.style === "niri") {
      apply();
    } else {
      Object.entries(WINDOWS).forEach(([n, d]) => d.el.classList.toggle("zen-focused", n === win && isOpen(n)));
      renderDock();
    }
    save();
  }

  function neighbour(dir) {
    if (prefs.style === "niri") {
      const idx = niriCols.findIndex((c) => c.win === focused);
      if (idx < 0) return null;
      if (dir === "left" || dir === "up") return niriCols[Math.max(0, idx - 1)]?.win || null;
      if (dir === "right" || dir === "down") return niriCols[Math.min(niriCols.length - 1, idx + 1)]?.win || null;
      return null;
    }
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
    if (prefs.style === "niri") {
      const idx = niriCols.findIndex((c) => c.win === focused);
      if (idx < 0) return;
      const target = dir === "left" ? idx - 1 : dir === "right" ? idx + 1 : -1;
      if (target < 0 || target >= niriCols.length) return;
      [niriCols[idx], niriCols[target]] = [niriCols[target], niriCols[idx]];
      apply();
      save();
      return;
    }
    const other = neighbour(dir);
    if (!other) return;
    const a = findLeaf(root, focused).node;
    const b = findLeaf(root, other).node;
    [a.win, b.win] = [b.win, a.win];
    apply();
    save();
  }

  function toggleSplit() {
    if (prefs.style === "niri") { cycleNiriWidth(); return; }
    const found = findLeaf(root, focused);
    if (!found?.parent) return;
    found.parent.dir = found.parent.dir === "h" ? "v" : "h";
    apply();
    save();
  }

  function cycleNiriWidth() {
    if (prefs.style !== "niri") return;
    const col = niriCols.find((c) => c.win === focused);
    if (!col) return;
    const cur = col.width || prefs.niriWidth;
    const next = NIRI_WIDTH_STEPS.find((w) => w > cur + 0.03) || NIRI_WIDTH_STEPS[0];
    col.width = next;
    apply();
    save();
    toast(`Column width: ${Math.round(next * 100)}%${next === 1 ? " (Tabbed)" : ""}`);
  }

  function toggleFullscreen() {
    if (!focused) return;
    fullscreen = fullscreen === focused ? null : focused;
    apply();
  }

  function resetLayout() {
    root = null;
    niriCols = [];
    focused = null;
    fullscreen = null;
    if (prefs.style === "niri") {
      niriCols = [
        { win: "art", width: prefs.niriWidth },
        { win: "timer", width: prefs.niriWidth },
      ];
      focused = "timer";
      if (active) {
        niriCols.forEach((c) => bus.emit("zen:open", c.win));
        apply();
      }
      save();
    } else {
      open("art");
      open("timer");
    }
  }

  function setStyle(nextStyle, silent = false) {
    const style = nextStyle === "niri" ? "niri" : "hyprland";
    if (prefs.style === style) return;
    if (style === "niri") syncNiriFromTree();
    else syncTreeFromNiri();
    prefs.style = style;
    storage.setPref("zenStyle", style);
    if (active) {
      fullscreen = null;
      apply();
    }
    save();
    bus.emit("zen:prefs", prefs);
    if (!silent) toast(style === "niri" ? "Zen layout: Niri scrollable tabs" : "Zen layout: Hyprland dwindle");
  }

  function applyPrefs(patch = {}) {
    if (patch.style) setStyle(patch.style, true);
    if (patch.niriWidth !== undefined) {
      const w = Number(patch.niriWidth);
      if (NIRI_WIDTH_STEPS.includes(w)) {
        storage.setPref("zenNiriWidth", w);
        niriCols.forEach((c) => { c.width = w; });
      }
    }
    if (patch.gaps && GAP_PRESETS[patch.gaps]) storage.setPref("zenGaps", patch.gaps);
    if (typeof patch.focusHover === "boolean") storage.setPref("zenFocusHover", patch.focusHover);
    if (typeof patch.showBorder === "boolean") storage.setPref("zenShowBorder", patch.showBorder);
    if (typeof patch.showVis === "boolean") storage.setPref("zenShowVis", patch.showVis);
    prefs = readZenPrefs();
    if (active) apply();
    bus.emit("zen:prefs", prefs);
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
  function save() {
    storage.setPref("zenLayout", {
      tree: serialize(root),
      niri: niriCols.map((c) => ({ w: c.win, width: Math.round((c.width || prefs.niriWidth) * 100) / 100 })),
      focused,
    });
  }

  // ---------------------------------------------------------------- dock
  function renderDock() {
    dock.querySelectorAll("[data-zen-win]").forEach((btn) => {
      const n = btn.dataset.zenWin;
      btn.classList.toggle("open", isOpen(n));
      btn.classList.toggle("active", n === focused);
      btn.setAttribute("aria-pressed", String(isOpen(n)));
    });
    const styleBtn = $("zen-style-btn");
    if (styleBtn) {
      styleBtn.textContent = prefs.style === "niri" ? "Niri" : "Hypr";
      styleBtn.classList.toggle("is-niri", prefs.style === "niri");
      styleBtn.title = prefs.style === "niri"
        ? "Niri scrollable tabs — click to switch to Hyprland tiling"
        : "Hyprland dwindle tiling — click to switch to Niri scrollable tabs";
    }
    const hint = dock.querySelector(".zen-dock-hint");
    if (hint) {
      if (prefs.style === "niri") {
        hint.textContent = "Alt+←→ scroll · Alt+R width · Alt+Q close";
        hint.title = "Niri mode: Alt+←→ or Alt+H/L slide columns · Alt+Shift+←→ reorder · Alt+R cycle width (50%/66%/85%/100% tab) · Shift+Wheel scroll · Alt+F fullscreen · Alt+Q close";
      } else {
        hint.textContent = "Alt+←→ · Alt+F · Alt+Q";
        hint.title = "Hyprland mode: Alt+arrows focus · Alt+Shift+arrows swap · Alt+S flip split · Alt+F fullscreen · Alt+Q close · Alt+R reset · drag the gaps to resize";
      }
    }
  }

  dock.addEventListener("click", (e) => {
    if (e.target.closest("#zen-style-btn")) {
      setStyle(prefs.style === "niri" ? "hyprland" : "niri");
      return;
    }
    const btn = e.target.closest("[data-zen-win]");
    if (btn) toggle(btn.dataset.zenWin);
  });

  // Horizontal wheel / Shift+Wheel glides columns in Niri mode
  let lastWheelAt = 0;
  container.addEventListener("wheel", (e) => {
    if (!active || prefs.style !== "niri" || fullscreen) return;
    const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (Math.abs(horiz) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheelAt < 180) return;
    lastWheelAt = now;
    const next = neighbour(horiz > 0 ? "right" : "left");
    if (next && next !== focused) focus(next);
  }, { passive: false });

  // Focus follows mouse (Hyprland default; opt-in & disabled in Niri so peeking edges don't yank scroll)
  Object.entries(WINDOWS).forEach(([name, def]) => {
    def.el.addEventListener("pointerenter", () => {
      if (active && prefs.style === "hyprland" && prefs.focusHover && !shell.classList.contains("zen-resizing")) focus(name);
    });
    def.el.addEventListener("pointerdown", () => { if (active) focus(name); });
    def.el.querySelector("[data-zen-close]")?.addEventListener("click", (e) => { e.stopPropagation(); close(name); });
  });

  // ---------------------------------------------------------------- enter / exit
  let resizeObs = null;
  function enter() {
    if (active) return;
    prefs = readZenPrefs();
    active = true;
    state.zen = true;
    shell.classList.add("zen-mode");
    dock.classList.remove("hidden");
    $("zen-bottom-vis").classList.toggle("hidden", !prefs.showVis);
    creative.setZenBoost(true);

    const saved = storage.getPrefs().zenLayout;
    root = deserialize(saved?.tree);
    niriCols = Array.isArray(saved?.niri)
      ? saved.niri.filter((c) => WINDOWS[c?.w]).map((c) => ({ win: c.w, width: Math.max(0.35, Math.min(1, Number(c.width) || prefs.niriWidth)) }))
      : [];

    if (prefs.style === "niri" && !niriCols.length) {
      if (root) syncNiriFromTree();
      else niriCols = [{ win: "art", width: prefs.niriWidth }, { win: "timer", width: prefs.niriWidth }];
    }
    if (prefs.style === "hyprland" && !root) {
      if (niriCols.length) syncTreeFromNiri();
      else { resetLayout(); }
    }

    const list = openList();
    if (list.length) {
      focused = saved?.focused && isOpen(saved.focused) ? saved.focused : list[0];
      list.forEach((n) => bus.emit("zen:open", n));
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
    shell.classList.remove("zen-mode", "zen-resizing", "zen-niri", "zen-no-border");
    dock.classList.add("hidden");
    $("zen-bottom-vis").classList.add("hidden");
    handleLayer.innerHTML = "";
    Object.values(WINDOWS).forEach((d) => {
      d.el.classList.remove("zen-open", "zen-focused", "zen-pop", "zen-fs-hidden", "zen-no-anim", "zen-niri-peek");
      d.el.removeAttribute("style");
      delete d.el.dataset.zenShape;
    });
    creative.setZenBoost(false);
    setTimeout(() => creative.refreshPanels(), 60);
    bus.emit("zen:change", false);
  }

  // ---------------------------------------------------------------- keybinds
  // Alt stands in for Hyprland/Niri's Super key (Windows reserves Win+... shortcuts)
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
    if (dirMap[k]) {
      if (e.shiftKey) swap(dirMap[k]);
      else { const n = neighbour(dirMap[k]); if (n) focus(n); }
      return true;
    }
    if (k === "q" || k === "w") { close(focused); return true; }
    if (k === "f") { toggleFullscreen(); return true; }
    if (k === "s") { toggleSplit(); return true; }
    if (k === "m") { setStyle(prefs.style === "niri" ? "hyprland" : "niri"); return true; }
    if (k === "r") {
      if (prefs.style === "niri" && !e.shiftKey) cycleNiriWidth();
      else resetLayout();
      return true;
    }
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
    getStyle: () => prefs.style,
    getPrefs: () => ({ ...prefs }),
    setStyle,
    applyPrefs,
    cycleNiriWidth,
    resetLayout,
  };
})();

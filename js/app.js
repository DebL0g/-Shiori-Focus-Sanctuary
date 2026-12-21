// Shiori — app shell. Wires navigation, scenes & gallery, window controls,
// keyboard shortcuts, the quick menu and the tray / mini-player bridge.
// Feature logic lives in timer.js, sound.js, zen.js, recall.js, rhythm.js, breathe.js.
(() => {
  const { bus, state, $, escapeHtml, toast, native } = window.Shiori;
  const scenes = window.SHIORI_SCENES;
  const storage = window.ShioriStorage;
  const creative = window.ShioriCreative;
  const motion = window.ShioriMotion;
  const timer = window.ShioriTimer;
  const sound = window.ShioriSound;
  const zen = window.ShioriZen;
  const recall = window.ShioriRecall;
  const breathe = window.ShioriBreathe;
  const settings = window.ShioriSettings;

  const navTabs = $("nav-tabs");
  const views = document.querySelectorAll(".view");

  // ---------------------------------------------------------------- window controls
  if (window.winControls) {
    $("min-btn").addEventListener("click", () => window.winControls.minimize());
    $("close-btn").addEventListener("click", () => window.winControls.close());
    $("max-btn").addEventListener("click", () => window.winControls.toggleMaximize());
    $("pin-btn").addEventListener("click", async () => {
      const pinned = await window.winControls.togglePin();
      $("pin-btn").classList.toggle("active", pinned);
      $("pin-btn").setAttribute("aria-pressed", String(pinned));
    });
  }
  $("mini-btn").addEventListener("click", () => {
    if (native) native.openMini();
    else toast("The mini player needs the desktop app");
  });

  // ---------------------------------------------------------------- navigation
  let galleryBuilt = false;
  let zenGalleryBuilt = false;
  const worldsModal = $("worlds-modal");

  function syncCreativePause() {
    const blocked =
      document.hidden ||
      state.activeView === "garden" ||
      anyModalOpen();
    creative.setPaused(blocked);
  }

  function openWorldsModal() {
    if (!galleryBuilt) renderMainGallery();
    worldsModal?.classList.remove("hidden");
    syncCreativePause();
  }
  function closeWorldsModal() {
    worldsModal?.classList.add("hidden");
    syncCreativePause();
  }
  function isWorldsOpen() {
    return Boolean(worldsModal && !worldsModal.classList.contains("hidden"));
  }

  function switchView(name) {
    if (name === "gallery") name = "garden"; // backwards compatibility for saved startRoom
    if (zen.isActive() && name !== "sanctuary") zen.exit();
    state.activeView = name;
    navTabs.querySelectorAll(".nav-tab").forEach((b) => {
      const on = b.dataset.view === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-current", on ? "page" : "false");
    });
    views.forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
    syncCreativePause();
    requestAnimationFrame(() => {
      motion.refreshGlides();
      if (name !== "garden") creative.refreshPanels();
    });
    bus.emit("view:change", name);
  }
  navTabs.addEventListener("click", (e) => {
    const b = e.target.closest(".nav-tab");
    if (b) switchView(b.dataset.view);
  });

  function setZen(on) {
    if (on) {
      if (!zenGalleryBuilt) renderZenGallery();
      switchView("sanctuary");
      zen.enter();
    } else zen.exit();
  }
  $("zen-btn").addEventListener("click", () => setZen(true));
  $("zen-exit-btn").addEventListener("click", () => setZen(false));
  $("miku-mini-pill").addEventListener("click", () => {
    if (zen.isActive()) zen.open("sound");
    else switchView("soundscape");
  });

  // ---------------------------------------------------------------- scenes & gallery
  const heroShell = $("hero-art-shell");
  const heroImg = $("hero-art-img");
  const backdrop = $("backdrop");
  const blurredBackdrops = new Map();
  let backdropSeq = 0;

  // Pre-blur the active artwork once onto a tiny offscreen canvas (180x110) instead of
  // running a live full-screen CSS filter:blur(34px) pass in Chromium's GPU compositor!
  function setPreblurredBackdrop(scene) {
    const seq = ++backdropSeq;
    const cached = blurredBackdrops.get(scene.id);
    if (cached) {
      backdrop.style.backgroundImage = `url("${cached}")`;
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (seq !== backdropSeq) return;
      try {
        const c = document.createElement("canvas");
        c.width = 180;
        c.height = 112;
        const ctx = c.getContext("2d");
        ctx.filter = "blur(10px) saturate(1.18) brightness(0.34)";
        // Slight overscan (-14px) so blur never reveals dark edges
        ctx.drawImage(img, -14, -14, 208, 140);
        const dataUrl = c.toDataURL("image/jpeg", 0.72);
        c.width = 1; c.height = 1;
        blurredBackdrops.set(scene.id, dataUrl);
        backdrop.style.backgroundImage = `url("${dataUrl}")`;
      } catch {
        backdrop.style.backgroundImage = `url("${scene.image}")`;
      }
    };
    img.src = scene.image;
  }

  function applyScene(idx) {
    state.sceneIdx = (idx + scenes.length) % scenes.length;
    const s = scenes[state.sceneIdx];
    storage.setSceneId(s.id);

    const root = document.documentElement.style;
    root.setProperty("--accent", s.accent);
    root.setProperty("--accent-2", s.accent2 || s.accent);
    root.setProperty("--accent-soft", s.accentSoft);
    root.setProperty("--accent-glow", s.accentGlow);
    root.setProperty("--bg-tint", s.bgTint || "#12141a");
    root.setProperty("--font-display", s.fontDisplay || '"Shippori Mincho", Georgia, serif');
    creative.setSceneTheme(s.accent, s.accent2, s.pixelTheme);

    setPreblurredBackdrop(s);
    motion.handoffImage(heroShell, heroImg, s.image, s.title);

    $("art-coord").textContent = s.place || s.title;
    $("pixel-motif-label").textContent = s.pixelLabel || "Pixel Art";
    $("art-jp").textContent = s.jp;
    $("art-title").textContent = s.title;
    $("art-quote").textContent = s.quote;
    $("art-index").textContent = `${String(state.sceneIdx + 1).padStart(2, "0")}/${String(scenes.length).padStart(2, "0")}`;
    $("titlebar-scene").textContent = s.title;
    $("hanko-glyph").textContent = s.stamp || "栞";
    $("footer-room").textContent = `${s.title} · ${s.pixelLabel || ""}`;

    document.querySelectorAll(".gallery-card, .zen-gal-thumb").forEach((c) => c.classList.toggle("active", c.dataset.id === s.id));
    bus.emit("scene:change", s);
  }

  function galleryCard(s, idx, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls + (idx === state.sceneIdx ? " active" : "");
    b.dataset.id = s.id;
    b.dataset.idx = String(idx);
    b.setAttribute("aria-label", `Switch to ${s.title}`);
    return b;
  }

  // Lazy-mount Gallery & Zen thumbs on first open so 32 full-res textures aren't decoded at startup
  function renderMainGallery() {
    galleryBuilt = true;
    const grid = $("gallery-grid");
    grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    scenes.forEach((s, idx) => {
      const card = galleryCard(s, idx, "gallery-card");
      card.innerHTML = `
        <img src="${s.image}" alt="" loading="lazy" decoding="async">
        <span class="gallery-swatch" style="background:linear-gradient(135deg,${s.accent},${s.accent2 || s.accent})"></span>
        <div class="gallery-card-overlay">
          <span class="gallery-jp">${escapeHtml(s.jp)}</span>
          <span class="gallery-name">${escapeHtml(s.title)}</span>
          <span class="gallery-pixel">✿ ${escapeHtml(s.pixelLabel || "")}</span>
        </div>`;
      frag.appendChild(card);
    });
    grid.appendChild(frag);
  }

  function renderZenGallery() {
    zenGalleryBuilt = true;
    const zenGrid = $("zen-mini-gallery");
    zenGrid.innerHTML = "";
    const frag = document.createDocumentFragment();
    scenes.forEach((s, idx) => {
      const thumb = galleryCard(s, idx, "zen-gal-thumb");
      thumb.innerHTML = `<img src="${s.image}" alt="" loading="lazy" decoding="async"><span>${escapeHtml(s.title)}</span>`;
      frag.appendChild(thumb);
    });
    zenGrid.appendChild(frag);
  }

  [$("gallery-grid"), $("zen-mini-gallery")].forEach((g) => g?.addEventListener("click", (e) => {
    const c = e.target.closest("[data-idx]");
    if (!c) return;
    applyScene(Number(c.dataset.idx));
    if (g.id === "gallery-grid") {
      closeWorldsModal();
      toast(`Mode switched to ${scenes[state.sceneIdx].title}`);
    }
  }));
  $("art-index-btn")?.addEventListener("click", openWorldsModal);
  $("garden-worlds-btn")?.addEventListener("click", openWorldsModal);
  $("worlds-modal-close")?.addEventListener("click", closeWorldsModal);
  worldsModal?.addEventListener("click", (e) => { if (e.target === worldsModal) closeWorldsModal(); });
  $("prev-scene-btn").addEventListener("click", () => applyScene(state.sceneIdx - 1));
  $("next-scene-btn").addEventListener("click", () => applyScene(state.sceneIdx + 1));

  // ---------------------------------------------------------------- header clock & art style
  const clock = $("bar-clock");
  const tickClock = () => {
    const d = new Date();
    const h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    if (settings.getClockFormat() === "12h") {
      const h12 = h % 12 || 12;
      clock.textContent = `${h12}:${m} ${h >= 12 ? "PM" : "AM"}`;
    } else {
      clock.textContent = `${String(h).padStart(2, "0")}:${m}`;
    }
  };
  tickClock();
  setInterval(tickClock, 15000);
  bus.on("prefs:clock", tickClock);
  bus.on("app:enter-zen", () => setZen(true));

  $("settings-btn").addEventListener("click", () => { settings.open(); syncCreativePause(); });
  bus.on("modal:change", syncCreativePause);

  const artBtn = $("creative-mode-btn");
  function cycleArt() {
    const next = creative.cycleMode();
    $("creative-mode-label").textContent = next.toUpperCase();
    motion.triggerSquash(artBtn);
    toast(`Background art: ${next.toUpperCase()}`);
  }
  artBtn.addEventListener("click", cycleArt);

  const HANKO = [
    { glyph: "集中", label: "Shūchū — Deep Focus" },
    { glyph: "静寂", label: "Seijaku — Stillness" },
    { glyph: "没頭", label: "Bottō — Immersion" },
    { glyph: "無心", label: "Mushin — Clear Mind" },
    { glyph: "栞", label: "Shiori — Guidepost" },
  ];
  let hankoIdx = -1;
  $("hanko-stamp").addEventListener("click", () => {
    hankoIdx = (hankoIdx + 1) % HANKO.length;
    $("hanko-glyph").textContent = HANKO[hankoIdx].glyph;
    motion.triggerSquash($("hanko-stamp"));
    toast(`Stamp: ${HANKO[hankoIdx].label}`);
  });

  // ---------------------------------------------------------------- quick menu (right-click)
  const menu = motion.createOriginMenu($("origin-menu"));
  document.addEventListener("contextmenu", (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    menu.openAt(e.clientX, e.clientY);
  });

  function runAction(action) {
    switch (action) {
      case "toggle-timer": timer.toggle(); break;
      case "toggle-music": sound.togglePlay(); break;
      case "next-track": sound.next(); break;
      case "toggle-mute": sound.toggleMute(); break;
      case "toggle-ambient": sound.toggleAmbient(); break;
      case "cycle-bg": cycleArt(); break;
      case "next-scene": applyScene(state.sceneIdx + 1); break;
      case "zen": setZen(!zen.isActive()); break;
      case "breathe": breathe.open(); break;
      case "mini": if (native) native.openMini(); else toast("Needs the desktop app"); break;
      case "hide-tray": window.winControls?.hide(); break;
      case "low-power": settings.cyclePowerPreset(); break;
      case "open-settings": settings.open(); break;
      default: break;
    }
  }

  $("origin-menu").addEventListener("click", (e) => {
    const item = e.target.closest(".origin-menu-item");
    if (!item) return;
    menu.close();
    runAction(item.dataset.action);
  });

  // Commands from the tray and the mini player
  native?.onCommand((cmd) => runAction(cmd));

  // ---------------------------------------------------------------- keyboard
  function anyModalOpen() {
    return window.ShioriBoot?.isOpen?.() || window.ShioriCutscene?.isOpen?.() || window.Shiori.isDialogOpen() || isWorldsOpen() || breathe.isOpen() || timer.isReflectionOpen() || settings.isOpen();
  }

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && e.key === ",") {
      e.preventDefault();
      if (settings.isOpen()) settings.close();
      else settings.open();
      return;
    }

    if (e.key === "Escape") {
      if (menu.isOpen()) { menu.close(); return; }
      if (window.Shiori.isDialogOpen()) { window.Shiori.closeDialog(null); return; }
      if (isWorldsOpen()) { closeWorldsModal(); return; }
      if (settings.isOpen()) { settings.close(); return; }
      if (timer.isReflectionOpen()) { timer.closeReflection(false); return; }
      if (breathe.isOpen()) { breathe.close(); return; }
      if (zen.handleKey(e)) return;
      return;
    }
    if (anyModalOpen() || typing) return;
    if (zen.handleKey(e)) { e.preventDefault(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (recall.handleKey(e)) return;

    // Space on a focused button should press that button, not the timer
    const onControl = tag === "BUTTON" || document.activeElement?.getAttribute("role") === "button";
    const k = e.key.toLowerCase();
    if (e.code === "Space") {
      if (onControl) return;
      e.preventDefault();
      timer.toggle();
    } else if (k === "r") timer.reset();
    else if (k === "z") setZen(!zen.isActive());
    else if (k === "m") sound.toggleMute();
    else if (k === "p") sound.togglePlay();
    else if (k === "n") sound.next();
    else if (k === "a") sound.toggleAmbient();
    else if (k === "b") breathe.open();
    else if (k === "g") cycleArt();
    else if (e.key === "ArrowRight" && !onControl) applyScene(state.sceneIdx + 1);
    else if (e.key === "ArrowLeft" && !onControl) applyScene(state.sceneIdx - 1);
  });

  // ---------------------------------------------------------------- boot
  state.sceneIdx = Math.max(0, scenes.findIndex((s) => s.id === storage.getSceneId()));
  const curScene = scenes[state.sceneIdx];

  // Launch the Shoji Book-Spread splash immediately before heavy room setup so
  // the 3 hanging bookmarks start baking on frame 0 with zero sanctuary flash!
  if (storage.getPrefs().bootSplash !== false && window.ShioriBoot?.run) {
    const preDecode = (src) => new Promise((resolve) => {
      if (!src) { resolve(); return; }
      const img = new Image();
      img.decoding = "async";
      img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(resolve) : resolve());
      img.onerror = resolve;
      img.src = src;
    });
    window.ShioriBoot.run({
      tasks: [
        { label: "Loading sanctuary fonts…", run: () => document.fonts?.ready },
        { label: "Unrolling artwork…", run: () => preDecode(curScene?.image) },
        { label: "Warming local soundscape…", run: () => native?.getMusicFolder?.() },
        { label: "Arranging pixel accents…", run: () => new Promise((r) => { requestAnimationFrame(() => { motion.refreshGlides(); creative.refreshPanels(); r(); }); }) },
      ],
      onDone: () => {
        requestAnimationFrame(() => {
          motion.refreshGlides();
          creative.refreshPanels();
        });
      },
    });
  }

  creative.init($("creative-canvas"), $("pixel-overlay"));
  if (window.ShioriBoot?.isOpen?.()) creative.setPaused(true);
  $("creative-mode-label").textContent = creative.getMode().toUpperCase();
  settings.applyPowerAndVisuals();
  applyScene(state.sceneIdx);
  motion.initAll();
  const startRoom = settings.getStartRoom();
  if (startRoom && startRoom !== "sanctuary" && document.getElementById(`view-${startRoom}`)) {
    switchView(startRoom);
  } else {
    bus.emit("view:change", "sanctuary");
  }
})();

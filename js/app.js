// Shiori — Focus Sanctuary Controller
(() => {
  const scenes = window.SHIORI_SCENES;
  const storage = window.ShioriStorage;
  const audio = window.ShioriAudio;
  const radio = window.ShioriRadio;
  const creative = window.ShioriCreative;
  const motion = window.ShioriMotion;

  const ORBIT_R = 118;
  const ORBIT_C = 2 * Math.PI * ORBIT_R;

  // Core DOM
  const appShell = document.getElementById("app-shell");
  const backdrop = document.getElementById("backdrop");
  const creativeCanvas = document.getElementById("creative-canvas");
  const pixelOverlay = document.getElementById("pixel-overlay");
  const creativeModeBtn = document.getElementById("creative-mode-btn");
  const creativeModeLabel = document.getElementById("creative-mode-label");
  const ewwClock = document.getElementById("eww-clock");
  const tmuxMode = document.getElementById("tmux-mode");
  const tmuxScene = document.getElementById("tmux-scene");
  const tmuxAudio = document.getElementById("tmux-audio");
  const hankoStamp = document.getElementById("hanko-stamp");
  const hankoGlyph = document.getElementById("hanko-glyph");
  const titlebarScene = document.getElementById("titlebar-scene");
  const navTabs = document.getElementById("nav-tabs");
  const views = document.querySelectorAll(".view");
  const toastEl = document.getElementById("toast");

  // Hero art
  const heroArtShell = document.getElementById("hero-art-shell");
  const heroArtImg = document.getElementById("hero-art-img");
  const artCoord = document.getElementById("art-coord");
  const pixelMotifLabel = document.getElementById("pixel-motif-label");
  const artJp = document.getElementById("art-jp");
  const artTitle = document.getElementById("art-title");
  const artQuote = document.getElementById("art-quote");
  const artIndex = document.getElementById("art-index");
  const prevSceneBtn = document.getElementById("prev-scene-btn");
  const nextSceneBtn = document.getElementById("next-scene-btn");
  const zenBtn = document.getElementById("zen-btn");
  const zenExitBtn = document.getElementById("zen-exit-btn");

  // Timer & Console
  const modeBar = document.getElementById("mode-bar");
  const autoCycleBtn = document.getElementById("auto-cycle-btn");
  const orbitalWrap = document.getElementById("orbital-wrap");
  const orbitProgress = document.getElementById("orbit-progress");
  const timerStatus = document.getElementById("timer-status");
  const timerReadout = document.getElementById("timer-readout");
  const durationPresets = document.getElementById("duration-presets");
  const startBtn = document.getElementById("start-btn");
  const startBtnLabel = document.getElementById("start-btn-label");
  const startBtnIcon = document.getElementById("start-btn-icon");
  const resetBtn = document.getElementById("reset-btn");
  const completeBtn = document.getElementById("complete-btn");
  const intentionInput = document.getElementById("intention-input");
  const craftTags = document.getElementById("craft-tags");

  // Sanctuary Footer
  const todayMinutesEl = document.getElementById("today-minutes");
  const goalTargetLabel = document.getElementById("goal-target-label");
  const todaySessionsEl = document.getElementById("today-sessions");
  const streakDaysEl = document.getElementById("streak-days");
  const goalFill = document.getElementById("goal-fill");
  const mikuMiniPill = document.getElementById("miku-mini-pill");
  const miniTrackName = document.getElementById("mini-track-name");

  // Unified Sound Studio & Native Shiori Audio Deck
  const quickMenuBtn = document.getElementById("quick-menu-btn");
  const originMenuEl = document.getElementById("origin-menu");
  const audioQuickBtn = document.getElementById("audio-quick-btn");
  const musicQuickToggle = document.getElementById("music-quick-toggle");
  const ambientQuickToggle = document.getElementById("ambient-quick-toggle");
  const masterMuteBtn = document.getElementById("master-mute-btn");
  const masterMuteLabel = document.getElementById("master-mute-label");
  const masterVolSlider = document.getElementById("master-vol-slider");
  const masterVolPct = document.getElementById("master-vol-pct");
  const activeSoundLabelEl = document.getElementById("active-sound-label");

  const deckCoverShell = document.getElementById("deck-cover-shell");
  const deckCoverImg = document.getElementById("deck-cover-img");
  const deckStatusPill = document.getElementById("deck-status-pill");
  const mikuNowTitle = document.getElementById("miku-now-title");
  const mikuNowArtist = document.getElementById("miku-now-artist");
  const deckPlayBtn = document.getElementById("deck-play-btn");
  const deckPlayIcon = document.getElementById("deck-play-icon");
  const deckPlayLabel = document.getElementById("deck-play-label");
  const deckLoopBtn = document.getElementById("deck-loop-btn");
  const deckScrubber = document.getElementById("deck-scrubber");
  const deckScrubberFill = document.getElementById("deck-scrubber-fill");
  const deckCurTime = document.getElementById("deck-cur-time");
  const deckDurTime = document.getElementById("deck-dur-time");

  const mikuPrevBtn = document.getElementById("miku-prev-btn");
  const mikuNextBtn = document.getElementById("miku-next-btn");
  const mikuTrackList = document.getElementById("miku-track-list");
  const mikuTrackCount = document.getElementById("miku-track-count");
  const radioFilters = document.getElementById("radio-filters");
  const addTrackForm = document.getElementById("add-track-form");
  const customYtUrl = document.getElementById("custom-yt-url");
  const customYtTitle = document.getElementById("custom-yt-title");
  const soundPresetsEl = document.getElementById("sound-presets");
  const channelSliders = document.querySelectorAll(".channel-slider:not(.master-slider)");
  const visualizerCanvas = document.getElementById("audio-visualizer");
  const visCtx = visualizerCanvas.getContext("2d");
  const sanctuaryVisCanvas = document.getElementById("sanctuary-visualizer");
  const sanctuaryVisCtx = sanctuaryVisCanvas.getContext("2d");

  // Zen Hyprland Tiling Dock & Auto-Reflow Side Pane
  const zenDock = document.getElementById("zen-dock");
  const zenBottomVis = document.getElementById("zen-bottom-vis");
  const zenTilePane = document.getElementById("zen-tile-pane");
  const zenTileTitle = document.getElementById("zen-tile-title");
  const zenTileClose = document.getElementById("zen-tile-close");
  const zenPaneSound = document.getElementById("zen-pane-sound");
  const zenPaneGallery = document.getElementById("zen-pane-gallery");
  const zenPaneStats = document.getElementById("zen-pane-stats");
  const zenMiniTracks = document.getElementById("zen-mini-tracks");
  const zenMiniGallery = document.getElementById("zen-mini-gallery");
  const zenStatToday = document.getElementById("zen-stat-today");
  const zenStatTotal = document.getElementById("zen-stat-total");
  const zenStatStreak = document.getElementById("zen-stat-streak");
  const zenStatCraft = document.getElementById("zen-stat-craft");

  const zenMusicCover = document.getElementById("zen-music-cover");
  const zenMusicTitle = document.getElementById("zen-music-title");
  const zenMusicArtist = document.getElementById("zen-music-artist");
  const zenPrevBtn = document.getElementById("zen-prev-btn");
  const zenPlayBtn = document.getElementById("zen-play-btn");
  const zenPlayIcon = document.getElementById("zen-play-icon");
  const zenPlayLabel = document.getElementById("zen-play-label");
  const zenNextBtn = document.getElementById("zen-next-btn");
  const zenVolSlider = document.getElementById("zen-vol-slider");
  const zenVolPct = document.getElementById("zen-vol-pct");
  const zenAmbRow = document.getElementById("zen-amb-row");
  const zenVisCanvas = document.getElementById("zen-visualizer");
  const zenVisCtx = zenVisCanvas.getContext("2d");

  // Recall Flashcard Studio
  const deckListEl = document.getElementById("deck-list");
  const deckCountLabel = document.getElementById("deck-count-label");
  const activeDeckName = document.getElementById("active-deck-name");
  const deckMasteryLabel = document.getElementById("deck-mastery-label");
  const deckMasteryFill = document.getElementById("deck-mastery-fill");
  const flashcardScene = document.getElementById("flashcard-scene");
  const flashcardEl = document.getElementById("flashcard");
  const cardIndexBadge = document.getElementById("card-index-badge");
  const cardFrontText = document.getElementById("card-front-text");
  const cardBackText = document.getElementById("card-back-text");
  const addCardForm = document.getElementById("add-card-form");
  const cardFrontInput = document.getElementById("card-front-input");
  const cardBackInput = document.getElementById("card-back-input");
  const shuffleDeckBtn = document.getElementById("shuffle-deck-btn");
  const newDeckBtn = document.getElementById("new-deck-btn");
  const deleteCardBtn = document.getElementById("delete-card-btn");
  const rateBtns = document.querySelectorAll(".rate-btn");

  // Deck Modal
  const deckModal = document.getElementById("deck-modal");
  const deckModalClose = document.getElementById("deck-modal-close");
  const deckModalCancel = document.getElementById("deck-modal-cancel");
  const newDeckForm = document.getElementById("new-deck-form");
  const newDeckNameInput = document.getElementById("new-deck-name");

  // Gallery & Rhythm
  const galleryGrid = document.getElementById("gallery-grid");
  const goalSelector = document.getElementById("goal-selector");
  const rhythmGoalRing = document.getElementById("rhythm-goal-ring");
  const rhythmGoalPct = document.getElementById("rhythm-goal-pct");
  const rhythmTodayBig = document.getElementById("rhythm-today-big");
  const rhythmCheer = document.getElementById("rhythm-cheer");
  const kpiTotalTime = document.getElementById("kpi-total-time");
  const kpiTotalSessions = document.getElementById("kpi-total-sessions");
  const kpiStreak = document.getElementById("kpi-streak");
  const kpiTopCraft = document.getElementById("kpi-top-craft");
  const weekBars = document.getElementById("week-bars");
  const weekTotalLabel = document.getElementById("week-total-label");
  const craftBars = document.getElementById("craft-bars");
  const heatmapGrid = document.getElementById("heatmap-grid");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  // Breathe Modal
  const breatheModal = document.getElementById("breathe-modal");
  const breatheOpenBtn = document.getElementById("breathe-open-btn");
  const breatheCloseBtn = document.getElementById("breathe-close-btn");
  const breathePatternsEl = document.getElementById("breathe-patterns");
  const breatheOrb = document.getElementById("breathe-orb");
  const breathePhaseEl = document.getElementById("breathe-phase");
  const breatheCountEl = document.getElementById("breathe-count");
  const breatheToggleBtn = document.getElementById("breathe-toggle-btn");

  // App State
  let activeView = "sanctuary";
  let currentSceneIdx = Math.max(0, scenes.findIndex((s) => s.id === storage.getSceneId()));
  let mode = "focus";
  let focusMins = 25;
  let totalSeconds = 25 * 60;
  let remainingSeconds = 25 * 60;
  let flowElapsed = 0;
  let isRunning = false;
  let tickInterval = null;
  let currentCraft = storage.getLastCraft();
  let dailyGoal = storage.getDailyGoal();
  let autoCycle = storage.getAutoCycle();
  let toastTimeout = null;

  // Unified Audio & Radio state
  let mikuTracks = storage.getMikuTracks();
  let currentTrackIdx = -1;
  let activeRadioTag = "All";
  let masterVolume = 85;
  let masterMuted = false;
  let loopTrack = false;
  let visPhase = 0;

  // Recall state
  let decks = storage.getDecks();
  let activeDeckId = decks[0]?.id || null;
  let currentCardIdx = 0;
  let isCardFlipped = false;

  // Breathing state
  let breathePattern = "box";
  let breatheRunning = false;
  let breatheTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[m]));
  }

  // ========================================================================
  // 1. WINDOW CONTROLS
  // ========================================================================
  const pinBtn = document.getElementById("pin-btn");
  const compactBtn = document.getElementById("compact-btn");
  const minBtn = document.getElementById("min-btn");
  const maxBtn = document.getElementById("max-btn");
  const closeBtn = document.getElementById("close-btn");

  if (window.winControls) {
    minBtn.addEventListener("click", () => window.winControls.minimize());
    closeBtn.addEventListener("click", () => window.winControls.close());
    maxBtn.addEventListener("click", () => window.winControls.toggleMaximize());
    pinBtn.addEventListener("click", async () => {
      const pinned = await window.winControls.togglePin();
      pinBtn.classList.toggle("active", pinned);
    });
    compactBtn.addEventListener("click", async () => {
      const compact = await window.winControls.toggleCompact();
      compactBtn.classList.toggle("active", compact);
      appShell.classList.toggle("compact-mode", compact);
      if (compact) switchView("sanctuary");
    });
  } else {
    compactBtn.addEventListener("click", () => {
      const next = !appShell.classList.contains("compact-mode");
      compactBtn.classList.toggle("active", next);
      appShell.classList.toggle("compact-mode", next);
      if (next) switchView("sanctuary");
    });
  }

  // ========================================================================
  // 2. NAVIGATION & ZEN MODE
  // ========================================================================
  function switchView(viewName) {
    activeView = viewName;
    navTabs.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    views.forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });
    requestAnimationFrame(() => {
      motion.refreshGlides();
      creative.refreshPanels();
    });
    if (viewName === "rhythm") renderInsights();
    if (viewName === "recall") renderRecall();
    if (viewName === "soundscape") ensureVisualizerLoop();
  }

  navTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-tab");
    if (!btn) return;
    switchView(btn.dataset.view);
  });

  // Hyprland-Style Auto-Tiling Side Panes inside Zen Mode
  let activeZenPane = null;

  function renderZenMiniLists() {
    zenMiniTracks.innerHTML = "";
    mikuTracks.forEach((t, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "zen-mini-track" + (idx === currentTrackIdx ? " active" : "");
      b.innerHTML = `<span>${escapeHtml(t.title)}</span><small>${escapeHtml(t.tag)}</small>`;
      b.addEventListener("click", () => playMikuTrack(idx));
      zenMiniTracks.appendChild(b);
    });

    zenMiniGallery.innerHTML = "";
    scenes.forEach((s, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "zen-gal-thumb" + (idx === currentSceneIdx ? " active" : "");
      b.innerHTML = `<img src="${s.image}" alt="${escapeHtml(s.title)}" loading="lazy"><span>${escapeHtml(s.title)}</span>`;
      b.addEventListener("click", () => applyScene(idx));
      zenMiniGallery.appendChild(b);
    });

    const st = storage.getStats();
    zenStatToday.textContent = `${st.todayMinutes}m / ${dailyGoal}m`;
    zenStatTotal.textContent = `${Math.floor(st.totalMinutes / 60)}h ${st.totalMinutes % 60}m`;
    zenStatStreak.textContent = `${st.streak} ${st.streak === 1 ? "day" : "days"}`;
    zenStatCraft.textContent = st.topCraft;
  }

  function openZenTile(paneName) {
    if (!paneName || activeZenPane === paneName) {
      activeZenPane = null;
      zenTilePane.classList.add("hidden");
    } else {
      activeZenPane = paneName;
      zenTilePane.classList.remove("hidden");
      zenPaneSound.classList.toggle("hidden", paneName !== "sound");
      zenPaneGallery.classList.toggle("hidden", paneName !== "gallery");
      zenPaneStats.classList.toggle("hidden", paneName !== "stats");
      zenTileTitle.textContent =
        paneName === "sound" ? "♫ Zen Sound" :
        paneName === "gallery" ? "✿ Zen Gallery" :
        "❖ Zen Rhythm";
      renderZenMiniLists();
    }
    zenDock.querySelectorAll("[data-zen-pane]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.zenPane === activeZenPane);
    });
    // Re-measure tiled panels so pixel art wraps around the newly tiled Zen pane!
    setTimeout(() => creative.refreshPanels(), 80);
  }

  zenDock.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-zen-pane]");
    if (!btn) return;
    openZenTile(btn.dataset.zenPane);
  });

  zenTileClose.addEventListener("click", () => openZenTile(null));

  mikuMiniPill.addEventListener("click", () => {
    if (appShell.classList.contains("zen-mode")) {
      openZenTile("sound");
    } else {
      switchView("soundscape");
    }
  });

  zenPrevBtn.addEventListener("click", () => mikuPrevBtn.click());
  zenNextBtn.addEventListener("click", () => mikuNextBtn.click());
  zenPlayBtn.addEventListener("click", () => deckPlayBtn.click());
  zenVolSlider.addEventListener("input", () => {
    masterVolume = Number(zenVolSlider.value);
    if (masterVolume > 0 && masterMuted) masterMuted = false;
    applyMasterAudio();
  });
  zenAmbRow.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (!chip) return;
    if (masterMuted && chip.dataset.preset !== "silence") {
      masterMuted = false;
      applyMasterAudio();
    }
    audio.applyPreset(chip.dataset.preset);
    zenAmbRow.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", c === chip));
    syncSoundUI();
  });

  function setZenMode(enabled) {
    appShell.classList.toggle("zen-mode", enabled);
    zenDock.classList.toggle("hidden", !enabled);
    zenBottomVis.classList.toggle("hidden", !enabled);
    if (!enabled) openZenTile(null);
    creative.setZenBoost(enabled);
    if (enabled) {
      switchView("sanctuary");
      ensureVisualizerLoop();
    }
  }
  zenBtn.addEventListener("click", () => setZenMode(true));
  zenExitBtn.addEventListener("click", () => setZenMode(false));

  // ========================================================================
  // 3. CURATED PORTRAIT SCENE ENGINE & GALLERY
  // ========================================================================
  function applyScene(idx) {
    currentSceneIdx = (idx + scenes.length) % scenes.length;
    const s = scenes[currentSceneIdx];
    storage.setSceneId(s.id);

    const root = document.documentElement.style;
    root.setProperty("--accent", s.accent);
    root.setProperty("--accent-2", s.accent2 || s.accent);
    root.setProperty("--accent-soft", s.accentSoft);
    root.setProperty("--accent-glow", s.accentGlow);
    root.setProperty("--bg-tint", s.bgTint || "#12141a");
    root.setProperty("--font-display", s.fontDisplay || '"Shippori Mincho", Georgia, serif');
    creative.setSceneTheme(s.accent, s.accent2, s.pixelTheme);

    backdrop.style.backgroundImage = `url("${s.image}")`;
    motion.handoffImage(heroArtShell, heroArtImg, s.image, s.title);

    artCoord.textContent = s.place || s.title;
    if (pixelMotifLabel) pixelMotifLabel.textContent = s.pixelLabel || "Pixel Art";
    artJp.textContent = s.jp;
    artTitle.textContent = s.title;
    artQuote.textContent = s.quote;
    artIndex.textContent = `${String(currentSceneIdx + 1).padStart(2, "0")}/${String(scenes.length).padStart(2, "0")}`;
    titlebarScene.textContent = s.title;
    if (s.stamp) hankoGlyph.textContent = s.stamp;
    tmuxScene.textContent = `${s.title} · ${s.pixelLabel || ""}`;

    galleryGrid.querySelectorAll(".gallery-card").forEach((card) => {
      card.classList.toggle("active", card.dataset.id === s.id);
    });
    if (activeZenPane) renderZenMiniLists();
    ensureVisualizerLoop();
  }

  function renderGallery() {
    galleryGrid.innerHTML = "";
    scenes.forEach((s, idx) => {
      const card = document.createElement("button");
      card.className = "gallery-card" + (idx === currentSceneIdx ? " active" : "");
      card.dataset.id = s.id;
      card.type = "button";
      card.innerHTML = `
        <img src="${s.image}" alt="${escapeHtml(s.title)}" loading="lazy" decoding="async">
        <span class="gallery-swatch" style="background:linear-gradient(135deg,${s.accent},${s.accent2 || s.accent})"></span>
        <div class="gallery-card-overlay">
          <span class="gallery-jp">${escapeHtml(s.jp)}</span>
          <span class="gallery-name">${escapeHtml(s.title)}</span>
          <span class="gallery-pixel">✿ ${escapeHtml(s.pixelLabel || "")}</span>
        </div>
      `;
      card.addEventListener("click", () => {
        applyScene(idx);
        showToast(`Scene switched to ${s.title}`);
      });
      motion.bindVelocityTilt(card, 7);
      galleryGrid.appendChild(card);
    });
  }

  prevSceneBtn.addEventListener("click", () => applyScene(currentSceneIdx - 1));
  nextSceneBtn.addEventListener("click", () => applyScene(currentSceneIdx + 1));

  // ========================================================================
  // 4. ORBITAL FOCUS TIMER ENGINE
  // ========================================================================
  orbitProgress.style.strokeDasharray = `${ORBIT_C}`;

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updateTimerUI() {
    if (mode === "flow") {
      timerReadout.textContent = formatTime(flowElapsed);
      const cycle = (flowElapsed % 3600) / 3600;
      orbitProgress.style.strokeDashoffset = `${ORBIT_C * (1 - cycle)}`;
    } else {
      timerReadout.textContent = formatTime(remainingSeconds);
      const frac = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
      orbitProgress.style.strokeDashoffset = `${ORBIT_C * (1 - frac)}`;
    }

    orbitalWrap.classList.toggle("running", isRunning);

    if (isRunning) {
      timerStatus.textContent =
        mode === "focus" ? "Deep Immersion" :
        mode === "flow" ? "Open Flow" :
        "Tea & Rest";
      tmuxMode.textContent =
        mode === "focus" ? "In Focus" :
        mode === "flow" ? "In Flow" :
        "Resting";
      startBtnLabel.textContent = "Pause";
      startBtnIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    } else {
      timerStatus.textContent =
        mode === "focus" ? "Ready to Immerse" :
        mode === "flow" ? "Unbounded Flow" :
        "Quiet Pause";
      tmuxMode.textContent = "At Rest";
      startBtnLabel.textContent =
        mode === "focus" ? "Begin Focus" :
        mode === "flow" ? "Enter Flow" :
        "Begin Rest";
      startBtnIcon.innerHTML = `<polygon points="6 4 20 12 6 20 6 4"/>`;
    }
  }

  function setMode(nextMode) {
    stopTimer();
    mode = nextMode;
    modeBar.querySelectorAll(".mode-pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.mode === nextMode);
    });
    durationPresets.style.visibility = mode === "focus" ? "visible" : "hidden";

    if (mode === "focus") {
      totalSeconds = focusMins * 60;
      remainingSeconds = totalSeconds;
    } else if (mode === "short") {
      totalSeconds = 5 * 60;
      remainingSeconds = totalSeconds;
    } else if (mode === "long") {
      totalSeconds = 15 * 60;
      remainingSeconds = totalSeconds;
    } else if (mode === "flow") {
      flowElapsed = 0;
    }
    updateTimerUI();
  }

  function stopTimer() {
    isRunning = false;
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
    updateTimerUI();
  }

  function toggleTimer() {
    if (isRunning) {
      stopTimer();
      return;
    }
    isRunning = true;
    updateTimerUI();

    tickInterval = setInterval(() => {
      if (mode === "flow") {
        flowElapsed += 1;
        updateTimerUI();
      } else {
        remainingSeconds -= 1;
        if (remainingSeconds <= 0) {
          remainingSeconds = 0;
          updateTimerUI();
          handleSessionComplete(true);
        } else {
          updateTimerUI();
        }
      }
    }, 1000);
  }

  function notifyDesktop(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, silent: true });
    }
  }

  function handleSessionComplete(naturalEnd = false) {
    const finishedMode = mode;
    stopTimer();
    audio.playCompletionChime();

    if (finishedMode === "focus" || finishedMode === "flow") {
      const elapsed = finishedMode === "flow" ? flowElapsed : (totalSeconds - remainingSeconds);
      if (naturalEnd || elapsed >= 30) {
        const mins = Math.max(1, Math.round(elapsed / 60));
        storage.addSession({
          minutes: mins,
          craft: currentCraft,
          intention: intentionInput.value.trim() || "Deep focus block",
          mode: finishedMode,
        });
        refreshTodayStrip();
        renderInsights();
        showToast(`Archived ${mins}m of ${currentCraft}`);
        notifyDesktop("Shiori — Focus Block Complete", `${mins}m of ${currentCraft} archived.`);
      }
    } else if (naturalEnd) {
      showToast("Rest complete — ready to return");
      notifyDesktop("Shiori — Rest Complete", "Ready for your next focus block.");
    }

    if (autoCycle && naturalEnd && finishedMode !== "flow") {
      const next = finishedMode === "focus" ? "short" : "focus";
      setMode(next);
      toggleTimer();
      return;
    }

    if (mode === "flow") flowElapsed = 0;
    else remainingSeconds = totalSeconds;
    updateTimerUI();
  }

  autoCycleBtn.classList.toggle("active", autoCycle);
  autoCycleBtn.addEventListener("click", () => {
    autoCycle = !autoCycle;
    storage.setAutoCycle(autoCycle);
    autoCycleBtn.classList.toggle("active", autoCycle);
    motion.triggerSquash(autoCycleBtn);
    showToast(autoCycle ? "Auto-cycle enabled (Focus ↔ Rest)" : "Auto-cycle off");
  });

  modeBar.addEventListener("click", (e) => {
    const pill = e.target.closest(".mode-pill");
    if (!pill) return;
    setMode(pill.dataset.mode);
    motion.refreshGlides();
  });

  durationPresets.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (!chip) return;
    focusMins = Number(chip.dataset.mins);
    durationPresets.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", c === chip));
    motion.refreshGlides();
    if (mode === "focus") {
      stopTimer();
      totalSeconds = focusMins * 60;
      remainingSeconds = totalSeconds;
      updateTimerUI();
    }
  });

  startBtn.addEventListener("click", toggleTimer);
  resetBtn.addEventListener("click", () => {
    stopTimer();
    if (mode === "flow") flowElapsed = 0;
    else remainingSeconds = totalSeconds;
    updateTimerUI();
  });
  completeBtn.addEventListener("click", () => handleSessionComplete(false));

  intentionInput.value = storage.getLastIntention();
  intentionInput.addEventListener("input", () => storage.setLastIntention(intentionInput.value));

  function syncCraftUI() {
    craftTags.querySelectorAll(".craft-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.craft === currentCraft);
    });
  }
  syncCraftUI();
  craftTags.addEventListener("click", (e) => {
    const chip = e.target.closest(".craft-chip");
    if (!chip) return;
    currentCraft = chip.dataset.craft;
    storage.setLastCraft(currentCraft);
    syncCraftUI();
  });

  // ========================================================================
  // 5. UNIFIED SOUND STUDIO (NATIVE SHIORI DECK + UNIFIED MASTER VOLUME)
  // ========================================================================
  function parseYoutubeId(input) {
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  function applyMasterAudio() {
    radio.setMasterVolume(masterVolume);
    radio.setMasterMuted(masterMuted);
    audio.setMasterVolume(masterVolume);
    audio.setMasterMuted(masterMuted);

    masterVolSlider.value = masterVolume;
    masterVolPct.textContent = masterMuted ? "MUTED" : `${masterVolume}%`;
    zenVolSlider.value = masterVolume;
    zenVolPct.textContent = masterMuted ? "OFF" : `${masterVolume}%`;
    masterMuteBtn.classList.toggle("active", !masterMuted);
    masterMuteLabel.textContent = masterMuted ? "Muted" : "Audio";
    audioQuickBtn.classList.toggle("active", !masterMuted && (radio.isPlaying() || audio.isPlaying()));
  }

  function toggleMasterMute() {
    masterMuted = !masterMuted;
    motion.triggerSquash(masterMuteBtn);
    applyMasterAudio();
    syncSoundUI();
    showToast(masterMuted ? "Master audio muted" : `Master audio (${masterVolume}%)`);
  }

  masterMuteBtn.addEventListener("click", toggleMasterMute);
  audioQuickBtn.addEventListener("click", toggleMasterMute);

  musicQuickToggle.addEventListener("click", () => {
    motion.triggerSquash(musicQuickToggle);
    if (masterMuted) { masterMuted = false; applyMasterAudio(); }
    if (radio.getMusicVolume() === 0) radio.setMusicVolume(savedChannelVol.music || 80);
    if (currentTrackIdx < 0) playMikuTrack(0);
    else radio.togglePlay();
    syncSoundUI();
  });

  ambientQuickToggle.addEventListener("click", () => {
    motion.triggerSquash(ambientQuickToggle);
    if (masterMuted) { masterMuted = false; applyMasterAudio(); }
    if (audio.isPlaying()) {
      audio.setAmbientMuted(true);
    } else {
      audio.setAmbientMuted(false);
    }
    syncSoundUI();
  });

  masterVolSlider.addEventListener("input", () => {
    masterVolume = Number(masterVolSlider.value);
    if (masterVolume > 0 && masterMuted) masterMuted = false;
    applyMasterAudio();
  });

  function renderMikuTracks() {
    const visible = mikuTracks
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => activeRadioTag === "All" || t.tag === activeRadioTag);

    mikuTrackCount.textContent = `${visible.length} tracks`;
    mikuTrackList.innerHTML = "";
    visible.forEach(({ t, idx }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-row" + (idx === currentTrackIdx ? " active" : "");
      btn.innerHTML = `
        <img class="track-thumb" src="https://i.ytimg.com/vi/${encodeURIComponent(t.id)}/mqdefault.jpg" alt="">
        <div class="track-meta">
          <strong>${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(t.artist)}</small>
        </div>
        <span class="track-tag">${escapeHtml(t.tag)}</span>
      `;
      btn.addEventListener("click", () => playMikuTrack(idx));
      mikuTrackList.appendChild(btn);
    });
  }

  radioFilters.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (!chip) return;
    activeRadioTag = chip.dataset.tag;
    radioFilters.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", c === chip));
    motion.refreshGlides();
    renderMikuTracks();
  });

  function syncDeckState({ playing, buffering, error }) {
    deckCoverShell.classList.toggle("playing", Boolean(playing));
    if (buffering) {
      deckCoverShell.classList.add("is-loading");
      deckStatusPill.textContent = "LOADING";
    } else {
      deckCoverShell.classList.remove("is-loading");
      deckStatusPill.textContent = error ? "UNAVAILABLE" : playing ? "NOW PLAYING" : (currentTrackIdx >= 0 ? "PAUSED" : "READY");
    }

    deckPlayLabel.textContent = playing ? "Pause" : "Play";
    deckPlayIcon.innerHTML = playing
      ? `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`
      : `<polygon points="6 4 20 12 6 20 6 4"/>`;
    zenPlayLabel.textContent = playing ? "Pause" : "Play";
    zenPlayIcon.innerHTML = deckPlayIcon.innerHTML;

    mikuMiniPill.classList.toggle("playing", Boolean(playing));
    if (currentTrackIdx >= 0 && mikuTracks[currentTrackIdx]) {
      const tr = mikuTracks[currentTrackIdx];
      zenMusicTitle.textContent = tr.title;
      zenMusicArtist.textContent = tr.artist;
      zenMusicCover.src = `https://i.ytimg.com/vi/${encodeURIComponent(tr.id)}/mqdefault.jpg`;
      miniTrackName.textContent = playing ? tr.title : `Paused · ${tr.title}`;
    } else {
      miniTrackName.textContent = "Sound Parlor";
    }
    applyMasterAudio();
    syncSoundUI();

    if (error) {
      showToast("Track couldn't play — skipping to next");
      setTimeout(() => playMikuTrack(currentTrackIdx + 1), 900);
    }
  }

  radio.onState(syncDeckState);
  radio.onEnded(() => playMikuTrack(currentTrackIdx + 1));
  radio.onProgress(({ currentTime, duration }) => {
    deckCurTime.textContent = formatTime(Math.floor(currentTime || 0));
    deckDurTime.textContent = formatTime(Math.floor(duration || 0));
    const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
    deckScrubberFill.style.width = `${pct}%`;
  });

  function playMikuTrack(idx) {
    if (mikuTracks.length === 0) return;
    currentTrackIdx = (idx + mikuTracks.length) % mikuTracks.length;
    const t = mikuTracks[currentTrackIdx];

    if (masterMuted) {
      masterMuted = false;
      applyMasterAudio();
    }

    mikuNowTitle.textContent = t.title;
    mikuNowArtist.textContent = t.artist;
    motion.handoffImage(
      deckCoverShell,
      deckCoverImg,
      `https://i.ytimg.com/vi/${encodeURIComponent(t.id)}/hqdefault.jpg`,
      t.title
    );

    radio.loadTrack(t.id);
    renderMikuTracks();
    if (activeZenPane) renderZenMiniLists();
  }

  deckPlayBtn.addEventListener("click", () => {
    if (currentTrackIdx < 0) {
      playMikuTrack(0);
    } else {
      radio.togglePlay();
    }
  });

  deckLoopBtn.addEventListener("click", () => {
    loopTrack = !loopTrack;
    radio.setLoop(loopTrack);
    deckLoopBtn.classList.toggle("active", loopTrack);
    motion.triggerSquash(deckLoopBtn);
    showToast(loopTrack ? "Looping current track" : "Loop off");
  });

  deckScrubber.addEventListener("click", (e) => {
    const rect = deckScrubber.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    radio.seekToFraction(frac);
  });

  mikuPrevBtn.addEventListener("click", () => playMikuTrack(currentTrackIdx <= 0 ? mikuTracks.length - 1 : currentTrackIdx - 1));
  mikuNextBtn.addEventListener("click", () => playMikuTrack(currentTrackIdx + 1));

  addTrackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = parseYoutubeId(customYtUrl.value);
    if (!id) {
      showToast("Enter a valid YouTube URL or 11-character video ID");
      return;
    }
    const title = customYtTitle.value.trim() || `Custom Focus Track (${id})`;
    mikuTracks.push({ id, title, artist: "Custom Track", tag: "Serene" });
    storage.saveMikuTracks(mikuTracks);
    customYtUrl.value = "";
    customYtTitle.value = "";
    playMikuTrack(mikuTracks.length - 1);
    showToast(`Added "${title}" to Sound Studio`);
  });

  // Unified 6-Channel Mixer (Music + 5 Procedural Ambient Channels — synced ON/OFF pills!)
  function syncSoundUI() {
    const ambientPlaying = audio.isPlaying();
    const musicPlaying = radio.isPlaying() && !masterMuted && radio.getMusicVolume() > 0;
    const musicVal = radio.getMusicVolume();

    musicQuickToggle.classList.toggle("active", musicPlaying);
    ambientQuickToggle.classList.toggle("active", ambientPlaying);

    const parts = [];
    if (musicPlaying && currentTrackIdx >= 0 && mikuTracks[currentTrackIdx]) {
      parts.push(mikuTracks[currentTrackIdx].title);
    }
    const ambSummary = audio.getActiveSummary();
    if (ambientPlaying && ambSummary !== "Silent") parts.push(ambSummary);
    const summaryText = masterMuted
      ? "Master Muted"
      : parts.length > 0 ? parts.join(" + ") : "Quiet";
    activeSoundLabelEl.textContent = summaryText;
    tmuxAudio.textContent = masterMuted ? "♫ Muted" : parts.length > 0 ? `♫ ${summaryText}` : "♫ Quiet room";
    ensureVisualizerLoop();

    channelSliders.forEach((slider) => {
      const ch = slider.dataset.channel;
      const card = slider.closest(".channel-card");
      const pill = document.getElementById(`state-${ch}`);
      if (ch === "music") {
        slider.value = musicVal;
        document.getElementById("pct-music").textContent = `${musicVal}%`;
        card.classList.toggle("active", musicPlaying);
        if (pill) pill.textContent = musicPlaying ? "ON" : "OFF";
      } else {
        const val = audio.volumes[ch];
        const on = audio.isChannelActive(ch);
        slider.value = val;
        document.getElementById(`pct-${ch}`).textContent = `${val}%`;
        card.classList.toggle("active", on);
        if (pill) pill.textContent = on ? "ON" : "OFF";
      }
    });
  }

  soundPresetsEl.addEventListener("click", (e) => {
    const card = e.target.closest(".preset-card");
    if (!card) return;
    if (masterMuted && card.dataset.preset !== "silence") {
      masterMuted = false;
      applyMasterAudio();
    }
    audio.applyPreset(card.dataset.preset);
    soundPresetsEl.querySelectorAll(".preset-card").forEach((c) => c.classList.toggle("active", c === card));
    syncSoundUI();
  });

  // Remember last non-zero level for click-to-toggle channel cards
  const savedChannelVol = { music: 80, rain: 55, wind: 42, vinyl: 45, drone: 40, chimes: 45 };

  document.querySelectorAll("#mixer-grid .channel-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("input")) return; // let slider drag normally
      const ch = card.dataset.channel;
      motion.triggerSquash(card);

      if (ch === "music") {
        if (masterMuted) { masterMuted = false; applyMasterAudio(); }
        if (radio.getMusicVolume() === 0) radio.setMusicVolume(savedChannelVol.music || 80);
        if (currentTrackIdx < 0) playMikuTrack(0);
        else radio.togglePlay();
        syncSoundUI();
        return;
      }

      if (audio.isChannelActive(ch)) {
        savedChannelVol[ch] = audio.volumes[ch] || savedChannelVol[ch] || 50;
        audio.setChannel(ch, 0);
      } else {
        if (masterMuted) { masterMuted = false; applyMasterAudio(); }
        const restore = audio.volumes[ch] > 0 ? audio.volumes[ch] : (savedChannelVol[ch] || 50);
        audio.setChannel(ch, restore);
      }
      soundPresetsEl.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
      syncSoundUI();
    });
  });

  channelSliders.forEach((slider) => {
    slider.addEventListener("input", () => {
      const ch = slider.dataset.channel;
      const val = Number(slider.value);
      if (val > 0) savedChannelVol[ch] = val;
      if (masterMuted && val > 0) {
        masterMuted = false;
        applyMasterAudio();
      }
      if (ch === "music") {
        radio.setMusicVolume(val);
      } else {
        audio.setChannel(ch, val);
        soundPresetsEl.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
      }
      syncSoundUI();
    });
  });

  // Mode-Unique ASCII & Dot-Matrix Music Visualizer (Sound Parlor + Zen Music Card!)
  const VIS_STYLES = {
    toxic:     { type: "ascii", glyphs: ["·", "°", "○", "░", "▒", "▓", "█"] },
    sakura:    { type: "ascii", glyphs: ["·", ":", "+", "*", "✿"] },
    camellia:  { type: "ascii", glyphs: ["·", "∘", "○", "❀", "✿"] },
    melody:    { type: "ascii", glyphs: ["·", "♩", "♪", "♫", "♬"] },
    bamboo:    { type: "ascii", glyphs: ["·", "╵", "│", "┃", "║"] },
    higanbana: { type: "ascii", glyphs: ["·", "˙", "✦", "✺", "✹"] },
    goldfish:  { type: "ascii", glyphs: ["·", "~", "≈", "≋", "●"] },
    bubbles:   { type: "ascii", glyphs: ["·", "°", "∘", "○", "◎"] },
    fish:      { type: "ascii", glyphs: ["·", "~", "≈", "○", "●"] },
    snow:      { type: "ascii", glyphs: ["·", "˙", "*", "❄", "✦"] },
    phantom:   { type: "ascii", glyphs: ["·", "∘", "⋆", "✦", "✧"] },
    starlight: { type: "ascii", glyphs: ["·", "∘", "⋆", "✦", "☾"] },
    apple:     { type: "dotmatrix" },
    filigree:  { type: "dotmatrix" },
    lantern:   { type: "dotmatrix" },
  };

  let visRafId = null;

  function renderModeVisualizer(ctx, canvasEl, active) {
    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    const s = scenes[currentSceneIdx] || scenes[0];
    const style = VIS_STYLES[s.pixelTheme] || { type: "dotmatrix" };
    const ambData = audio.getFrequencyData();
    const musicActive = !masterMuted && radio.isPlaying() && radio.getMusicVolume() > 0;
    const c1 = s.accent || "#5cd4c6";
    const c2 = s.accent2 || "#f5c97b";

    if (style.type === "ascii") {
      const cols = w > 400 ? 44 : 22;
      const cellW = w / cols;
      ctx.font = w > 400 ? '13px "Cascadia Code", monospace' : '11px "Cascadia Code", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < cols; i++) {
        const ambVal = ambData ? ambData[i] / 255 : 0;
        const musicVal = musicActive
          ? (0.25 + 0.38 * Math.abs(Math.sin(visPhase + i * 0.31)) + 0.25 * Math.abs(Math.cos(visPhase * 1.4 - i * 0.19))) *
            ((radio.getMusicVolume() * masterVolume) / 10000)
          : 0;
        const val = active ? Math.min(1, Math.max(ambVal, musicVal, 0.08)) : 0.06;
        const gIdx = Math.min(style.glyphs.length - 1, Math.floor(val * style.glyphs.length));
        const glyph = style.glyphs[gIdx];
        const x = i * cellW + cellW / 2;
        const y = h / 2 + (active ? Math.sin(visPhase * 1.2 + i * 0.4) * (h * 0.18 * val) : 0);

        ctx.fillStyle = val > 0.55 ? c2 : c1;
        ctx.globalAlpha = active ? 0.35 + val * 0.65 : 0.28;
        ctx.fillText(glyph, x, y);
      }
    } else {
      // Crisp LED Dot-Matrix Grid (5 rows x N columns)
      const rows = 5;
      const cols = w > 400 ? 46 : 24;
      const cellW = w / cols;
      const cellH = h / rows;
      const dotR = Math.max(1.5, Math.min(cellW, cellH) * 0.32);

      for (let i = 0; i < cols; i++) {
        const ambVal = ambData ? ambData[i] / 255 : 0;
        const musicVal = musicActive
          ? (0.25 + 0.38 * Math.abs(Math.sin(visPhase + i * 0.29)) + 0.24 * Math.abs(Math.cos(visPhase * 1.3 - i * 0.17))) *
            ((radio.getMusicVolume() * masterVolume) / 10000)
          : 0;
        const val = active ? Math.min(1, Math.max(ambVal, musicVal, 0.05)) : 0.05;
        const litRows = active ? Math.max(1, Math.round(val * rows)) : 1;

        for (let r = 0; r < rows; r++) {
          const fromBottom = rows - 1 - r;
          const isLit = fromBottom < litRows;
          ctx.fillStyle = isLit ? (fromBottom >= rows - 2 ? c2 : c1) : "rgba(246,232,206,0.12)";
          ctx.globalAlpha = isLit ? (active ? 0.88 : 0.28) : 0.25;
          ctx.fillRect(
            Math.round(i * cellW + cellW / 2 - dotR),
            Math.round(r * cellH + cellH / 2 - dotR),
            Math.round(dotR * 2),
            Math.round(dotR * 2)
          );
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawVisualizerLoop() {
    const inZen = appShell.classList.contains("zen-mode");
    const visible = (activeView === "soundscape" || activeView === "sanctuary" || inZen) && !document.hidden;
    const isActive = visible && !masterMuted && (radio.isPlaying() || audio.isPlaying());

    if (isActive) visPhase += radio.isPlaying() ? 0.06 : 0.025;
    if (activeView === "soundscape") renderModeVisualizer(visCtx, visualizerCanvas, isActive);
    if (activeView === "sanctuary" && !inZen) renderModeVisualizer(sanctuaryVisCtx, sanctuaryVisCanvas, isActive);
    if (inZen) renderModeVisualizer(zenVisCtx, zenVisCanvas, isActive);

    if (isActive) {
      visRafId = requestAnimationFrame(drawVisualizerLoop);
    } else {
      visRafId = null;
    }
  }

  function ensureVisualizerLoop() {
    if (!visRafId) {
      visRafId = requestAnimationFrame(drawVisualizerLoop);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) ensureVisualizerLoop();
  });

  // ========================================================================
  // 5B. WAYBAR CLOCK, CREATIVE CANVAS & HANKO MOOD STAMP
  // ========================================================================
  function updateEwwClock() {
    const now = new Date();
    ewwClock.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
  updateEwwClock();
  setInterval(updateEwwClock, 15000);

  function cycleCreativeCanvas() {
    const next = creative.cycleMode();
    creativeModeLabel.textContent = next.toUpperCase();
    motion.triggerSquash(creativeModeBtn);
    showToast(`Creative Canvas: ${next.toUpperCase()}`);
  }
  creativeModeBtn.addEventListener("click", cycleCreativeCanvas);

  const HANKO_MOODS = [
    { glyph: "集中", label: "Shūchū — Deep Focus" },
    { glyph: "静寂", label: "Seijaku — Stillness" },
    { glyph: "没頭", label: "Bottō — Immersion" },
    { glyph: "無心", label: "Mushin — Clear Mind" },
    { glyph: "栞", label: "Shiori — Guidepost" },
  ];
  let hankoIdx = 0;
  hankoStamp.addEventListener("click", () => {
    hankoIdx = (hankoIdx + 1) % HANKO_MOODS.length;
    hankoGlyph.textContent = HANKO_MOODS[hankoIdx].glyph;
    motion.triggerSquash(hankoStamp);
    showToast(`Stamp: ${HANKO_MOODS[hankoIdx].label}`);
  });

  // ========================================================================
  // 5B. ORIGIN-AWARE QUICK STUDIO MENU
  // ========================================================================
  const originMenu = motion.createOriginMenu(originMenuEl);

  quickMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (originMenu.isOpen()) originMenu.close();
    else originMenu.openFromAnchor(quickMenuBtn);
  });

  document.addEventListener("contextmenu", (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    originMenu.openAt(e.clientX, e.clientY);
  });

  originMenuEl.addEventListener("click", (e) => {
    const item = e.target.closest(".origin-menu-item");
    if (!item) return;
    const action = item.dataset.action;
    originMenu.close();

    if (action === "toggle-timer") toggleTimer();
    else if (action === "toggle-music") deckPlayBtn.click();
    else if (action === "next-track") playMikuTrack(currentTrackIdx + 1);
    else if (action === "toggle-mute") toggleMasterMute();
    else if (action === "cycle-bg") cycleCreativeCanvas();
    else if (action === "next-scene") applyScene(currentSceneIdx + 1);
    else if (action === "zen") setZenMode(!appShell.classList.contains("zen-mode"));
    else if (action === "breathe") breatheModal.classList.remove("hidden");
  });

  // ========================================================================
  // 6. RECALL STUDIO (3D SPACED-REPETITION FLASHCARDS)
  // ========================================================================
  function getActiveDeck() {
    return decks.find((d) => d.id === activeDeckId) || decks[0] || null;
  }

  function renderRecall() {
    deckCountLabel.textContent = `${decks.length} ${decks.length === 1 ? "deck" : "decks"}`;
    deckListEl.innerHTML = "";

    decks.forEach((d) => {
      const mastered = d.cards.filter((c) => c.level >= 2).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "deck-item" + (d.id === activeDeckId ? " active" : "");
      btn.innerHTML = `
        <strong>${escapeHtml(d.name)}</strong>
        <small>${mastered}/${d.cards.length}</small>
      `;
      btn.addEventListener("click", () => {
        activeDeckId = d.id;
        currentCardIdx = 0;
        isCardFlipped = false;
        renderRecall();
      });
      deckListEl.appendChild(btn);
    });

    const deck = getActiveDeck();
    if (!deck) return;

    activeDeckName.textContent = deck.name;
    const masteredCount = deck.cards.filter((c) => c.level >= 2).length;
    const total = deck.cards.length;
    deckMasteryLabel.textContent = `${masteredCount} / ${total} mastered`;
    deckMasteryFill.style.width = total > 0 ? `${Math.round((masteredCount / total) * 100)}%` : "0%";

    flashcardEl.classList.toggle("flipped", isCardFlipped);

    if (total === 0) {
      cardIndexBadge.textContent = "EMPTY DECK";
      cardFrontText.textContent = "Add your first study card on the left.";
      cardBackText.textContent = "Active recall strengthens memory fast.";
      return;
    }

    currentCardIdx = ((currentCardIdx % total) + total) % total;
    const card = deck.cards[currentCardIdx];
    const lvlLabel = card.level >= 2 ? " · MASTERED" : card.level === 1 ? " · LEARNING" : "";
    cardIndexBadge.textContent = `CARD ${currentCardIdx + 1} / ${total}${lvlLabel}`;
    cardFrontText.textContent = card.front;
    cardBackText.textContent = card.back;
  }

  function flipCard() {
    const deck = getActiveDeck();
    if (!deck || deck.cards.length === 0) return;
    isCardFlipped = !isCardFlipped;
    flashcardEl.classList.toggle("flipped", isCardFlipped);
  }

  function rateCard(rating) {
    const deck = getActiveDeck();
    if (!deck || deck.cards.length === 0) return;
    const card = deck.cards[currentCardIdx];
    if (rating === "again") card.level = 0;
    else if (rating === "good") card.level = Math.max(1, card.level);
    else if (rating === "mastered") card.level = 2;

    storage.saveDecks(decks);
    isCardFlipped = false;
    currentCardIdx = (currentCardIdx + 1) % deck.cards.length;
    renderRecall();
  }

  flashcardScene.addEventListener("click", flipCard);
  rateBtns.forEach((btn) => btn.addEventListener("click", () => rateCard(btn.dataset.rate)));

  shuffleDeckBtn.addEventListener("click", () => {
    const deck = getActiveDeck();
    if (!deck || deck.cards.length < 2) return;
    for (let i = deck.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck.cards[i], deck.cards[j]] = [deck.cards[j], deck.cards[i]];
    }
    currentCardIdx = 0;
    isCardFlipped = false;
    storage.saveDecks(decks);
    renderRecall();
    showToast("Deck shuffled");
  });

  addCardForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const deck = getActiveDeck();
    if (!deck) return;
    const front = cardFrontInput.value.trim();
    const back = cardBackInput.value.trim();
    if (!front || !back) return;
    deck.cards.push({ id: "card_" + Date.now().toString(36), front, back, level: 0 });
    storage.saveDecks(decks);
    cardFrontInput.value = "";
    cardBackInput.value = "";
    currentCardIdx = deck.cards.length - 1;
    isCardFlipped = false;
    renderRecall();
    showToast("Card added to deck");
  });

  deleteCardBtn.addEventListener("click", () => {
    const deck = getActiveDeck();
    if (!deck || deck.cards.length === 0) return;
    deck.cards.splice(currentCardIdx, 1);
    storage.saveDecks(decks);
    currentCardIdx = Math.max(0, currentCardIdx - 1);
    isCardFlipped = false;
    renderRecall();
    showToast("Card removed");
  });

  // New Deck Modal
  function closeDeckModal() { deckModal.classList.add("hidden"); }
  newDeckBtn.addEventListener("click", () => {
    newDeckNameInput.value = "";
    deckModal.classList.remove("hidden");
    setTimeout(() => newDeckNameInput.focus(), 40);
  });
  deckModalClose.addEventListener("click", closeDeckModal);
  deckModalCancel.addEventListener("click", closeDeckModal);
  newDeckForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = newDeckNameInput.value.trim();
    if (!name) return;
    const newDeck = { id: "deck_" + Date.now().toString(36), name, cards: [] };
    decks.push(newDeck);
    activeDeckId = newDeck.id;
    currentCardIdx = 0;
    isCardFlipped = false;
    storage.saveDecks(decks);
    closeDeckModal();
    renderRecall();
    showToast(`Created deck "${name}"`);
  });

  // ========================================================================
  // 7. RHYTHM ANALYTICS & DAILY GOAL
  // ========================================================================
  function refreshTodayStrip() {
    const stats = storage.getStats();
    todayMinutesEl.textContent = stats.todayMinutes >= 60
      ? `${Math.floor(stats.todayMinutes / 60)}h ${stats.todayMinutes % 60}m`
      : `${stats.todayMinutes}m`;
    goalTargetLabel.textContent = `${dailyGoal}m`;
    todaySessionsEl.textContent = String(stats.todaySessions);
    streakDaysEl.textContent = `${stats.streak}d`;
    const pct = Math.min(100, Math.round((stats.todayMinutes / dailyGoal) * 100));
    goalFill.style.width = `${pct}%`;
  }

  function syncGoalSelector() {
    goalSelector.querySelectorAll(".dur-chip").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.goal) === dailyGoal);
    });
  }
  syncGoalSelector();
  goalSelector.addEventListener("click", (e) => {
    const btn = e.target.closest(".dur-chip");
    if (!btn) return;
    dailyGoal = Number(btn.dataset.goal);
    storage.setDailyGoal(dailyGoal);
    syncGoalSelector();
    refreshTodayStrip();
    showToast(`Daily goal set to ${dailyGoal / 60}h`);
  });

  function renderInsights() {
    const stats = storage.getStats();
    kpiTotalTime.textContent = `${Math.floor(stats.totalMinutes / 60)}h ${stats.totalMinutes % 60}m`;
    kpiTotalSessions.textContent = String(stats.totalSessions);
    kpiStreak.textContent = `${stats.streak} ${stats.streak === 1 ? "day" : "days"}`;
    kpiTopCraft.textContent = stats.topCraft;

    // Daily Goal Ring in Almanac Hero
    if (rhythmGoalRing) {
      const ringC = 2 * Math.PI * 46;
      const pct = Math.min(100, Math.round((stats.todayMinutes / dailyGoal) * 100));
      rhythmGoalRing.style.strokeDasharray = `${ringC}`;
      rhythmGoalRing.style.strokeDashoffset = `${ringC * (1 - pct / 100)}`;
      rhythmGoalPct.textContent = `${pct}%`;
      rhythmTodayBig.textContent = `${stats.todayMinutes}m of ${dailyGoal}m`;
      rhythmCheer.textContent =
        pct >= 100 ? "Daily sanctuary goal fulfilled — well done!" :
        pct >= 50 ? "Past halfway — your rhythm is glowing nicely." :
        stats.todayMinutes > 0 ? "A calm start sets the tone for the whole day." :
        "Every quiet minute counts toward your rhythm.";
    }

    const maxDay = Math.max(25, ...stats.last7.map((d) => d.minutes));
    const weekSum = stats.last7.reduce((acc, d) => acc + d.minutes, 0);
    weekTotalLabel.textContent = `${weekSum}m total`;

    weekBars.innerHTML = stats.last7.map((d) => {
      const pct = Math.round((d.minutes / maxDay) * 100);
      return `
        <div class="bar-col">
          <span class="bar-val">${d.minutes > 0 ? d.minutes : ""}</span>
          <div class="bar-track"><div class="bar-fill" style="height:${pct}%"></div></div>
          <span class="bar-day">${d.label}</span>
        </div>`;
    }).join("");

    const craftEntries = Object.entries(stats.byCraft).sort((a, b) => b[1] - a[1]);
    if (craftEntries.length === 0) {
      craftBars.innerHTML = `<div class="empty-state">Complete a focus block to see your craft breakdown.</div>`;
    } else {
      craftBars.innerHTML = craftEntries.map(([craft, mins]) => {
        const pct = Math.max(4, Math.round((mins / stats.totalMinutes) * 100));
        return `
          <div class="craft-row">
            <div class="craft-row-top"><span>${escapeHtml(craft)}</span><span>${mins}m (${pct}%)</span></div>
            <div class="craft-row-track"><div class="craft-row-fill" style="width:${pct}%"></div></div>
          </div>`;
      }).join("");
    }

    heatmapGrid.innerHTML = stats.last28.map((d) => {
      let lvl = "";
      if (d.minutes >= 90) lvl = "l4";
      else if (d.minutes >= 50) lvl = "l3";
      else if (d.minutes >= 25) lvl = "l2";
      else if (d.minutes > 0) lvl = "l1";
      return `<div class="heat-cell ${lvl}" title="${d.key}: ${d.minutes} min"></div>`;
    }).join("");
  }

  clearHistoryBtn.addEventListener("click", () => {
    storage.clearSessions();
    refreshTodayStrip();
    renderInsights();
    showToast("Analytics reset");
  });

  // ========================================================================
  // 8. BREATHING RESET GUIDE
  // ========================================================================
  const BREATHE_SEQUENCES = {
    box: [
      { phase: "Inhale", secs: 4, scale: "expand" },
      { phase: "Hold", secs: 4, scale: "expand" },
      { phase: "Exhale", secs: 4, scale: "contract" },
      { phase: "Hold", secs: 4, scale: "contract" },
    ],
    calm: [
      { phase: "Inhale", secs: 4, scale: "expand" },
      { phase: "Hold", secs: 7, scale: "expand" },
      { phase: "Exhale", secs: 8, scale: "contract" },
    ],
  };

  function stopBreathing() {
    breatheRunning = false;
    if (breatheTimer) clearTimeout(breatheTimer);
    breatheOrb.classList.remove("expand", "contract");
    breathePhaseEl.textContent = "Ready";
    breatheCountEl.textContent = "";
    breatheToggleBtn.textContent = "Start Breathing";
  }

  function runBreatheStep(stepIdx) {
    if (!breatheRunning) return;
    const seq = BREATHE_SEQUENCES[breathePattern];
    const step = seq[stepIdx % seq.length];
    breatheOrb.style.transitionDuration = `${step.secs}s`;
    breatheOrb.classList.remove("expand", "contract");
    breatheOrb.classList.add(step.scale);
    breathePhaseEl.textContent = step.phase;

    let left = step.secs;
    breatheCountEl.textContent = `${left}s`;
    const countTick = () => {
      if (!breatheRunning) return;
      left -= 1;
      if (left > 0) {
        breatheCountEl.textContent = `${left}s`;
        breatheTimer = setTimeout(countTick, 1000);
      } else {
        runBreatheStep(stepIdx + 1);
      }
    };
    breatheTimer = setTimeout(countTick, 1000);
  }

  breatheOpenBtn.addEventListener("click", () => breatheModal.classList.remove("hidden"));
  breatheCloseBtn.addEventListener("click", () => {
    stopBreathing();
    breatheModal.classList.add("hidden");
  });
  breathePatternsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".dur-chip");
    if (!btn) return;
    breathePattern = btn.dataset.pattern;
    breathePatternsEl.querySelectorAll(".dur-chip").forEach((b) => b.classList.toggle("active", b === btn));
    if (breatheRunning) {
      stopBreathing();
      breatheRunning = true;
      breatheToggleBtn.textContent = "Stop";
      runBreatheStep(0);
    }
  });
  breatheToggleBtn.addEventListener("click", () => {
    if (breatheRunning) stopBreathing();
    else {
      breatheRunning = true;
      breatheToggleBtn.textContent = "Stop";
      runBreatheStep(0);
    }
  });

  // ========================================================================
  // 9. KEYBOARD SHORTCUTS & BOOT
  // ========================================================================
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA";

    if (e.key === "Escape") {
      if (originMenu.isOpen()) {
        originMenu.close();
      } else if (!breatheModal.classList.contains("hidden")) {
        stopBreathing();
        breatheModal.classList.add("hidden");
      } else if (!deckModal.classList.contains("hidden")) {
        closeDeckModal();
      } else if (appShell.classList.contains("zen-mode")) {
        setZenMode(false);
      }
      return;
    }

    if (isTyping) return;

    if (activeView === "recall") {
      if (e.key.toLowerCase() === "f") { flipCard(); return; }
      if (e.key === "1") { rateCard("again"); return; }
      if (e.key === "2") { rateCard("good"); return; }
      if (e.key === "3") { rateCard("mastered"); return; }
    }

    if (e.code === "Space") {
      e.preventDefault();
      toggleTimer();
    } else if (e.key.toLowerCase() === "r") {
      resetBtn.click();
    } else if (e.key.toLowerCase() === "z") {
      setZenMode(!appShell.classList.contains("zen-mode"));
    } else if (e.key.toLowerCase() === "m") {
      toggleMasterMute();
    } else if (e.key.toLowerCase() === "p") {
      deckPlayBtn.click();
    } else if (e.key.toLowerCase() === "n") {
      playMikuTrack(currentTrackIdx + 1);
    } else if (e.key.toLowerCase() === "b") {
      breatheModal.classList.remove("hidden");
    } else if (e.key.toLowerCase() === "g") {
      cycleCreativeCanvas();
    }
  });

  creative.init(creativeCanvas, pixelOverlay);
  creativeModeLabel.textContent = creative.getMode().toUpperCase();
  renderGallery();
  applyScene(currentSceneIdx);
  renderMikuTracks();
  renderRecall();
  updateTimerUI();
  refreshTodayStrip();
  renderInsights();
  applyMasterAudio();
  syncSoundUI();
  motion.initAll();
})();

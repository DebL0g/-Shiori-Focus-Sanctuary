// Shiori — Focus Sanctuary Controller
(() => {
  const scenes = window.SHIORI_SCENES;
  const storage = window.ShioriStorage;
  const audio = window.ShioriAudio;
  const radio = window.ShioriRadio;
  const motion = window.ShioriMotion;

  const ORBIT_R = 118;
  const ORBIT_C = 2 * Math.PI * ORBIT_R;

  // Core DOM
  const appShell = document.getElementById("app-shell");
  const backdrop = document.getElementById("backdrop");
  const titlebarScene = document.getElementById("titlebar-scene");
  const navTabs = document.getElementById("nav-tabs");
  const views = document.querySelectorAll(".view");
  const toastEl = document.getElementById("toast");

  // Hero art
  const heroArtShell = document.getElementById("hero-art-shell");
  const heroArtImg = document.getElementById("hero-art-img");
  const artCoord = document.getElementById("art-coord");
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
    requestAnimationFrame(() => motion.refreshGlides());
    if (viewName === "rhythm") renderInsights();
    if (viewName === "recall") renderRecall();
  }

  navTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-tab");
    if (!btn) return;
    switchView(btn.dataset.view);
  });

  mikuMiniPill.addEventListener("click", () => switchView("soundscape"));

  function setZenMode(enabled) {
    appShell.classList.toggle("zen-mode", enabled);
    zenExitBtn.classList.toggle("hidden", !enabled);
    if (enabled) switchView("sanctuary");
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
    root.setProperty("--accent-soft", s.accentSoft);
    root.setProperty("--accent-glow", s.accentGlow);

    backdrop.style.backgroundImage = `url("${s.image}")`;
    motion.handoffImage(heroArtShell, heroArtImg, s.image, s.title);

    artCoord.textContent = s.coord;
    artJp.textContent = s.jp;
    artTitle.textContent = s.title;
    artQuote.textContent = s.quote;
    artIndex.textContent = `${String(currentSceneIdx + 1).padStart(2, "0")} / ${String(scenes.length).padStart(2, "0")}`;
    titlebarScene.textContent = s.title;

    galleryGrid.querySelectorAll(".gallery-card").forEach((card) => {
      card.classList.toggle("active", card.dataset.id === s.id);
    });
  }

  function renderGallery() {
    galleryGrid.innerHTML = "";
    scenes.forEach((s, idx) => {
      const card = document.createElement("button");
      card.className = "gallery-card" + (idx === currentSceneIdx ? " active" : "");
      card.dataset.id = s.id;
      card.type = "button";
      card.innerHTML = `
        <img src="${s.image}" alt="${escapeHtml(s.title)}" loading="lazy">
        <span class="gallery-swatch" style="background:${s.accent}"></span>
        <div class="gallery-card-overlay">
          <span class="gallery-jp">${escapeHtml(s.jp)}</span>
          <span class="gallery-name">${escapeHtml(s.title)}</span>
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
        mode === "focus" ? "DEEP IMMERSION" :
        mode === "flow" ? "OPEN FLOW" :
        "RESTORING ENERGY";
      startBtnLabel.textContent = "Pause";
      startBtnIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    } else {
      timerStatus.textContent =
        mode === "focus" ? "READY TO IMMERSE" :
        mode === "flow" ? "UNBOUNDED FLOW" :
        "QUIET PAUSE";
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

    mikuMiniPill.classList.toggle("playing", Boolean(playing));
    if (currentTrackIdx >= 0 && mikuTracks[currentTrackIdx]) {
      miniTrackName.textContent = playing
        ? mikuTracks[currentTrackIdx].title
        : `Paused · ${mikuTracks[currentTrackIdx].title}`;
    } else {
      miniTrackName.textContent = "Sound Studio · Off";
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

  // Unified 6-Channel Mixer (Music + 5 Procedural Ambient Channels)
  function syncSoundUI() {
    const ambientPlaying = audio.isPlaying();
    const musicPlaying = radio.isPlaying();
    const musicVal = radio.getMusicVolume();

    const parts = [];
    if (musicPlaying) parts.push("Music");
    const ambSummary = audio.getActiveSummary();
    if (ambientPlaying && ambSummary !== "Silent") parts.push(ambSummary);
    activeSoundLabelEl.textContent = masterMuted
      ? "Master Muted"
      : parts.length > 0 ? parts.join(" + ") : "Ready";

    channelSliders.forEach((slider) => {
      const ch = slider.dataset.channel;
      if (ch === "music") {
        slider.value = musicVal;
        document.getElementById("pct-music").textContent = `${musicVal}%`;
        slider.closest(".channel-card").classList.toggle("active", !masterMuted && musicVal > 0);
      } else {
        const val = audio.volumes[ch];
        slider.value = val;
        document.getElementById(`pct-${ch}`).textContent = `${val}%`;
        slider.closest(".channel-card").classList.toggle("active", ambientPlaying && val > 0);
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

  channelSliders.forEach((slider) => {
    slider.addEventListener("input", () => {
      const ch = slider.dataset.channel;
      if (masterMuted && Number(slider.value) > 0) {
        masterMuted = false;
        applyMasterAudio();
      }
      if (ch === "music") {
        radio.setMusicVolume(slider.value);
      } else {
        audio.setChannel(ch, slider.value);
        soundPresetsEl.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
      }
      syncSoundUI();
    });
  });

  function drawVisualizer() {
    const w = visualizerCanvas.width;
    const h = visualizerCanvas.height;
    visCtx.clearRect(0, 0, w, h);

    const ambData = audio.getFrequencyData();
    const musicActive = !masterMuted && radio.isPlaying() && radio.getMusicVolume() > 0;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#39c5bb";
    const bars = 56;
    const gap = w / bars;
    visPhase += musicActive ? 0.055 : 0.015;

    for (let i = 0; i < bars; i++) {
      const ambVal = ambData ? ambData[i] / 255 : 0;
      const musicVal = musicActive
        ? (0.28 + 0.34 * Math.abs(Math.sin(visPhase + i * 0.27)) + 0.22 * Math.abs(Math.cos(visPhase * 1.3 - i * 0.14))) *
          ((radio.getMusicVolume() * masterVolume) / 10000)
        : 0;
      const combined = Math.min(1, Math.max(ambVal, musicVal, 0.05));
      const barH = Math.max(3, combined * (h - 8));
      const x = i * gap + gap * 0.24;
      const y = (h - barH) / 2;
      visCtx.fillStyle = (ambVal > 0.02 || musicActive) ? accent : "rgba(255,255,255,0.14)";
      visCtx.globalAlpha = (ambVal > 0.02 || musicActive) ? 0.35 + combined * 0.65 : 0.35;
      visCtx.beginPath();
      visCtx.roundRect(x, y, Math.max(3, gap * 0.48), barH, 3);
      visCtx.fill();
    }
    visCtx.globalAlpha = 1;
    requestAnimationFrame(drawVisualizer);
  }
  requestAnimationFrame(drawVisualizer);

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
    }
  });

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

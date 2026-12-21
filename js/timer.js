// Focus timer. Time is derived from timestamps (not tick counting), so it
// stays exact when the window is minimized or the machine is busy.
window.ShioriTimer = (() => {
  const { bus, $, toast, formatTime, native } = window.Shiori;
  const storage = window.ShioriStorage;
  const audio = window.ShioriAudio;
  const motion = window.ShioriMotion;

  const ORBIT_C = 2 * Math.PI * 118;
  const MODE_LABEL = { focus: "Deep Focus", short: "Tea Break", long: "Long Rest", flow: "Flow" };

  function readTimerPrefs() {
    const p = storage.getPrefs();
    const clamp = (v, lo, hi, fb) => {
      const n = Math.round(Number(v));
      return Number.isFinite(n) && n >= lo && n <= hi ? n : fb;
    };
    return {
      focusMins: clamp(p.focusMins, 5, 180, 25),
      shortMins: clamp(p.shortBreakMins, 1, 30, 5),
      longMins: clamp(p.longBreakMins, 5, 60, 15),
      notifyOnComplete: p.notifyOnComplete !== false,
      chimeOnComplete: p.chimeOnComplete !== false,
      autoReflect: p.autoReflect !== false,
    };
  }

  let tPrefs = readTimerPrefs();
  let mode = "focus";
  let focusMins = tPrefs.focusMins;
  let totalSeconds = focusMins * 60;
  let remainingAtPause = totalSeconds; // seconds left while paused
  let endAt = 0; // timestamp when a running countdown hits zero
  let flowBase = 0; // flow seconds banked before the current run
  let flowStartedAt = 0;
  let running = false;
  let ticker = null;
  let autoCycle = storage.getAutoCycle();
  let currentCraft = storage.getLastCraft();
  let pendingReflection = null;

  const modeSeconds = (m) => (m === "focus" ? focusMins * 60 : m === "short" ? tPrefs.shortMins * 60 : m === "long" ? tPrefs.longMins * 60 : 0);

  const el = {
    modeBar: $("mode-bar"),
    autoCycle: $("auto-cycle-btn"),
    orbitalWrap: $("orbital-wrap"),
    orbit: $("orbit-progress"),
    status: $("timer-status"),
    readout: $("timer-readout"),
    durations: $("duration-presets"),
    start: $("start-btn"),
    startLabel: $("start-btn-label"),
    startIcon: $("start-btn-icon"),
    reset: $("reset-btn"),
    complete: $("complete-btn"),
    intention: $("intention-input"),
    crafts: $("craft-tags"),
    seal: $("desk-mode-seal"),
    reflect: $("reflect-modal"),
    reflectSummary: $("reflect-summary"),
    reflectNote: $("reflect-note"),
    reflectMoods: $("reflect-moods"),
  };

  el.orbit.style.strokeDasharray = `${ORBIT_C}`;

  // ---------------------------------------------------------------- core math
  function remaining() {
    if (!running) return remainingAtPause;
    return Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  }
  function flowElapsed() {
    return running ? flowBase + Math.floor((Date.now() - flowStartedAt) / 1000) : flowBase;
  }
  function elapsedThisBlock() {
    return mode === "flow" ? flowElapsed() : totalSeconds - remaining();
  }

  function snapshot() {
    const secs = mode === "flow" ? flowElapsed() : remaining();
    return {
      mode,
      modeLabel: MODE_LABEL[mode],
      running,
      readout: formatTime(secs),
      seconds: secs,
      progress: mode === "flow" ? (flowElapsed() % 3600) / 3600 : totalSeconds > 0 ? 1 - remaining() / totalSeconds : 0,
    };
  }

  // ---------------------------------------------------------------- render
  const PLAY_ICON = `<polygon points="6 4 20 12 6 20 6 4"/>`;
  const PAUSE_ICON = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;

  function render() {
    const s = snapshot();
    el.readout.textContent = s.readout;
    const frac = mode === "flow" ? s.progress : totalSeconds > 0 ? remaining() / totalSeconds : 0;
    el.orbit.style.strokeDashoffset = `${ORBIT_C * (1 - frac)}`;
    el.orbitalWrap.classList.toggle("running", running);

    if (running) {
      el.status.textContent = mode === "focus" ? "Deep Immersion" : mode === "flow" ? "Open Flow" : "Tea & Rest";
      el.seal.textContent = mode === "focus" ? "In Focus" : mode === "flow" ? "In Flow" : "Resting";
      el.startLabel.textContent = "Pause";
      el.startIcon.innerHTML = PAUSE_ICON;
    } else {
      const paused = mode === "flow" ? flowBase > 0 : remainingAtPause < totalSeconds;
      el.status.textContent = paused ? "Paused" : mode === "focus" ? "Ready to Immerse" : mode === "flow" ? "Unbounded Flow" : "Quiet Pause";
      el.seal.textContent = paused ? "Paused" : "At Rest";
      el.startLabel.textContent = paused ? "Resume" : mode === "focus" ? "Begin Focus" : mode === "flow" ? "Enter Flow" : "Begin Rest";
      el.startIcon.innerHTML = PLAY_ICON;
    }
    document.title = running ? `${s.readout} · ${MODE_LABEL[mode]} — Shiori` : "Shiori — Focus Sanctuary";
    bus.emit("timer:tick", s);
  }

  // ---------------------------------------------------------------- control
  function startTicker() {
    clearInterval(ticker);
    ticker = setInterval(() => {
      if (!running) return;
      if (mode !== "flow" && remaining() <= 0) {
        complete(true);
        return;
      }
      render();
    }, 250);
  }

  function start() {
    if (running) return;
    running = true;
    if (mode === "flow") flowStartedAt = Date.now();
    else endAt = Date.now() + remainingAtPause * 1000;
    startTicker();
    render();
    bus.emit("timer:state", snapshot());
  }

  function pause() {
    if (!running) return;
    if (mode === "flow") flowBase = flowElapsed();
    else remainingAtPause = remaining();
    running = false;
    clearInterval(ticker);
    render();
    bus.emit("timer:state", snapshot());
  }

  function toggle() { if (running) pause(); else start(); }

  function resetBlock() {
    running = false;
    clearInterval(ticker);
    if (mode === "flow") { flowBase = 0; }
    else { remainingAtPause = totalSeconds; }
    render();
    bus.emit("timer:state", snapshot());
  }

  function setMode(next) {
    pause();
    mode = next;
    el.modeBar.querySelectorAll(".mode-pill").forEach((p) => p.classList.toggle("active", p.dataset.mode === next));
    el.durations.classList.toggle("is-hidden", mode !== "focus");
    totalSeconds = modeSeconds(mode);
    resetBlock();
    motion.refreshGlides();
  }

  function setFocusMinutes(mins) {
    focusMins = Math.max(5, Math.min(180, Math.round(Number(mins) || 25)));
    tPrefs.focusMins = focusMins;
    storage.setPref("focusMins", focusMins);
    el.durations.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.mins) === focusMins));
    motion.refreshGlides();
    if (mode === "focus") {
      totalSeconds = focusMins * 60;
      resetBlock();
    }
  }

  function setAutoCycle(on) {
    autoCycle = Boolean(on);
    storage.setAutoCycle(autoCycle);
    el.autoCycle.classList.toggle("active", autoCycle);
  }

  function applyPrefs(patch = {}) {
    if (patch.focusMins !== undefined) {
      const m = Math.max(5, Math.min(180, Math.round(Number(patch.focusMins) || 25)));
      storage.setPref("focusMins", m);
      focusMins = m;
      el.durations.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.mins) === m));
    }
    if (patch.shortBreakMins !== undefined) storage.setPref("shortBreakMins", Math.max(1, Math.min(30, Math.round(Number(patch.shortBreakMins) || 5))));
    if (patch.longBreakMins !== undefined) storage.setPref("longBreakMins", Math.max(5, Math.min(60, Math.round(Number(patch.longBreakMins) || 15))));
    if (typeof patch.notifyOnComplete === "boolean") storage.setPref("notifyOnComplete", patch.notifyOnComplete);
    if (typeof patch.chimeOnComplete === "boolean") storage.setPref("chimeOnComplete", patch.chimeOnComplete);
    if (typeof patch.autoReflect === "boolean") storage.setPref("autoReflect", patch.autoReflect);
    if (typeof patch.autoCycle === "boolean") setAutoCycle(patch.autoCycle);
    tPrefs = readTimerPrefs();
    focusMins = tPrefs.focusMins;
    if (!running && mode !== "flow") {
      totalSeconds = modeSeconds(mode);
      remainingAtPause = totalSeconds;
      render();
      bus.emit("timer:state", snapshot());
    }
  }

  function notify(title, body) {
    if (!tPrefs.notifyOnComplete) return;
    if (native) native.notify(title, body);
    else if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, silent: true });
  }

  // natural = the countdown reached zero; otherwise the user pressed "finish"
  function complete(natural) {
    const finished = mode;
    const elapsed = elapsedThisBlock();
    running = false;
    clearInterval(ticker);
    if (tPrefs.chimeOnComplete) audio.playCompletionChime();

    if (finished === "focus" || finished === "flow") {
      if (natural || elapsed >= 30) {
        const mins = Math.max(1, Math.round(elapsed / 60));
        const session = storage.addSession({
          minutes: mins,
          craft: currentCraft,
          intention: el.intention.value.trim() || "Deep focus block",
          mode: finished,
        });
        bus.emit("session:saved", session);
        toast(`Archived ${mins}m of ${currentCraft}`);
        notify("Shiori — Focus block complete", `${mins}m of ${currentCraft} archived. Time for a gentle pause.`);
        if (tPrefs.autoReflect) openReflection(session);
      } else {
        toast("Too short to archive (under 30 seconds)");
      }
    } else if (natural) {
      toast("Rest complete — ready to return");
      notify("Shiori — Rest complete", "Ready for your next focus block.");
    }

    if (autoCycle && natural && finished !== "flow") {
      setMode(finished === "focus" ? "short" : "focus");
      start();
      return;
    }
    if (mode === "flow") flowBase = 0;
    else remainingAtPause = totalSeconds;
    render();
    bus.emit("timer:state", snapshot());
  }

  // ---------------------------------------------------------------- reflection
  function openReflection(session) {
    pendingReflection = session;
    el.reflectSummary.textContent = `${session.minutes} ${session.minutes === 1 ? "minute" : "minutes"} of ${session.craft} · “${session.intention}”`;
    el.reflectNote.value = "";
    el.reflectMoods.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
    el.reflect.classList.remove("hidden");
    bus.emit("modal:change");
  }

  function closeReflection(save) {
    if (save && pendingReflection) {
      const mood = el.reflectMoods.querySelector("button.active")?.dataset.mood || "";
      const note = el.reflectNote.value.trim();
      if (mood || note) {
        storage.updateSession(pendingReflection.id, { mood, note });
        bus.emit("session:saved", pendingReflection);
        toast("Note saved to your journal");
      }
    }
    pendingReflection = null;
    el.reflect.classList.add("hidden");
    bus.emit("modal:change");
  }

  el.reflectMoods.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const was = b.classList.contains("active");
    el.reflectMoods.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
    if (!was) b.classList.add("active");
  });
  $("reflect-form").addEventListener("submit", (e) => { e.preventDefault(); closeReflection(true); });
  $("reflect-skip").addEventListener("click", () => closeReflection(false));

  // ---------------------------------------------------------------- wiring
  el.autoCycle.classList.toggle("active", autoCycle);
  el.autoCycle.addEventListener("click", () => {
    autoCycle = !autoCycle;
    storage.setAutoCycle(autoCycle);
    el.autoCycle.classList.toggle("active", autoCycle);
    motion.triggerSquash(el.autoCycle);
    toast(autoCycle ? "Auto-cycle on (Focus ↔ Tea Break)" : "Auto-cycle off");
  });

  el.modeBar.addEventListener("click", (e) => {
    const pill = e.target.closest(".mode-pill");
    if (pill) setMode(pill.dataset.mode);
  });
  el.durations.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (chip) setFocusMinutes(Number(chip.dataset.mins));
  });

  el.start.addEventListener("click", toggle);
  el.reset.addEventListener("click", resetBlock);
  el.complete.addEventListener("click", () => complete(false));

  el.intention.value = storage.getLastIntention();
  el.intention.addEventListener("input", () => storage.setLastIntention(el.intention.value));

  function syncCrafts() {
    el.crafts.querySelectorAll(".craft-chip").forEach((c) => c.classList.toggle("active", c.dataset.craft === currentCraft));
  }
  el.crafts.addEventListener("click", (e) => {
    const chip = e.target.closest(".craft-chip");
    if (!chip) return;
    currentCraft = chip.dataset.craft;
    storage.setLastCraft(currentCraft);
    syncCrafts();
  });
  syncCrafts();
  el.durations.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.mins) === focusMins));
  render();

  return {
    toggle,
    reset: resetBlock,
    snapshot,
    isReflectionOpen: () => !el.reflect.classList.contains("hidden"),
    closeReflection,
    getPrefs: () => ({ ...tPrefs, autoCycle }),
    applyPrefs,
    setAutoCycle,
  };
})();

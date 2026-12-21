// Settings window & GitHub Releases update alert.
// Manages Focus & Timer, Appearance & Performance, Zen Mode (Hyprland / Niri),
// My Shiori Library & Files, Desktop behavior, live settings search, and
// automatic update alerts.
window.ShioriSettings = (() => {
  const { bus, $, escapeHtml, toast, native, reducedMotion } = window.Shiori;
  const storage = window.ShioriStorage;
  const creative = window.ShioriCreative;
  const timer = window.ShioriTimer;
  const zen = window.ShioriZen;

  const modal = $("settings-modal");
  const scrollBox = $("settings-scroll");
  const searchInput = $("settings-search");
  const emptySearchEl = $("settings-empty-search");
  const updateBanner = $("update-banner");
  const updateModal = $("update-modal");
  const updateDot = $("settings-update-dot");

  let activeTab = "timer";
  let onBattery = false;
  let appInfo = { version: "2.6.0", platform: "web", repoUrl: "https://github.com/DebL0g/-Shiori-Focus-Sanctuary", releasesUrl: "https://github.com/DebL0g/-Shiori-Focus-Sanctuary/releases" };
  let desktopSettings = { closeToTray: false, launchAtLogin: false };
  let appPaths = null;
  let latestUpdate = null;
  let checkingUpdates = false;
  let bannerDismissedFor = null;

  // ---------------------------------------------------------------- visuals & power prefs
  function getPerfPreset() {
    const p = storage.getPrefs();
    if (p.perfPreset) return p.perfPreset; // "auto" | "smooth" | "balanced" | "low"
    if (p.lowPower === "on") return "low";
    if (p.lowPower === "off") return "smooth";
    return "auto";
  }

  function applyPowerAndVisuals() {
    const p = storage.getPrefs();
    const preset = getPerfPreset();
    const autoLow = preset === "auto" && (onBattery || reducedMotion.matches);
    const isLow = preset === "low" || autoLow;
    creative.setLowPower(isLow);
    creative.setFpsMode(isLow ? "low" : preset === "balanced" ? "balanced" : "smooth");

    const wrapsOn = p.showWraps !== false;
    creative.setWrapsEnabled(wrapsOn);

    const glassOn = p.glassBlur !== false;
    document.body.classList.toggle("no-glass-blur", !glassOn);

    const label = $("power-mode-label");
    if (label) {
      label.textContent = preset === "auto" ? `Auto${autoLow ? " · low" : ""}`
        : preset === "smooth" ? "60+ fps"
        : preset === "balanced" ? "30 fps"
        : "Low";
    }
    bus.emit("prefs:clock");
  }

  function cyclePowerPreset() {
    const order = ["auto", "smooth", "balanced", "low"];
    const cur = getPerfPreset();
    const next = order[(order.indexOf(cur) + 1) % order.length];
    storage.setPref("perfPreset", next);
    storage.setPref("lowPower", next === "low" ? "on" : next === "smooth" ? "off" : "auto");
    applyPowerAndVisuals();
    syncUI();
    const names = { auto: "Auto (60+ fps · drops on battery)", smooth: "Silky 60+ fps", balanced: "Balanced (30 fps)", low: "Eco Mode (20 fps)" };
    toast(`Art performance: ${names[next]}`);
  }

  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      const upd = () => { onBattery = !b.charging; applyPowerAndVisuals(); };
      b.addEventListener("chargingchange", upd);
      upd();
    }).catch(() => {});
  }
  reducedMotion.addEventListener?.("change", applyPowerAndVisuals);

  // ---------------------------------------------------------------- search & tabs
  function applySearchFilter() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    if (!q) {
      scrollBox.classList.remove("is-searching");
      emptySearchEl.classList.add("hidden");
      modal.querySelectorAll(".settings-pane").forEach((p) => {
        p.classList.remove("search-has-hits");
        p.querySelectorAll("[data-search]").forEach((el) => el.classList.remove("hidden"));
        p.querySelectorAll(".set-section-label, .set-card, .set-action-bar").forEach((el) => el.classList.remove("hidden"));
      });
      return;
    }

    scrollBox.classList.add("is-searching");
    let totalHits = 0;
    modal.querySelectorAll(".settings-pane").forEach((pane) => {
      let paneHits = 0;
      pane.querySelectorAll("[data-search]").forEach((item) => {
        const hay = `${item.dataset.search} ${item.textContent || ""}`.toLowerCase();
        const hit = hay.includes(q);
        item.classList.toggle("hidden", !hit);
        if (hit) paneHits += 1;
      });
      pane.querySelectorAll(".set-card").forEach((card) => {
        if (card.hasAttribute("data-search")) return;
        const visibleRows = card.querySelectorAll("[data-search]:not(.hidden)").length;
        card.classList.toggle("hidden", visibleRows === 0);
      });
      pane.classList.toggle("search-has-hits", paneHits > 0);
      totalHits += paneHits;
    });
    emptySearchEl.classList.toggle("hidden", totalHits > 0);
  }

  function selectTab(tab) {
    activeTab = tab;
    if (searchInput && searchInput.value) {
      searchInput.value = "";
      applySearchFilter();
    }
    modal.querySelectorAll(".settings-nav-btn").forEach((b) => {
      const on = b.dataset.stab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    modal.querySelectorAll(".settings-pane").forEach((p) => {
      p.classList.toggle("active", p.dataset.spane === tab);
    });
    scrollBox.scrollTop = 0;
  }

  async function open(tab) {
    if (tab) selectTab(tab);
    else selectTab(activeTab);
    await refreshDesktopState();
    syncUI();
    modal.classList.remove("hidden");
    bus.emit("modal:change");
  }

  function close() {
    modal.classList.add("hidden");
    bus.emit("modal:change");
  }

  function isOpen() {
    return !modal.classList.contains("hidden") || !updateModal.classList.contains("hidden");
  }

  function closeAll() {
    modal.classList.add("hidden");
    updateModal.classList.add("hidden");
    bus.emit("modal:change");
  }

  // ---------------------------------------------------------------- sync UI
  function setSegActive(groupId, val) {
    const g = $(groupId);
    if (!g) return;
    g.querySelectorAll("[data-val]").forEach((b) => {
      b.classList.toggle("active", String(b.dataset.val) === String(val));
    });
  }

  function setToggle(id, on) {
    const el = $(id);
    if (!el) return;
    el.classList.toggle("active", Boolean(on));
    el.setAttribute("aria-pressed", String(Boolean(on)));
  }

  async function refreshDesktopState() {
    if (!native) return;
    try {
      if (native.getAppInfo) appInfo = await native.getAppInfo();
      if (native.getDesktopSettings) desktopSettings = await native.getDesktopSettings();
      if (native.getPaths) appPaths = await native.getPaths();
      if (native.getMusicFolder) {
        const res = await native.getMusicFolder();
        const lbl = $("set-music-folder-label");
        if (lbl) lbl.textContent = res?.folder ? `${res.folder} (${res.files?.length || 0} tracks)` : "No folder linked";
        $("set-music-clear-btn")?.classList.toggle("hidden", !res?.folder);
        if (appPaths) {
          appPaths.musicFolder = res?.folder || null;
          appPaths.musicFilesCount = res?.files?.length || 0;
        }
      }
    } catch {}
  }

  function syncUI() {
    const p = storage.getPrefs();
    const tp = timer.getPrefs();
    const zp = zen.getPrefs();

    // Focus & Timer
    $("set-focus-mins").value = String(tp.focusMins);
    $("set-short-mins").value = String(tp.shortMins);
    $("set-long-mins").value = String(tp.longMins);
    $("set-daily-goal").value = String(storage.getDailyGoal());
    setToggle("set-auto-cycle", tp.autoCycle);
    setToggle("set-notify-complete", tp.notifyOnComplete);
    setToggle("set-chime-complete", tp.chimeOnComplete);
    setToggle("set-auto-reflect", tp.autoReflect);

    // Appearance & Performance
    setSegActive("set-perf-preset", getPerfPreset());
    setSegActive("set-art-mode", creative.getMode());
    setToggle("set-show-wraps", p.showWraps !== false);
    setToggle("set-glass-blur", p.glassBlur !== false);
    setToggle("set-boot-splash", p.bootSplash !== false);
    setSegActive("set-clock-fmt", p.clockFormat === "12h" ? "12h" : "24h");

    // Zen Mode
    setSegActive("set-zen-style", zp.style);
    setSegActive("set-zen-niri-width", String(zp.niriWidth));
    setSegActive("set-zen-gaps", zp.gaps);
    setToggle("set-zen-focus-hover", zp.focusHover);
    setToggle("set-zen-border", zp.showBorder);
    setToggle("set-zen-vis", zp.showVis);
    $("set-niri-width-row")?.classList.toggle("is-dim", zp.style !== "niri");
    $("set-hypr-hover-row")?.classList.toggle("is-dim", zp.style !== "hyprland");

    // Desktop & Startup
    setSegActive("set-start-room", p.startRoom === "gallery" ? "garden" : (p.startRoom || "sanctuary"));
    setToggle("set-close-tray", desktopSettings.closeToTray);
    setToggle("set-launch-login", desktopSettings.launchAtLogin);
    setToggle("set-always-top", $("pin-btn")?.classList.contains("active"));
    modal.querySelectorAll(".desktop-only-row").forEach((r) => r.classList.toggle("hidden", !native));

    // Library & Files
    if (appPaths) {
      const libBtn = $("set-path-library");
      if (libBtn) {
        libBtn.textContent = appPaths.libraryRoot || "—";
        libBtn.dataset.copyPath = appPaths.libraryRoot || "";
      }
      const mCount = appPaths.musicFilesCount || 0;
      const dCount = appPaths.deckFiles?.length || 0;
      $("set-lib-music-count").textContent = `${mCount} ${mCount === 1 ? "track" : "tracks"}`;
      $("set-lib-decks-count").textContent = `${dCount} ${dCount === 1 ? "file" : "files"}`;
      $("set-path-app").textContent = appPaths.appPath || "—";
      $("set-path-data").textContent = appPaths.userData || "—";
    } else {
      const libBtn = $("set-path-library");
      if (libBtn) libBtn.textContent = "Desktop app manages your My Shiori library folder";
    }

    // Updates
    const verEl = $("set-current-ver");
    if (verEl) verEl.textContent = `v${appInfo.version}`;
    setToggle("set-auto-updates", p.autoCheckUpdates !== false);
    renderUpdateCard();
  }

  // ---------------------------------------------------------------- update alert logic
  function renderReleaseNotesHtml(notes) {
    if (!notes) return `<p class="update-notes-empty">See the GitHub release page for full details.</p>`;
    return notes
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 18)
      .map((line) => {
        if (/^#{1,3}\s+/.test(line)) return `<h4>${escapeHtml(line.replace(/^#{1,3}\s+/, ""))}</h4>`;
        if (/^[-*]\s+/.test(line)) {
          const body = escapeHtml(line.replace(/^[-*]\s+/, ""))
            .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
            .replace(/`([^`]+)`/g, "<code>$1</code>");
          return `<div class="update-note-item">• ${body}</div>`;
        }
        return `<p>${escapeHtml(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</p>`;
      })
      .join("");
  }

  function renderUpdateCard() {
    const statusEl = $("set-update-status");
    const actionsEl = $("set-update-actions");
    const railBtn = $("set-rail-status-btn");
    const railTxt = $("set-rail-status");
    const navBadge = $("set-nav-update-badge");
    if (!statusEl || !actionsEl) return;

    const hasUpd = Boolean(latestUpdate?.ok && latestUpdate.updateAvailable);
    railBtn?.classList.toggle("has-update", hasUpd);
    navBadge?.classList.toggle("hidden", !hasUpd);
    if (railTxt) {
      railTxt.textContent = checkingUpdates ? "Checking updates…"
        : hasUpd ? `v${latestUpdate.latest} available`
        : `Up to date · v${appInfo.version}`;
    }

    if (checkingUpdates) {
      statusEl.textContent = "Checking GitHub Releases…";
      actionsEl.classList.add("hidden");
      return;
    }
    if (!native?.checkUpdate) {
      statusEl.textContent = `Running v${appInfo.version} (browser preview — desktop app checks GitHub Releases).`;
      actionsEl.classList.add("hidden");
      return;
    }
    if (!latestUpdate) {
      statusEl.textContent = `Installed: v${appInfo.version} — click Check for Updates to query GitHub Releases.`;
      actionsEl.classList.add("hidden");
      return;
    }
    if (!latestUpdate.ok) {
      statusEl.textContent = latestUpdate.reason === "rate-limited"
        ? `Installed: v${latestUpdate.current} · GitHub rate limit hit, try again shortly.`
        : `Installed: v${latestUpdate.current} · Couldn't reach GitHub (offline?).`;
      actionsEl.classList.add("hidden");
      return;
    }
    if (latestUpdate.updateAvailable) {
      const modeHint = latestUpdate.updateMode === "patch" ? "Fast in-app patch" : "In-app upgrade";
      statusEl.innerHTML = `<strong>Update available: v${escapeHtml(latestUpdate.latest)}</strong> (you're on v${escapeHtml(latestUpdate.current)} · ${modeHint})`;
      actionsEl.classList.remove("hidden");
      const dlBtn = $("set-update-dl-btn");
      if (dlBtn) dlBtn.textContent = latestUpdate.updateMode === "patch" ? "Update Now (Fast Patch)" : "Update Now (In-App)";
    } else {
      statusEl.textContent = `You're up to date on v${latestUpdate.current}.`;
      actionsEl.classList.add("hidden");
    }
  }

  function showUpdateBanner(info) {
    if (!info?.updateAvailable) {
      updateBanner.classList.add("hidden");
      updateDot?.classList.add("hidden");
      return;
    }
    updateDot?.classList.remove("hidden");
    const skipped = storage.getPrefs().skippedVersion;
    if (skipped === info.latest || bannerDismissedFor === info.latest) {
      updateBanner.classList.add("hidden");
      return;
    }
    $("update-banner-text").textContent = `Shiori v${info.latest} is out (you're on v${info.current})`;
    updateBanner.classList.remove("hidden");
  }

  function openUpdateModal() {
    if (!latestUpdate?.updateAvailable) return;
    const isPatch = latestUpdate.updateMode === "patch";
    $("update-modal-title").textContent = `Shiori v${latestUpdate.latest} is available`;
    $("update-modal-sub").textContent = isPatch
      ? `You're on v${latestUpdate.current}. Fast in-app patch — updates right inside Shiori without downloading a new installer. Your sessions, flashcards, and My Shiori folder stay untouched.`
      : `You're on v${latestUpdate.current}. Shiori will download and apply the upgrade right inside the app. Your sessions, flashcards, and My Shiori folder stay untouched.`;
    $("update-modal-notes").innerHTML = renderReleaseNotesHtml(latestUpdate.notes);
    const dlBtn = $("update-modal-download");
    dlBtn.textContent = isPatch ? "Update Now (Fast Patch)" : "Update Now (In-App)";
    updateModal.classList.remove("hidden");
  }

  async function startInAppUpdate() {
    if (!latestUpdate?.updateAvailable) return;
    if (!native?.installUpdate) {
      openExternalUrl(latestUpdate.downloadUrl || latestUpdate.releaseUrl);
      return;
    }
    const info = latestUpdate;
    const mode = info.updateMode === "patch" && info.patchUrl ? "patch" : "installer";
    closeAll();
    updateBanner.classList.add("hidden");
    window.ShioriCutscene?.open({
      preview: false,
      from: info.current,
      to: info.latest,
      mode,
      onFinish: () => native.finishUpdate(mode),
    });
    const res = await native.installUpdate(info);
    if (!res?.ok) {
      window.ShioriCutscene?.setProgress({ stage: "error", error: res?.error || "Update failed" });
    }
  }

  function openExternalUrl(url) {
    if (!url) return;
    if (native?.openExternal) native.openExternal(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  }

  async function checkUpdates({ manual = false } = {}) {
    if (checkingUpdates) return latestUpdate;
    if (!native?.checkUpdate) {
      if (manual) toast("Update checks run in the desktop app");
      return null;
    }
    checkingUpdates = true;
    renderUpdateCard();
    try {
      const res = await native.checkUpdate();
      latestUpdate = res;
      if (res.ok && res.updateAvailable) {
        if (manual) {
          storage.setPref("skippedVersion", null);
          bannerDismissedFor = null;
        }
        showUpdateBanner(res);
        if (manual) openUpdateModal();
      } else {
        updateBanner.classList.add("hidden");
        updateDot?.classList.add("hidden");
        if (manual) {
          toast(res.ok ? `Shiori v${res.current} is up to date` : "Could not check for updates right now");
        }
      }
      return res;
    } finally {
      checkingUpdates = false;
      renderUpdateCard();
    }
  }

  // ---------------------------------------------------------------- wire controls
  modal.querySelectorAll(".settings-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectTab(btn.dataset.stab));
  });
  searchInput?.addEventListener("input", applySearchFilter);
  $("settings-close-btn").addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  $("set-rail-status-btn")?.addEventListener("click", () => {
    if (latestUpdate?.ok && latestUpdate.updateAvailable) openUpdateModal();
    else { selectTab("updates"); checkUpdates({ manual: true }); }
  });

  // Focus & Timer steppers + inputs
  const bindNum = (id, onChange) => {
    const input = $(id);
    if (!input) return;
    input.addEventListener("change", () => onChange(Number(input.value)));
  };
  bindNum("set-focus-mins", (v) => { timer.applyPrefs({ focusMins: v }); syncUI(); });
  bindNum("set-short-mins", (v) => { timer.applyPrefs({ shortBreakMins: v }); syncUI(); });
  bindNum("set-long-mins", (v) => { timer.applyPrefs({ longBreakMins: v }); syncUI(); });
  bindNum("set-daily-goal", (v) => {
    const mins = Math.max(15, Math.min(720, Math.round(v || 120)));
    storage.setDailyGoal(mins);
    bus.emit("goal:change", mins);
    syncUI();
  });

  modal.querySelectorAll(".set-step-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.stepTarget);
      if (!input) return;
      const delta = Number(btn.dataset.step || 1);
      const min = Number(input.min || 1), max = Number(input.max || 999);
      const next = Math.max(min, Math.min(max, (Number(input.value) || min) + delta));
      input.value = String(next);
      input.dispatchEvent(new Event("change"));
    });
  });

  const bindToggle = (id, fn) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("click", () => {
      const next = !el.classList.contains("active");
      fn(next);
      syncUI();
    });
  };
  const bindSeg = (id, fn) => {
    const g = $(id);
    if (!g) return;
    g.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-val]");
      if (!btn) return;
      fn(btn.dataset.val);
      syncUI();
    });
  };

  bindToggle("set-auto-cycle", (v) => timer.applyPrefs({ autoCycle: v }));
  bindToggle("set-notify-complete", (v) => timer.applyPrefs({ notifyOnComplete: v }));
  bindToggle("set-chime-complete", (v) => timer.applyPrefs({ chimeOnComplete: v }));
  bindToggle("set-auto-reflect", (v) => timer.applyPrefs({ autoReflect: v }));

  // Appearance & Performance
  bindSeg("set-perf-preset", (val) => {
    storage.setPref("perfPreset", val);
    storage.setPref("lowPower", val === "low" ? "on" : val === "smooth" ? "off" : "auto");
    applyPowerAndVisuals();
  });
  bindSeg("set-art-mode", (val) => {
    const next = creative.setMode(val);
    $("creative-mode-label").textContent = next.toUpperCase();
  });
  bindToggle("set-show-wraps", (v) => {
    storage.setPref("showWraps", v);
    applyPowerAndVisuals();
  });
  bindToggle("set-glass-blur", (v) => {
    storage.setPref("glassBlur", v);
    applyPowerAndVisuals();
  });
  bindSeg("set-clock-fmt", (val) => {
    storage.setPref("clockFormat", val === "12h" ? "12h" : "24h");
    bus.emit("prefs:clock");
  });
  bindToggle("set-boot-splash", (v) => storage.setPref("bootSplash", v));
  $("set-preview-boot-btn")?.addEventListener("click", () => {
    close();
    window.ShioriBoot?.run({
      tasks: [
        { label: "Loading sanctuary fonts…", run: () => document.fonts?.ready },
        { label: "Unrolling bookmarks…", run: () => new Promise((r) => { setTimeout(r, 420); }) },
        { label: "Arranging pixel accents…", run: () => new Promise((r) => { setTimeout(r, 720); }) },
      ],
    });
  });

  // Zen Mode
  bindSeg("set-zen-style", (val) => zen.applyPrefs({ style: val }));
  bindSeg("set-zen-niri-width", (val) => zen.applyPrefs({ niriWidth: Number(val) }));
  bindSeg("set-zen-gaps", (val) => zen.applyPrefs({ gaps: val }));
  bindToggle("set-zen-focus-hover", (v) => zen.applyPrefs({ focusHover: v }));
  bindToggle("set-zen-border", (v) => zen.applyPrefs({ showBorder: v }));
  bindToggle("set-zen-vis", (v) => zen.applyPrefs({ showVis: v }));

  $("set-zen-enter-btn").addEventListener("click", () => {
    close();
    bus.emit("app:enter-zen");
  });
  $("set-zen-reset-btn").addEventListener("click", () => {
    zen.resetLayout();
    toast("Zen layout reset");
  });

  // Library & Files
  modal.querySelectorAll("[data-open-folder]").forEach((btn) => {
    btn.addEventListener("click", () => native?.openFolder?.(btn.dataset.openFolder));
  });
  $("set-path-library")?.addEventListener("click", () => {
    const p = $("set-path-library")?.dataset.copyPath;
    if (!p) return;
    navigator.clipboard?.writeText(p).then(() => toast("Copied library path")).catch(() => {});
  });
  $("set-lib-change-btn")?.addEventListener("click", async () => {
    if (!native?.chooseLibraryRoot) return;
    const res = await native.chooseLibraryRoot();
    if (!res) return;
    await refreshDesktopState();
    syncUI();
    toast(`Library folder set to ${res.root}`);
  });
  async function pickMusicFolderFromSettings() {
    if (!native?.chooseMusicFolder) { toast("Local music needs the desktop app"); return; }
    const res = await native.chooseMusicFolder();
    if (!res) return;
    await window.ShioriSound?.refreshLocal?.();
    await refreshDesktopState();
    syncUI();
    toast(`${res.files?.length || 0} offline tracks found`);
  }

  $("set-files-pick-music")?.addEventListener("click", pickMusicFolderFromSettings);
  $("set-files-sync-decks")?.addEventListener("click", async () => {
    await window.ShioriRecall?.syncLibraryFolder?.();
    await refreshDesktopState();
    syncUI();
  });
  $("set-files-export-backup")?.addEventListener("click", () => $("export-data-btn")?.click());
  $("set-files-import-backup")?.addEventListener("click", () => { close(); $("import-data-btn")?.click(); });
  $("set-export-decks-btn")?.addEventListener("click", () => $("export-decks-btn")?.click());
  $("set-import-decks-btn")?.addEventListener("click", () => { close(); $("import-decks-btn")?.click(); });

  // App & Window
  $("set-music-choose-btn")?.addEventListener("click", pickMusicFolderFromSettings);
  $("set-music-clear-btn")?.addEventListener("click", async () => {
    if (!native?.clearMusicFolder) return;
    await native.clearMusicFolder();
    await window.ShioriSound?.refreshLocal?.();
    await refreshDesktopState();
    syncUI();
    toast("Reset to My Shiori / Music");
  });
  bindSeg("set-start-room", (val) => storage.setPref("startRoom", val));

  bindToggle("set-close-tray", async (v) => {
    if (!native?.setDesktopSettings) return;
    desktopSettings = await native.setDesktopSettings({ closeToTray: v });
    toast(v ? "Closing window hides Shiori to tray" : "Closing window quits Shiori");
  });
  bindToggle("set-launch-login", async (v) => {
    if (!native?.setDesktopSettings) return;
    desktopSettings = await native.setDesktopSettings({ launchAtLogin: v });
  });
  bindToggle("set-always-top", async () => {
    $("pin-btn")?.click();
    setTimeout(syncUI, 60);
  });

  // Updates
  bindToggle("set-auto-updates", (v) => storage.setPref("autoCheckUpdates", v));
  $("set-check-updates-btn")?.addEventListener("click", () => checkUpdates({ manual: true }));
  $("set-preview-cutscene-btn")?.addEventListener("click", () => {
    close();
    window.ShioriCutscene?.open({ preview: true, from: appInfo.version, to: "Next", mode: "patch" });
  });
  $("set-update-dl-btn")?.addEventListener("click", startInAppUpdate);
  $("set-update-notes-btn")?.addEventListener("click", () => openUpdateModal());
  $("set-github-btn")?.addEventListener("click", () => openExternalUrl(appInfo.releasesUrl));

  // Floating update banner & Update modal
  $("update-banner-open")?.addEventListener("click", openUpdateModal);
  $("update-banner-dismiss")?.addEventListener("click", () => {
    bannerDismissedFor = latestUpdate?.latest || true;
    updateBanner.classList.add("hidden");
  });
  $("update-modal-close")?.addEventListener("click", () => updateModal.classList.add("hidden"));
  updateModal.addEventListener("click", (e) => { if (e.target === updateModal) updateModal.classList.add("hidden"); });
  $("update-modal-download")?.addEventListener("click", startInAppUpdate);
  $("update-modal-github")?.addEventListener("click", () => {
    openExternalUrl(latestUpdate?.releaseUrl || appInfo.releasesUrl);
  });
  $("update-modal-skip")?.addEventListener("click", () => {
    if (latestUpdate?.latest) storage.setPref("skippedVersion", latestUpdate.latest);
    updateModal.classList.add("hidden");
    updateBanner.classList.add("hidden");
    toast(`Skipped update alert for v${latestUpdate?.latest || ""}`);
  });

  bus.on("zen:prefs", () => { if (!modal.classList.contains("hidden")) syncUI(); });

  // ---------------------------------------------------------------- boot
  applyPowerAndVisuals();
  if (native?.getAppInfo) {
    native.getAppInfo().then((info) => {
      appInfo = info;
      if (!modal.classList.contains("hidden")) syncUI();
    }).catch(() => {});
  }

  if (native?.checkUpdate) {
    setTimeout(() => {
      if (storage.getPrefs().autoCheckUpdates !== false) checkUpdates({ manual: false });
    }, 2500);
    setInterval(() => {
      if (storage.getPrefs().autoCheckUpdates !== false) checkUpdates({ manual: false });
    }, 30 * 60 * 1000);
  }

  return {
    open,
    close: closeAll,
    isOpen,
    checkUpdates,
    applyPowerAndVisuals,
    cyclePowerPreset,
    getClockFormat: () => (storage.getPrefs().clockFormat === "12h" ? "12h" : "24h"),
    getStartRoom: () => storage.getPrefs().startRoom || "sanctuary",
  };
})();

// Sound Parlor: music deck + library, ambience grid, master volume,
// per-mode ambience and the mode-unique visualizers.
window.ShioriSound = (() => {
  const { bus, state, $, escapeHtml, toast, formatTime, native, confirm } = window.Shiori;
  const storage = window.ShioriStorage;
  const audio = window.ShioriAudio;
  const radio = window.ShioriRadio;
  const motion = window.ShioriMotion;
  const scenes = window.SHIORI_SCENES;

  // ---------------------------------------------------------------- persisted settings
  const saved = storage.getSound() || {};
  let masterVolume = saved.masterVolume ?? 85;
  let masterMuted = false;
  let loop = Boolean(saved.loop);
  let shuffle = Boolean(saved.shuffle);
  let followMode = saved.followMode ?? true;
  radio.setMusicVolume(saved.musicVolume ?? 80);
  radio.setLoop(loop);
  audio.loadState(saved.ambient, { autoplay: false });

  let saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      storage.setSound({
        masterVolume,
        musicVolume: radio.getMusicVolume(),
        loop,
        shuffle,
        followMode,
        ambient: audio.getState(),
        lastTrackKey: currentKey,
      });
    }, 250);
  }

  // ---------------------------------------------------------------- library
  let tracks = storage.getTracks();
  let localTracks = [];
  let localFolder = null;
  let filter = "All";
  let currentKey = saved.lastTrackKey || null;
  let queue = []; // keys, in the order next/prev walks
  let errorStreak = 0;
  let nowMeta = null; // title/video of what is actually playing (playlists change it)

  const keyOf = (t) => `${t.source}:${t.id}`;
  const allTracks = () => [...tracks, ...localTracks];
  const findTrack = (key) => allTracks().find((t) => keyOf(t) === key) || null;
  const currentTrack = () => findTrack(currentKey);

  function visibleTracks() {
    if (filter === "All") return [...tracks, ...localTracks];
    if (filter === "Local") return localTracks;
    if (filter === "Mine") return tracks.filter((t) => !storage.isDefaultTrack(t.id));
    return tracks.filter((t) => t.tag === filter);
  }

  function thumbFor(t, size = "mqdefault") {
    if (!t) return scenes[state.sceneIdx]?.image;
    if (t.source === "local") return scenes[state.sceneIdx]?.image;
    if (t.source === "ytlist") {
      if (nowMeta?.videoId && keyOf(t) === currentKey) return `https://i.ytimg.com/vi/${encodeURIComponent(nowMeta.videoId)}/${size}.jpg`;
      return t.thumb || scenes[state.sceneIdx]?.image;
    }
    return `https://i.ytimg.com/vi/${encodeURIComponent(t.id)}/${size}.jpg`;
  }

  // ---------------------------------------------------------------- elements
  const el = {
    masterToggle: $("master-mute-btn"),
    masterSlider: $("master-vol-slider"),
    masterPct: $("master-vol-pct"),
    headerMute: $("audio-quick-btn"),
    status: $("deck-status-pill"),
    coverShell: $("deck-cover-shell"),
    cover: $("deck-cover-img"),
    title: $("deck-title"),
    artist: $("deck-artist"),
    play: $("deck-play-btn"),
    playIcon: $("deck-play-icon"),
    playLabel: $("deck-play-label"),
    prev: $("deck-prev-btn"),
    next: $("deck-next-btn"),
    loop: $("deck-loop-btn"),
    shuffle: $("deck-shuffle-btn"),
    scrubber: $("deck-scrubber"),
    scrubFill: $("deck-scrubber-fill"),
    cur: $("deck-cur-time"),
    dur: $("deck-dur-time"),
    musicSlider: $("music-vol-slider"),
    musicPct: $("music-vol-pct"),
    list: $("track-list"),
    count: $("track-count"),
    filters: $("radio-filters"),
    addForm: $("add-track-form"),
    addUrl: $("custom-yt-url"),
    addTitle: $("custom-yt-title"),
    localBar: $("local-folder-bar"),
    localLabel: $("local-folder-label"),
    localChoose: $("local-folder-btn"),
    localClear: $("local-folder-clear"),
    ambientToggle: $("ambient-toggle"),
    followToggle: $("follow-mode-toggle"),
    presets: $("sound-presets"),
    grid: $("ambient-grid"),
    summary: $("active-sound-label"),
    miniPill: $("miku-mini-pill"),
    miniName: $("mini-track-name"),
    footerAudio: $("footer-audio"),
    // Zen sound window
    zCover: $("zen-music-cover"),
    zTitle: $("zen-music-title"),
    zArtist: $("zen-music-artist"),
    zPlay: $("zen-play-btn"),
    zPlayIcon: $("zen-play-icon"),
    zPrev: $("zen-prev-btn"),
    zNext: $("zen-next-btn"),
    zVol: $("zen-vol-slider"),
    zVolPct: $("zen-vol-pct"),
    zAmb: $("zen-amb-row"),
    zTracks: $("zen-mini-tracks"),
  };

  // ---------------------------------------------------------------- master
  function applyMaster() {
    radio.setMasterVolume(masterVolume);
    radio.setMasterMuted(masterMuted);
    audio.setMasterVolume(masterVolume);
    audio.setMasterMuted(masterMuted);
    el.masterSlider.value = masterVolume;
    el.zVol.value = masterVolume;
    el.masterPct.textContent = masterMuted ? "Muted" : `${masterVolume}%`;
    el.zVolPct.textContent = masterMuted ? "Muted" : `${masterVolume}%`;
    el.masterToggle.classList.toggle("active", !masterMuted);
    el.masterToggle.setAttribute("aria-pressed", String(!masterMuted));
    el.headerMute.classList.toggle("muted", masterMuted);
    el.headerMute.title = masterMuted ? "Unmute all sound (M)" : "Mute all sound (M)";
  }

  function setMasterVolume(v) {
    masterVolume = Math.max(0, Math.min(100, Math.round(v)));
    if (masterVolume > 0 && masterMuted) masterMuted = false;
    applyMaster();
    persist();
    refresh();
  }

  function toggleMute() {
    masterMuted = !masterMuted;
    motion.triggerSquash(el.masterToggle);
    applyMaster();
    refresh();
    toast(masterMuted ? "All sound muted" : `Sound on (${masterVolume}%)`);
  }

  function unmuteForUserAction() {
    if (masterMuted) { masterMuted = false; applyMaster(); }
  }

  // ---------------------------------------------------------------- playback
  function playKey(key, { user = false } = {}) {
    const t = findTrack(key);
    if (!t) return;
    if (user) {
      unmuteForUserAction();
      errorStreak = 0;
      const vis = visibleTracks().map(keyOf);
      queue = vis.includes(key) ? vis : allTracks().map(keyOf);
    }
    if (!queue.includes(key)) queue = allTracks().map(keyOf);
    currentKey = key;
    nowMeta = null;
    motion.handoffImage(el.coverShell, el.cover, thumbFor(t, "hqdefault"), t.title);
    radio.play(t);
    renderNowPlaying();
    renderList();
    persist();
  }

  function neighbour(dir) {
    if (queue.length === 0) queue = allTracks().map(keyOf);
    if (queue.length === 0) return null;
    if (shuffle && queue.length > 1) {
      let k;
      do { k = queue[Math.floor(Math.random() * queue.length)]; } while (k === currentKey);
      return k;
    }
    const idx = queue.indexOf(currentKey);
    return queue[(idx + dir + queue.length) % queue.length];
  }

  function next({ user = false } = {}) {
    if (radio.step(1)) return;
    const k = neighbour(1);
    if (k) playKey(k, { user });
  }
  function prev() {
    if (radio.step(-1)) return;
    const k = neighbour(-1);
    if (k) playKey(k, { user: true });
  }

  function togglePlay() {
    if (!currentTrack()) {
      const first = visibleTracks()[0] || allTracks()[0];
      if (first) playKey(keyOf(first), { user: true });
      return;
    }
    unmuteForUserAction();
    if (!radio.current()) { playKey(currentKey, { user: true }); return; }
    radio.togglePlay();
  }

  radio.onState(({ playing, buffering, error }) => {
    if (playing) errorStreak = 0;
    if (error) handleError(error);
    renderNowPlaying({ playing, buffering, error });
    refresh();
  });

  radio.onMeta((meta) => {
    nowMeta = meta;
    const t = currentTrack();
    if (t?.source === "ytlist" && meta.videoId) {
      el.cover.src = thumbFor(t, "hqdefault");
      if (!t.thumb) { t.thumb = `https://i.ytimg.com/vi/${meta.videoId}/mqdefault.jpg`; storage.saveTracks(tracks); renderList(); }
    }
    renderNowPlaying();
  });

  radio.onEnded(() => next({ user: false }));

  radio.onProgress(({ currentTime, duration }) => {
    el.cur.textContent = formatTime(currentTime);
    el.dur.textContent = formatTime(duration);
    const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
    el.scrubFill.style.width = `${pct}%`;
    el.scrubber.setAttribute("aria-valuenow", String(Math.round(pct)));
  });

  function handleError(reason) {
    const t = currentTrack();
    if (reason === "offline") {
      errorStreak = 0;
      toast("YouTube can't be reached right now — local music and ambience still work offline");
      return;
    }
    errorStreak += 1;
    if (reason === "embedding-disabled" && t) {
      const mine = t.source !== "local" && !storage.isDefaultTrack(t.id);
      if (mine) {
        // A link the user added that YouTube refuses to embed will never work — drop it
        const k = keyOf(t);
        tracks = tracks.filter((x) => keyOf(x) !== k);
        storage.saveTracks(tracks);
        queue = queue.filter((q) => q !== k);
        renderList();
        toast(`YouTube blocks “${t.title}” outside its site, so it was removed from your library`);
      } else {
        toast(`“${t.title}” can't be played outside YouTube — skipping`);
      }
    } else {
      toast("That track couldn't play — skipping");
    }
    if (errorStreak >= 3) {
      errorStreak = 0;
      toast("Several tracks failed in a row — stopped. Check your connection.");
      return;
    }
    setTimeout(() => next({ user: false }), 900);
  }

  // ---------------------------------------------------------------- rendering
  const PLAY_ICON = `<polygon points="6 4 20 12 6 20 6 4"/>`;
  const PAUSE_ICON = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;

  function renderNowPlaying(st = {}) {
    const t = currentTrack();
    const playing = st.playing ?? radio.isPlaying();
    const buffering = st.buffering ?? radio.isBuffering();
    const title = nowMeta?.title && t?.source === "ytlist" ? nowMeta.title : t?.title || "Choose a melody";
    const artist = t
      ? t.source === "ytlist" ? `Playlist · ${t.title}` : t.artist || ""
      : "Summer piano, haruka nakamura, Miku & more";

    el.title.textContent = title;
    el.artist.textContent = artist;
    el.zTitle.textContent = t ? title : "Select a melody";
    el.zArtist.textContent = t ? artist : "Sound Parlor";
    if (t) el.zCover.src = thumbFor(t);

    el.coverShell.classList.toggle("playing", playing);
    el.coverShell.classList.toggle("is-loading", buffering && !playing);
    el.status.textContent = st.error === "offline" ? "Offline"
      : st.error ? "Unavailable"
      : buffering && !playing ? "Loading"
      : playing ? "Now playing"
      : t && radio.current() ? "Paused" : "Ready";

    [el.playIcon, el.zPlayIcon].forEach((i) => { i.innerHTML = playing ? PAUSE_ICON : PLAY_ICON; });
    el.playLabel.textContent = playing ? "Pause" : "Play";
    el.play.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    el.zPlay.setAttribute("aria-label", playing ? "Pause music" : "Play music");

    el.miniPill.classList.toggle("playing", playing && !masterMuted);
    el.miniName.textContent = t ? (playing ? title : `Paused · ${title}`) : "Sound Parlor";
    pushNative();
  }

  function renderList() {
    const vis = visibleTracks();
    el.count.textContent = `${vis.length} ${vis.length === 1 ? "track" : "tracks"}`;
    el.localBar.classList.toggle("hidden", filter !== "Local");
    el.addForm.classList.toggle("hidden", filter === "Local");
    el.list.innerHTML = "";

    if (filter === "Local" && vis.length === 0) {
      el.list.innerHTML = `<div class="empty-state">${localFolder
        ? "No audio files (mp3, m4a, ogg, wav, flac) in this folder."
        : "Pick a folder of your own music — it plays fully offline."}</div>`;
    }

    const frag = document.createDocumentFragment();
    vis.forEach((t) => {
      const key = keyOf(t);
      const row = document.createElement("div");
      row.className = "track-row" + (key === currentKey ? " active" : "");
      row.dataset.key = key;
      row.setAttribute("role", "button");
      row.tabIndex = 0;
      const removable = t.source !== "local" && !storage.isDefaultTrack(t.id);
      const badge = t.source === "ytlist" ? "Playlist" : t.source === "local" ? "Local" : t.tag;
      const thumb = t.source === "local"
        ? `<span class="track-thumb local-thumb" aria-hidden="true">♪</span>`
        : `<img class="track-thumb" src="${escapeHtml(thumbFor(t))}" alt="" loading="lazy">`;
      row.innerHTML = `
        ${thumb}
        <div class="track-meta">
          <strong>${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(t.source === "ytlist" ? "YouTube playlist" : t.artist || "")}</small>
        </div>
        <span class="track-tag${t.source === "ytlist" ? " is-list" : ""}">${escapeHtml(badge)}</span>
        ${removable ? `<button class="track-remove" data-remove="${escapeHtml(key)}" title="Remove from library" aria-label="Remove ${escapeHtml(t.title)}">×</button>` : ""}
      `;
      frag.appendChild(row);
    });
    el.list.appendChild(frag);
    renderZenTracks();
  }

  function renderZenTracks() {
    el.zTracks.innerHTML = "";
    const frag = document.createDocumentFragment();
    allTracks().forEach((t) => {
      const key = keyOf(t);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "zen-mini-track" + (key === currentKey ? " active" : "");
      b.dataset.key = key;
      b.innerHTML = `<span>${escapeHtml(t.title)}</span><small>${escapeHtml(t.source === "ytlist" ? "Playlist" : t.source === "local" ? "Local" : t.tag)}</small>`;
      frag.appendChild(b);
    });
    el.zTracks.appendChild(frag);
  }

  function renderAmbience() {
    audio.CHANNELS.forEach((ch) => {
      const c = audio.channel(ch);
      const tile = el.grid.querySelector(`[data-channel="${ch}"]`);
      if (!tile) return;
      const on = c.on && c.level > 0;
      tile.classList.toggle("active", on);
      tile.setAttribute("aria-pressed", String(on));
      tile.querySelector(".amb-state").textContent = on ? "On" : "Off";
      const slider = tile.querySelector("input");
      if (document.activeElement !== slider) slider.value = c.level;
      tile.querySelector(".amb-pct").textContent = `${c.level}%`;
    });
    const anyOn = audio.anyOn();
    el.ambientToggle.classList.toggle("active", anyOn);
    el.ambientToggle.setAttribute("aria-pressed", String(anyOn));
    const match = audio.matchPreset();
    el.presets.querySelectorAll(".preset-card").forEach((c) => c.classList.toggle("active", c.dataset.preset === match));
    el.zAmb.querySelectorAll(".dur-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.preset === "off" ? !anyOn : c.dataset.preset === match);
    });
    el.followToggle.classList.toggle("active", followMode);
    el.followToggle.setAttribute("aria-pressed", String(followMode));
  }

  function refresh() {
    renderAmbience();
    const musicOn = radio.isPlaying() && !masterMuted;
    const parts = [];
    const t = currentTrack();
    if (musicOn && t) parts.push(nowMeta?.title && t.source === "ytlist" ? nowMeta.title : t.title);
    if (audio.isPlaying()) parts.push(audio.summary());
    const text = masterMuted ? "Muted" : parts.length ? parts.join(" + ") : "Quiet room";
    el.summary.textContent = text;
    el.footerAudio.textContent = `♫ ${text}`;
    el.musicSlider.value = radio.getMusicVolume();
    el.musicPct.textContent = `${radio.getMusicVolume()}%`;
    el.loop.classList.toggle("active", loop);
    el.loop.setAttribute("aria-pressed", String(loop));
    el.shuffle.classList.toggle("active", shuffle);
    el.shuffle.setAttribute("aria-pressed", String(shuffle));
    el.miniPill.classList.toggle("playing", musicOn);
    ensureVisualizer();
    pushNative();
  }

  // ---------------------------------------------------------------- events: deck
  el.play.addEventListener("click", togglePlay);
  el.zPlay.addEventListener("click", togglePlay);
  el.next.addEventListener("click", () => next({ user: true }));
  el.zNext.addEventListener("click", () => next({ user: true }));
  el.prev.addEventListener("click", prev);
  el.zPrev.addEventListener("click", prev);

  el.loop.addEventListener("click", () => {
    loop = !loop;
    radio.setLoop(loop);
    motion.triggerSquash(el.loop);
    persist();
    refresh();
  });
  el.shuffle.addEventListener("click", () => {
    shuffle = !shuffle;
    motion.triggerSquash(el.shuffle);
    persist();
    refresh();
  });

  // Scrubber: click or drag, arrow keys nudge 5%
  let scrubbing = false;
  const scrubTo = (clientX) => {
    const r = el.scrubber.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    el.scrubFill.style.width = `${frac * 100}%`;
    return frac;
  };
  el.scrubber.addEventListener("pointerdown", (e) => {
    if (!radio.current()) return;
    scrubbing = true;
    el.scrubber.setPointerCapture(e.pointerId);
    scrubTo(e.clientX);
  });
  el.scrubber.addEventListener("pointermove", (e) => { if (scrubbing) scrubTo(e.clientX); });
  el.scrubber.addEventListener("pointerup", (e) => {
    if (!scrubbing) return;
    scrubbing = false;
    radio.seekToFraction(scrubTo(e.clientX));
  });
  el.scrubber.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    const now = Number(el.scrubber.getAttribute("aria-valuenow") || 0) / 100;
    radio.seekToFraction(Math.max(0, Math.min(1, now + (e.key === "ArrowRight" ? 0.05 : -0.05))));
  });

  el.musicSlider.addEventListener("input", () => {
    radio.setMusicVolume(el.musicSlider.value);
    if (Number(el.musicSlider.value) > 0) unmuteForUserAction();
    persist();
    refresh();
  });

  el.masterSlider.addEventListener("input", () => setMasterVolume(Number(el.masterSlider.value)));
  el.zVol.addEventListener("input", () => setMasterVolume(Number(el.zVol.value)));
  el.masterToggle.addEventListener("click", toggleMute);
  el.headerMute.addEventListener("click", toggleMute);

  // ---------------------------------------------------------------- events: library
  el.list.addEventListener("click", async (e) => {
    const rm = e.target.closest("[data-remove]");
    if (rm) {
      e.stopPropagation();
      const t = findTrack(rm.dataset.remove);
      if (!t) return;
      const ok = await confirm({ title: "Remove track?", message: `“${t.title}” will be removed from your library.`, confirmLabel: "Remove", danger: true });
      if (!ok) return;
      tracks = tracks.filter((x) => keyOf(x) !== keyOf(t));
      storage.saveTracks(tracks);
      queue = queue.filter((k) => k !== keyOf(t));
      renderList();
      toast("Removed from library");
      return;
    }
    const row = e.target.closest(".track-row");
    if (row) playKey(row.dataset.key, { user: true });
  });
  el.list.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest(".track-row");
    if (!row) return;
    e.preventDefault();
    e.stopPropagation();
    playKey(row.dataset.key, { user: true });
  });
  el.zTracks.addEventListener("click", (e) => {
    const b = e.target.closest("[data-key]");
    if (b) playKey(b.dataset.key, { user: true });
  });

  el.filters.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (!chip) return;
    filter = chip.dataset.tag;
    el.filters.querySelectorAll(".dur-chip").forEach((c) => c.classList.toggle("active", c === chip));
    motion.refreshGlides();
    renderList();
  });

  function parseYoutube(input) {
    const s = input.trim();
    const list = s.match(/[?&]list=([a-zA-Z0-9_-]{10,})/);
    const video = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (list && (!video || /\/playlist\?/.test(s))) return { kind: "playlist", id: list[1] };
    if (video) return { kind: "video", id: video[1] };
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return { kind: "video", id: s };
    if (/^(PL|OL|UU|RD)[a-zA-Z0-9_-]{10,}$/.test(s)) return { kind: "playlist", id: s };
    return null;
  }

  el.addForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const parsed = parseYoutube(el.addUrl.value);
    if (!parsed) { toast("Paste a YouTube video or playlist link"); return; }
    const source = parsed.kind === "playlist" ? "ytlist" : "yt";
    const key = `${source}:${parsed.id}`;
    if (findTrack(key)) { toast("That's already in your library"); playKey(key, { user: true }); return; }
    if (parsed.id.startsWith("RD")) {
      toast("YouTube “Mix” radios can't be embedded — add a normal playlist or the video itself");
      return;
    }

    const btn = el.addForm.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Checking…";
    let info = { ok: true, title: "", author: "" };
    if (native?.ytLookup) info = await native.ytLookup(parsed.kind, parsed.id);
    btn.disabled = false;
    btn.textContent = "Add";

    if (!info.ok && info.reason === "embedding-disabled") {
      toast("The uploader blocked playback outside YouTube, so Shiori can't play this one");
      return;
    }
    if (!info.ok && info.reason === "not-found") {
      toast(parsed.kind === "playlist" ? "Playlist not found — is it public or unlisted?" : "Video not found");
      return;
    }
    const title = el.addTitle.value.trim() || info.title || (parsed.kind === "playlist" ? "My playlist" : `Custom track (${parsed.id})`);
    const entry = {
      id: parsed.id,
      title,
      artist: info.author || (parsed.kind === "playlist" ? "YouTube playlist" : "Custom track"),
      tag: "Mine",
      source,
    };
    if (info.thumbnail && /^https:\/\/i\.ytimg\.com\//.test(info.thumbnail)) entry.thumb = info.thumbnail;
    tracks.push(entry);
    storage.saveTracks(tracks);
    el.addUrl.value = "";
    el.addTitle.value = "";
    toast(`Added “${title}”${source === "ytlist" ? " (playlist)" : ""}`);
    playKey(key, { user: true });
  });

  // Local music folder
  function setLocal(result) {
    localFolder = result?.folder || null;
    localTracks = (result?.files || []).map((name) => ({
      id: name,
      title: name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " "),
      artist: "Local file",
      tag: "Local",
      source: "local",
    }));
    el.localLabel.textContent = localFolder ? localFolder : "No folder chosen";
    el.localClear.classList.toggle("hidden", !localFolder);
    el.localChoose.textContent = localFolder ? "Change folder" : "Choose folder";
    renderList();
  }
  el.localChoose.addEventListener("click", async () => {
    if (!native) { toast("Local music needs the desktop app"); return; }
    const res = await native.chooseMusicFolder();
    if (res) { setLocal(res); toast(`${res.files.length} local tracks found`); }
  });
  el.localClear.addEventListener("click", async () => {
    await native?.clearMusicFolder();
    setLocal(null);
  });
  native?.getMusicFolder().then(setLocal).catch(() => {});

  // ---------------------------------------------------------------- events: ambience
  let mixSaveTimer = null;
  function ambienceChanged() {
    renderAmbience();
    refresh();
    persist();
    if (followMode && audio.anyOn()) {
      clearTimeout(mixSaveTimer);
      const sceneId = scenes[state.sceneIdx]?.id;
      mixSaveTimer = setTimeout(() => { if (sceneId) storage.setSceneMix(sceneId, audio.currentMix()); }, 600);
    }
  }

  el.grid.addEventListener("click", (e) => {
    if (e.target.closest("input")) return;
    const tile = e.target.closest(".amb-tile");
    if (!tile) return;
    unmuteForUserAction();
    audio.toggleChannel(tile.dataset.channel);
    motion.triggerSquash(tile);
    ambienceChanged();
  });
  el.grid.addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || e.target.tagName === "INPUT") return;
    const tile = e.target.closest(".amb-tile");
    if (!tile) return;
    e.preventDefault();
    e.stopPropagation();
    tile.click();
  });
  el.grid.addEventListener("input", (e) => {
    const slider = e.target.closest("input");
    if (!slider) return;
    if (Number(slider.value) > 0) unmuteForUserAction();
    audio.setLevel(slider.dataset.channel, slider.value);
    ambienceChanged();
  });

  el.ambientToggle.addEventListener("click", () => {
    unmuteForUserAction();
    if (!audio.anyOn() && followMode) applySceneAmbience(true);
    else audio.toggleAll();
    motion.triggerSquash(el.ambientToggle);
    ambienceChanged();
  });

  el.followToggle.addEventListener("click", () => {
    followMode = !followMode;
    motion.triggerSquash(el.followToggle);
    persist();
    renderAmbience();
    toast(followMode ? "Ambience now follows the mode you pick" : "Ambience stays the same across modes");
    if (followMode && audio.anyOn()) applySceneAmbience(true);
  });

  el.presets.addEventListener("click", (e) => {
    const card = e.target.closest(".preset-card");
    if (!card) return;
    unmuteForUserAction();
    if (card.dataset.preset === "off") audio.allOff();
    else audio.applyPreset(card.dataset.preset);
    ambienceChanged();
  });

  el.zAmb.addEventListener("click", (e) => {
    const chip = e.target.closest(".dur-chip");
    if (!chip) return;
    unmuteForUserAction();
    if (chip.dataset.preset === "off") audio.allOff();
    else audio.applyPreset(chip.dataset.preset);
    ambienceChanged();
  });

  function applySceneAmbience(force = false) {
    const s = scenes[state.sceneIdx];
    if (!s) return;
    if (!force && !audio.anyOn()) return;
    const mix = storage.getSceneMixes()[s.id] || s.ambience;
    audio.applyMix(mix);
    renderAmbience();
    refresh();
  }

  bus.on("scene:change", () => {
    if (followMode && audio.anyOn()) applySceneAmbience(true);
    if (!currentTrack() || currentTrack().source === "local") {
      el.cover.src = thumbFor(currentTrack(), "hqdefault");
    }
  });

  audio.onChange(() => renderAmbience());

  // ---------------------------------------------------------------- visualizers
  const VIS_STYLES = {
    toxic: { type: "ascii", glyphs: ["·", "°", "○", "░", "▒", "▓", "█"] },
    sakura: { type: "ascii", glyphs: ["·", ":", "+", "*", "✿"] },
    camellia: { type: "ascii", glyphs: ["·", "∘", "○", "❀", "✿"] },
    melody: { type: "ascii", glyphs: ["·", "♩", "♪", "♫", "♬"] },
    bamboo: { type: "ascii", glyphs: ["·", "╵", "│", "┃", "║"] },
    higanbana: { type: "ascii", glyphs: ["·", "˙", "✦", "✺", "✹"] },
    goldfish: { type: "ascii", glyphs: ["·", "∘", "○", "◎", "●"] },
    bubbles: { type: "ascii", glyphs: ["·", "~", "≈", "≋", "◎"] },
    fish: { type: "ascii", glyphs: ["·", "-", "~", "≈", "≋"] },
    snow: { type: "ascii", glyphs: ["·", "˙", "*", "❄", "✦"] },
    phantom: { type: "ascii", glyphs: ["·", "∘", "⋆", "✦", "✧"] },
    starlight: { type: "ascii", glyphs: ["·", "∘", "⋆", "✦", "☾"] },
    apple: { type: "dots" },
    filigree: { type: "dots" },
    lantern: { type: "dots" },
  };

  const canvases = [
    { el: $("audio-visualizer"), when: () => state.activeView === "soundscape" && !state.zen },
    { el: $("sanctuary-visualizer"), when: () => state.activeView === "sanctuary" && !state.zen },
    { el: $("zen-visualizer"), when: () => state.zen },
  ].map((c) => ({ ...c, ctx: c.el.getContext("2d"), w: 0, h: 0 }));

  function sizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvases.forEach((c) => {
      const r = c.el.getBoundingClientRect();
      if (r.width < 2) return;
      c.w = r.width;
      c.h = r.height;
      c.el.width = Math.round(r.width * dpr);
      c.el.height = Math.round(r.height * dpr);
      c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }
  window.addEventListener("resize", () => { sizeCanvases(); ensureVisualizer(); });

  let phase = 0;
  let rafId = null;
  let idleDrawn = false;

  function levelAt(i, cols, active, amb, mus, synthScale, synthBeat, useSynth) {
    if (!active) return 0.06;
    const binIdx = Math.floor((i / cols) * 40);
    let v = Math.max(
      amb ? Math.min(1, (amb[binIdx] / 255) * 1.6) : 0,
      mus ? Math.min(1, (mus[binIdx] / 255) * 1.3) : 0
    );
    if (useSynth) {
      const synth = (0.22 + 0.42 * Math.abs(Math.sin(phase + i * 0.31)) + 0.3 * Math.abs(Math.cos(phase * 1.4 - i * 0.19)) * synthBeat) * synthScale;
      v = Math.max(v, synth);
    }
    return Math.min(1, Math.max(v, 0.07));
  }

  function draw(c, active, amb, mus, synthScale, synthBeat, useSynth) {
    const { ctx, w, h } = c;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const s = scenes[state.sceneIdx] || scenes[0];
    const style = VIS_STYLES[s.pixelTheme] || { type: "dots" };
    const c1 = s.accent, c2 = s.accent2 || s.accent;

    if (style.type === "ascii") {
      const cols = Math.max(12, Math.floor(w / 13));
      const cellW = w / cols;
      ctx.font = `${h > 32 ? 14 : 12}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < cols; i++) {
        const v = levelAt(i, cols, active, amb, mus, synthScale, synthBeat, useSynth);
        const g = style.glyphs[Math.min(style.glyphs.length - 1, Math.floor(v * style.glyphs.length))];
        const y = h / 2 + (active ? Math.sin(phase * 1.2 + i * 0.4) * (h * 0.18 * v) : 0);
        ctx.fillStyle = v > 0.55 ? c2 : c1;
        ctx.globalAlpha = active ? 0.35 + v * 0.65 : 0.3;
        ctx.fillText(g, i * cellW + cellW / 2, y);
      }
    } else {
      const rows = 5;
      const cols = Math.max(12, Math.floor(w / 12));
      const cellW = w / cols, cellH = h / rows;
      const d = Math.max(2, Math.floor(Math.min(cellW, cellH) * 0.62));
      for (let i = 0; i < cols; i++) {
        const lit = active ? Math.max(1, Math.round(levelAt(i, cols, active, amb, mus, synthScale, synthBeat, useSynth) * rows)) : 1;
        for (let r = 0; r < rows; r++) {
          const fromBottom = rows - 1 - r;
          const on = fromBottom < lit;
          ctx.fillStyle = on ? (fromBottom >= rows - 2 ? c2 : c1) : "rgba(246,232,206,0.12)";
          ctx.globalAlpha = on ? (active ? 0.9 : 0.3) : 0.25;
          ctx.fillRect(Math.round(i * cellW + (cellW - d) / 2), Math.round(r * cellH + (cellH - d) / 2), d, d);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  let lastVisFrame = 0;
  function frame(now = performance.now()) {
    // ~60fps on 60/120Hz (~72fps on 144Hz) when focused; drops to ~20fps in background
    const interval = document.hasFocus() ? 13 : 46;
    if (rafId && lastVisFrame && now - lastVisFrame < interval) { rafId = requestAnimationFrame(frame); return; }
    const dt = lastVisFrame ? Math.min(100, Math.max(4, now - lastVisFrame)) : 16.7;
    lastVisFrame = now;
    const active = !masterMuted && (radio.isPlaying() || audio.isPlaying()) && !document.hidden;
    if (active) phase += (radio.isPlaying() ? 0.15 : 0.06) * (dt / 66);
    // Sample audio FFT once per frame (instead of once per column)
    const amb = active ? audio.getAmbientSpectrum() : null;
    const mus = active && radio.isLocal() && radio.isPlaying() ? audio.getMusicSpectrum() : null;
    const useSynth = active && radio.isPlaying() && !radio.isLocal() && !masterMuted;
    const vol = useSynth ? (radio.getMusicVolume() * masterVolume) / 10000 : 0;
    const synthScale = useSynth ? 0.75 + 0.25 * Math.min(1, vol * 1.5) : 0;
    const synthBeat = useSynth ? 0.5 + 0.5 * Math.sin(phase * 2.3) : 0;
    canvases.forEach((c) => { if (c.when()) draw(c, active, amb, mus, synthScale, synthBeat, useSynth); });
    if (active) {
      idleDrawn = false;
      rafId = requestAnimationFrame(frame);
    } else {
      rafId = null;
      lastVisFrame = 0;
      idleDrawn = true;
    }
  }

  function ensureVisualizer() {
    if (rafId) return;
    idleDrawn = false;
    rafId = requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", () => { if (!document.hidden) ensureVisualizer(); });
  bus.on("view:change", () => requestAnimationFrame(() => { sizeCanvases(); ensureVisualizer(); }));
  bus.on("zen:change", () => setTimeout(() => { sizeCanvases(); ensureVisualizer(); }, 60));
  bus.on("scene:change", () => ensureVisualizer());

  // ---------------------------------------------------------------- native bridge (mini player + tray)
  let timerSnap = null;
  let pushQueued = false;
  function pushNative() {
    if (!native || pushQueued) return;
    pushQueued = true;
    queueMicrotask(() => {
      pushQueued = false;
      const t = currentTrack();
      const s = scenes[state.sceneIdx] || {};
      native.pushState({
        timerRunning: Boolean(timerSnap?.running),
        timerReadout: timerSnap?.readout || "25:00",
        modeLabel: timerSnap?.modeLabel || "Deep Focus",
        progress: timerSnap?.progress || 0,
        musicPlaying: radio.isPlaying() && !masterMuted,
        trackTitle: t ? (nowMeta?.title && t.source === "ytlist" ? nowMeta.title : t.title) : "",
        accent: s.accent,
        accent2: s.accent2,
        sceneTitle: s.title,
        sceneImage: s.image,
      });
    });
  }
  bus.on("timer:tick", (snap) => { timerSnap = snap; pushNative(); });

  // ---------------------------------------------------------------- boot
  applyMaster();
  renderList();
  const last = currentTrack();
  if (last) {
    queue = allTracks().map(keyOf);
    el.cover.src = thumbFor(last, "hqdefault");
  }
  renderNowPlaying();
  refresh();
  requestAnimationFrame(sizeCanvases);

  return {
    togglePlay,
    next: () => next({ user: true }),
    prev,
    toggleMute,
    toggleAmbient: () => el.ambientToggle.click(),
    isMuted: () => masterMuted,
    sizeCanvases,
    refresh,
  };
})();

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
  const favorites = storage.getFavorites();
  let localTracks = [];
  let localFolder = null;
  let offlinePacks = [];
  let downloadingPackId = null;
  let ambiencePacks = [];
  let downloadingAmbId = null;
  let searchResults = null; // null = idle search prompts, array = YouTube search hits
  let searchQuery = "";
  let soundTab = "packs"; // "packs" | "search" | "offline" | "ambience"
  let activePack = null; // null = pack cards grid, string = drilled into a pack
  let currentKey = saved.lastTrackKey || null;
  let queue = []; // keys, in the order next/prev walks
  let errorStreak = 0;
  let nowMeta = null; // title/video of what is actually playing (playlists change it)

  const keyOf = (t) => `${t.source}:${t.id}`;
  const allTracks = () => [...tracks, ...localTracks];
  const findTrack = (key) => allTracks().find((t) => keyOf(t) === key) || null;
  const currentTrack = () => findTrack(currentKey);

  function tracksForPack(tag) {
    if (tag === "Favorites") return allTracks().filter((t) => favorites.has(keyOf(t)));
    if (tag === "Mine") return tracks.filter((t) => !storage.isDefaultTrack(t.id));
    if (tag === "Local") return localTracks;
    return tracks.filter((t) => t.tag === tag);
  }

  function visibleTracks() {
    if (soundTab === "offline") return localTracks;
    if (activePack) return tracksForPack(activePack);
    return allTracks();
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
    deckFav: $("deck-fav-btn"),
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
    // Revamped 3-tab Library Stage
    modeTabs: $("sound-mode-tabs"),
    stageTitle: $("library-stage-title"),
    count: $("track-count"),
    panePacks: $("sound-pane-packs"),
    paneSearch: $("sound-pane-search"),
    paneOffline: $("sound-pane-offline"),
    paneAmbience: $("sound-pane-ambience"),
    fieldShelf: $("ambience-field-shelf"),
    packGrid: $("pack-browser-grid"),
    packDetail: $("pack-detail-view"),
    packBackBtn: $("pack-back-btn"),
    packDetailName: $("pack-detail-name"),
    packDetailSub: $("pack-detail-sub"),
    packPlayAllBtn: $("pack-play-all-btn"),
    packList: $("pack-track-list"),
    searchForm: $("yt-search-form"),
    searchInput: $("yt-search-input"),
    searchBtn: $("yt-search-btn"),
    searchClear: $("yt-search-clear"),
    searchPrompts: $("search-empty-prompts"),
    searchList: $("search-track-list"),
    offlineShelf: $("offline-packs-shelf"),
    offlineList: $("offline-track-list"),
    offlineCount: $("offline-local-count"),
    localLabel: $("local-folder-label"),
    localOpenBtn: $("local-folder-open-btn"),
    localChoose: $("local-folder-btn"),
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
    if (el.deckFav) {
      const fav = Boolean(t && favorites.has(keyOf(t)));
      el.deckFav.classList.toggle("active", fav);
      el.deckFav.textContent = fav ? "♥" : "♡";
      el.deckFav.disabled = !t;
    }
    pushNative();
  }

  function makeTrackRow(t, showBadge = false) {
    const key = keyOf(t);
    const isFav = favorites.has(key);
    const row = document.createElement("div");
    row.className = "track-row" + (key === currentKey ? " active" : "");
    row.dataset.key = key;
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    const removable = t.source !== "local" && !storage.isDefaultTrack(t.id);
    const badge = t.source === "ytlist" ? "Playlist" : t.source === "local" ? (t.pack || "Offline") : t.tag;
    const thumb = t.source === "local"
      ? `<span class="track-thumb local-thumb" aria-hidden="true">♪</span>`
      : `<img class="track-thumb" src="${escapeHtml(thumbFor(t))}" alt="" loading="lazy">`;
    row.innerHTML = `
      ${thumb}
      <div class="track-meta">
        <strong>${escapeHtml(t.title)}</strong>
        <small>${escapeHtml(t.source === "ytlist" ? "YouTube playlist" : t.artist || "")}</small>
      </div>
      ${showBadge ? `<span class="track-tag${t.source === "ytlist" ? " is-list" : ""}">${escapeHtml(badge)}</span>` : ""}
      <button type="button" class="track-fav${isFav ? " active" : ""}" data-fav="${escapeHtml(key)}" title="${isFav ? "Remove from favorites" : "Add to favorites"}" aria-label="${isFav ? "Remove from favorites" : "Add to favorites"}">${isFav ? "♥" : "♡"}</button>
      ${removable ? `<button type="button" class="track-remove" data-remove="${escapeHtml(key)}" title="Remove from library" aria-label="Remove ${escapeHtml(t.title)}">×</button>` : ""}
    `;
    return row;
  }

  function renderPackBrowser() {
    if (!el.packGrid) return;
    const curated = storage.MUSIC_PACKS || [];
    const favCount = tracksForPack("Favorites").length;
    const savedCount = tracksForPack("Mine").length;
    const cards = [
      ...curated.map((p) => {
        const list = tracksForPack(p.tag);
        const cover = list[0] ? thumbFor(list[0], "mqdefault") : scenes[state.sceneIdx]?.image;
        return { tag: p.tag, name: p.tag, jp: p.jp, desc: p.desc, count: list.length, cover };
      }),
      { tag: "Favorites", name: "Favorites", jp: "お気に入り", desc: "Tracks you hearted across packs", count: favCount, cover: null, icon: "♥" },
      { tag: "Mine", name: "Saved from Search", jp: "マイ音楽", desc: "Songs you saved via YouTube Search", count: savedCount, cover: null, icon: "★" },
    ];
    el.packGrid.innerHTML = cards.map((c) => `
      <button type="button" class="music-pack-card" data-open-pack="${escapeHtml(c.tag)}">
        <div class="pack-card-art${c.cover ? "" : " is-icon"}">
          ${c.cover ? `<img src="${escapeHtml(c.cover)}" alt="" loading="lazy">` : `<span>${c.icon || "♫"}</span>`}
          <span class="pack-card-count">${c.count}</span>
        </div>
        <div class="pack-card-body">
          <span class="pack-card-jp">${escapeHtml(c.jp)}</span>
          <strong>${escapeHtml(c.name)}</strong>
          <small>${escapeHtml(c.desc)}</small>
        </div>
      </button>
    `).join("");
  }

  function renderOfflinePacks() {
    if (!el.offlineShelf) return;
    if (!offlinePacks.length) {
      el.offlineShelf.innerHTML = "";
      return;
    }
    el.offlineShelf.innerHTML = `
      <div class="offline-shelf-head">
        <span>7 Free 1-Click Offline Study Packs</span>
        <small>Saved inside My Shiori / Music · works with zero internet</small>
      </div>
      <div class="offline-pack-grid">
        ${offlinePacks.map((p) => {
          const busy = downloadingPackId === p.id;
          return `
            <div class="offline-pack-card${p.installed ? " is-installed" : ""}">
              <div class="offline-pack-info">
                <span class="offline-pack-jp">${escapeHtml(p.jp)} · ${p.trackCount} tracks</span>
                <strong>${escapeHtml(p.name)}</strong>
                <small>${escapeHtml(p.desc)}</small>
              </div>
              ${p.installed
                ? `<button type="button" class="btn-accent-pill small offline-pack-btn" data-play-offline-pack="${escapeHtml(p.folder)}">▶ Play</button>`
                : `<button type="button" class="btn-outline small offline-pack-btn" data-download-pack="${escapeHtml(p.id)}" ${busy ? "disabled" : ""}>${busy ? "Downloading…" : `Download ${escapeHtml(p.sizeLabel)}`}</button>`}
            </div>`;
        }).join("")}
      </div>`;
  }

  function renderAmbienceFieldPacks() {
    if (!el.fieldShelf) return;
    if (!ambiencePacks.length) {
      el.fieldShelf.innerHTML = `<div class="empty-state">Real CC0 field recordings are available in the desktop app.</div>`;
      return;
    }
    el.fieldShelf.innerHTML = ambiencePacks.map((p) => {
      const busy = downloadingAmbId === p.id;
      const st = audio.getFieldState(p.id);
      const on = p.installed && st.on && st.level > 0;
      if (p.installed) {
        return `
          <div class="amb-tile amb-field-tile${on ? " active" : ""}" data-field-id="${escapeHtml(p.id)}" role="button" tabindex="0" aria-pressed="${on}">
            <div class="amb-top">
              <span class="amb-icon" aria-hidden="true">${escapeHtml(p.icon || "♫")}</span>
              <div class="amb-names"><h4>${escapeHtml(p.name)}</h4><small>${escapeHtml(p.jp)} · Real recording</small></div>
              <span class="amb-state">${on ? "On" : "Off"}</span>
            </div>
            <div class="amb-slider-row">
              <input type="range" class="range" data-field-slider="${escapeHtml(p.id)}" min="0" max="100" value="${st.level}" aria-label="${escapeHtml(p.name)} level">
              <span class="amb-pct">${st.level}%</span>
            </div>
          </div>`;
      }
      return `
        <div class="amb-field-dl-card">
          <div class="amb-top">
            <span class="amb-icon" aria-hidden="true">${escapeHtml(p.icon || "♫")}</span>
            <div class="amb-names"><h4>${escapeHtml(p.name)}</h4><small>${escapeHtml(p.desc)}</small></div>
          </div>
          <button type="button" class="btn-outline small amb-field-dl-btn" data-dl-amb="${escapeHtml(p.id)}" ${busy ? "disabled" : ""}>${busy ? "Downloading…" : `Download ${escapeHtml(p.sizeLabel)}`}</button>
        </div>`;
    }).join("");
  }

  function renderList() {
    // Switch active tab panes cleanly
    el.panePacks?.classList.toggle("hidden", soundTab !== "packs");
    el.paneSearch?.classList.toggle("hidden", soundTab !== "search");
    el.paneOffline?.classList.toggle("hidden", soundTab !== "offline");
    el.paneAmbience?.classList.toggle("hidden", soundTab !== "ambience");

    el.modeTabs?.querySelectorAll(".sound-tab").forEach((b) => {
      const on = b.dataset.soundTab === soundTab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });

    if (soundTab === "packs") {
      const inDetail = Boolean(activePack);
      el.packGrid?.classList.toggle("hidden", inDetail);
      el.packDetail?.classList.toggle("hidden", !inDetail);
      if (!inDetail) {
        if (el.stageTitle) el.stageTitle.textContent = "✿ Curated Music Packs";
        el.count.textContent = `${(storage.MUSIC_PACKS || []).length} packs · ${tracks.length} tracks`;
        renderPackBrowser();
      } else {
        const meta = (storage.MUSIC_PACKS || []).find((p) => p.tag === activePack);
        const list = tracksForPack(activePack);
        if (el.stageTitle) el.stageTitle.textContent = `✿ ${activePack}`;
        el.count.textContent = `${list.length} ${list.length === 1 ? "track" : "tracks"}`;
        if (el.packDetailName) el.packDetailName.textContent = activePack === "Mine" ? "Saved from Search" : activePack;
        if (el.packDetailSub) el.packDetailSub.textContent = meta ? `${meta.jp} · ${meta.desc}` : activePack === "Favorites" ? "Tracks you hearted" : "Tracks saved via YouTube Search";
        el.packList.innerHTML = "";
        if (!list.length) {
          el.packList.innerHTML = `<div class="empty-state">${activePack === "Favorites" ? "Tap ♡ on any song to keep your study favorites here." : "Open the Search tab and click “+ Save” to add songs here."}</div>`;
        } else {
          const frag = document.createDocumentFragment();
          list.forEach((t) => frag.appendChild(makeTrackRow(t, activePack === "Favorites")));
          el.packList.appendChild(frag);
        }
      }
    } else if (soundTab === "search") {
      if (el.stageTitle) el.stageTitle.textContent = "⌕ YouTube Search";
      const hasResults = Array.isArray(searchResults);
      el.searchClear?.classList.toggle("hidden", !hasResults);
      el.searchPrompts?.classList.toggle("hidden", hasResults);
      el.searchList.innerHTML = "";
      if (!hasResults) {
        el.count.textContent = "Search any song or OST";
      } else {
        el.count.textContent = `${searchResults.length} results for “${searchQuery}”`;
        if (!searchResults.length) {
          el.searchList.innerHTML = `<div class="empty-state">No matches found — try another song, artist, or OST name.</div>`;
        } else {
          const frag = document.createDocumentFragment();
          searchResults.forEach((hit) => {
            const key = `yt:${hit.id}`;
            const savedAlready = Boolean(findTrack(key));
            const row = document.createElement("div");
            row.className = "track-row search-hit-row" + (key === currentKey ? " active" : "");
            row.dataset.searchId = hit.id;
            row.setAttribute("role", "button");
            row.tabIndex = 0;
            row.innerHTML = `
              <img class="track-thumb" src="${escapeHtml(hit.thumbnail)}" alt="" loading="lazy">
              <div class="track-meta">
                <strong>${escapeHtml(hit.title)}</strong>
                <small>${escapeHtml(hit.author)}${hit.duration ? ` · ${escapeHtml(hit.duration)}` : ""}</small>
              </div>
              <button type="button" class="btn-outline small track-save-btn${savedAlready ? " is-saved" : ""}" data-save-hit="${escapeHtml(hit.id)}">${savedAlready ? "Saved ✓" : "+ Save"}</button>
            `;
            frag.appendChild(row);
          });
          el.searchList.appendChild(frag);
        }
      }
    } else if (soundTab === "offline") {
      if (el.stageTitle) el.stageTitle.textContent = "♪ Offline Study Sanctuary";
      el.count.textContent = `${localTracks.length} offline ${localTracks.length === 1 ? "track" : "tracks"}`;
      if (el.offlineCount) el.offlineCount.textContent = `${localTracks.length} ${localTracks.length === 1 ? "file" : "files"}`;
      renderOfflinePacks();
      el.offlineList.innerHTML = "";
      if (!localTracks.length) {
        el.offlineList.innerHTML = `<div class="empty-state">Download any Free Offline Pack above, or drop your own MP3 / FLAC / OGG folders into My Shiori / Music.</div>`;
      } else {
        const frag = document.createDocumentFragment();
        localTracks.forEach((t) => frag.appendChild(makeTrackRow(t, true)));
        el.offlineList.appendChild(frag);
      }
    } else if (soundTab === "ambience") {
      if (el.stageTitle) el.stageTitle.textContent = "☂ Ambience Studio";
      const activeCount = Object.keys(audio.currentMix()).length + ambiencePacks.filter((p) => audio.getFieldState(p.id).on).length;
      el.count.textContent = activeCount ? `${activeCount} active ${activeCount === 1 ? "layer" : "layers"}` : "8 stereo layers · 4 field packs";
      renderAmbienceFieldPacks();
    }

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
    if (soundTab === "ambience") {
      const activeCount = Object.keys(audio.currentMix()).length + ambiencePacks.filter((p) => audio.getFieldState(p.id).on).length;
      el.count.textContent = activeCount ? `${activeCount} active ${activeCount === 1 ? "layer" : "layers"}` : "8 stereo layers · 4 field packs";
      renderAmbienceFieldPacks();
    }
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
  function saveSearchHit(hit) {
    const key = `yt:${hit.id}`;
    if (findTrack(key)) return key;
    tracks.push({ id: hit.id, title: hit.title, artist: hit.author || "YouTube", tag: "Mine", source: "yt" });
    storage.saveTracks(tracks);
    return key;
  }

  function toggleFavorite(k) {
    if (!k) return;
    if (favorites.has(k)) favorites.delete(k);
    else favorites.add(k);
    storage.saveFavorites(favorites);
    renderNowPlaying();
    renderList();
  }

  el.deckFav?.addEventListener("click", () => {
    const t = currentTrack();
    if (t) toggleFavorite(keyOf(t));
  });

  // Top 4-tab switch: Music Packs / Search / Offline Packs / Ambience
  el.modeTabs?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sound-tab]");
    if (!b) return;
    soundTab = b.dataset.soundTab;
    if (soundTab === "offline") refreshOfflinePacks();
    if (soundTab === "ambience") refreshAmbiencePacks();
    renderList();
    motion.refreshGlides();
    if (soundTab === "search") setTimeout(() => el.searchInput?.focus(), 40);
  });

  // Pack browser card click -> drill into pack tracklist
  el.packGrid?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-open-pack]");
    if (!card) return;
    activePack = card.dataset.openPack;
    renderList();
  });
  el.packBackBtn?.addEventListener("click", () => {
    activePack = null;
    renderList();
  });
  el.packPlayAllBtn?.addEventListener("click", () => {
    const list = activePack ? tracksForPack(activePack) : [];
    if (!list.length) { toast("No tracks in this pack yet"); return; }
    queue = list.map(keyOf);
    playKey(queue[0], { user: true });
  });

  // Shared click/keyboard handler for all 3 track lists (Pack detail, Search results, Offline list)
  async function handleTrackListClick(e) {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.fav);
      return;
    }
    const saveHitBtn = e.target.closest("[data-save-hit]");
    if (saveHitBtn && Array.isArray(searchResults)) {
      e.stopPropagation();
      const hit = searchResults.find((h) => h.id === saveHitBtn.dataset.saveHit);
      if (hit) {
        saveSearchHit(hit);
        toast(`Saved “${hit.title}”`);
        renderList();
      }
      return;
    }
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
    const hitRow = e.target.closest("[data-search-id]");
    if (hitRow && Array.isArray(searchResults)) {
      const hit = searchResults.find((h) => h.id === hitRow.dataset.searchId);
      if (hit) {
        const key = saveSearchHit(hit);
        playKey(key, { user: true });
      }
      return;
    }
    const row = e.target.closest(".track-row");
    if (row && row.dataset.key) playKey(row.dataset.key, { user: true });
  }

  [el.packList, el.searchList, el.offlineList].forEach((listEl) => {
    listEl?.addEventListener("click", handleTrackListClick);
    listEl?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const row = e.target.closest(".track-row");
      if (!row) return;
      e.preventDefault();
      e.stopPropagation();
      row.click();
    });
  });

  el.zTracks.addEventListener("click", (e) => {
    const b = e.target.closest("[data-key]");
    if (b) playKey(b.dataset.key, { user: true });
  });

  // Search prompt chips (1-click discovery)
  el.searchPrompts?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-query]");
    if (!chip || !el.searchInput) return;
    el.searchInput.value = chip.dataset.query;
    el.searchForm?.dispatchEvent(new Event("submit", { cancelable: true }));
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

  el.searchClear?.addEventListener("click", () => {
    searchResults = null;
    searchQuery = "";
    if (el.searchInput) el.searchInput.value = "";
    renderList();
  });

  el.searchForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = (el.searchInput?.value || "").trim();
    if (!raw) {
      searchResults = null;
      searchQuery = "";
      renderList();
      return;
    }

    // If the user pasted a direct YouTube URL/playlist, add & play it seamlessly!
    const parsed = parseYoutube(raw);
    if (parsed && (raw.includes("youtu") || /^[a-zA-Z0-9_-]{11}$/.test(raw))) {
      const source = parsed.kind === "playlist" ? "ytlist" : "yt";
      const key = `${source}:${parsed.id}`;
      if (findTrack(key)) { toast("Already in your library"); playKey(key, { user: true }); return; }
      if (parsed.id.startsWith("RD")) {
        toast("YouTube “Mix” radios can't be embedded — try searching the song name instead!");
        return;
      }
      el.searchBtn.disabled = true;
      el.searchBtn.textContent = "Checking…";
      let info = { ok: true, title: "", author: "" };
      if (native?.ytLookup) info = await native.ytLookup(parsed.kind, parsed.id);
      el.searchBtn.disabled = false;
      el.searchBtn.textContent = "Search";
      if (!info.ok && info.reason === "embedding-disabled") {
        toast("YouTube blocked embedding this link — try searching by song name for another upload");
        return;
      }
      if (!info.ok && info.reason === "not-found") {
        toast("Video or playlist not found");
        return;
      }
      const title = info.title || (parsed.kind === "playlist" ? "My playlist" : `Track (${parsed.id})`);
      const entry = { id: parsed.id, title, artist: info.author || "YouTube", tag: "Mine", source };
      if (info.thumbnail && /^https:\/\/i\.ytimg\.com\//.test(info.thumbnail)) entry.thumb = info.thumbnail;
      tracks.push(entry);
      storage.saveTracks(tracks);
      el.searchInput.value = "";
      searchResults = null;
      toast(`Added “${title}”`);
      playKey(key, { user: true });
      return;
    }

    // Otherwise run real In-App YouTube Search!
    if (!native?.ytSearch) {
      toast("In-app search needs the desktop app");
      return;
    }
    el.searchBtn.disabled = true;
    el.searchBtn.textContent = "Searching…";
    const res = await native.ytSearch(raw);
    el.searchBtn.disabled = false;
    el.searchBtn.textContent = "Search";
    if (!res?.ok) {
      toast("Couldn't reach YouTube search — check your internet connection");
      return;
    }
    searchQuery = raw;
    searchResults = res.items || [];
    renderList();
  });

  // 1-Click Free Offline Study Packs (also refreshes local My Shiori/Music tracks so disk & UI stay 100% synced)
  async function refreshOfflinePacks() {
    if (!native?.listOfflinePacks) return;
    try {
      const [packs, local] = await Promise.all([
        native.listOfflinePacks(),
        native.getMusicFolder ? native.getMusicFolder() : null,
      ]);
      offlinePacks = packs || [];
      if (local) setLocal(local);
      else renderOfflinePacks();
    } catch {}
  }

  el.offlineShelf?.addEventListener("click", async (e) => {
    const playPackBtn = e.target.closest("[data-play-offline-pack]");
    if (playPackBtn) {
      const folderName = playPackBtn.dataset.playOfflinePack;
      const packTracks = localTracks.filter((t) => t.pack === folderName);
      if (packTracks.length) {
        queue = packTracks.map(keyOf);
        playKey(queue[0], { user: true });
      }
      return;
    }
    const btn = e.target.closest("[data-download-pack]");
    if (!btn || downloadingPackId || !native?.downloadOfflinePack) return;
    const packId = btn.dataset.downloadPack;
    downloadingPackId = packId;
    renderOfflinePacks();
    toast("Downloading offline study pack into My Shiori / Music…");
    try {
      const res = await native.downloadOfflinePack(packId);
      if (res?.ok) {
        setLocal({ folder: res.folder, files: res.files });
        await refreshOfflinePacks();
        toast(`Offline pack ready (${res.downloaded}/${res.total} tracks) — tap ▶ Play anytime offline!`);
      } else {
        toast("Could not download pack — check your internet connection");
      }
    } finally {
      downloadingPackId = null;
      renderOfflinePacks();
    }
  });

  native?.onPackProgress?.((p) => {
    if (!el.offlineShelf || p.packId !== downloadingPackId) return;
    const btn = el.offlineShelf.querySelector(`[data-download-pack="${CSS.escape(p.packId)}"]`);
    if (btn) btn.textContent = `Downloading ${p.index + 1}/${p.total}…`;
  });

  // Local music folder (automatically names subfolders as Offline Packs; never exposes messy AppData paths!)
  function setLocal(result) {
    localFolder = result?.folder || null;
    localTracks = (result?.files || []).map((relPath) => {
      const parts = relPath.split("/");
      const pack = parts.length > 1 ? parts[0] : "My Music";
      const file = parts[parts.length - 1];
      return {
        id: relPath,
        title: file.replace(/\.[^.]+$/, "").replace(/[_]+/g, " "),
        artist: parts.length > 1 ? `Offline Pack · ${pack}` : "Offline local file",
        pack,
        tag: "Local",
        source: "local",
      };
    });
    if (el.localLabel) {
      const span = el.localLabel.querySelector("span");
      const folderDisplay = localFolder && !/My Shiori[/\\]Music$/i.test(localFolder)
        ? localFolder.split(/[/\\]/).slice(-2).join(" / ")
        : "My Shiori / Music";
      if (span) span.textContent = folderDisplay;
      el.localLabel.title = localFolder || "My Shiori / Music";
    }
    renderList();
  }
  el.localOpenBtn?.addEventListener("click", () => native?.openFolder?.("music"));
  el.localChoose?.addEventListener("click", async () => {
    if (!native) { toast("Local music needs the desktop app"); return; }
    const res = await native.chooseMusicFolder();
    if (res) { setLocal(res); refreshOfflinePacks(); toast(`${res.files.length} offline tracks found`); }
  });
  native?.getMusicFolder().then((r) => { setLocal(r); refreshOfflinePacks(); }).catch(() => {});

  // 1-Click CC0 Real Field-Recording Ambience Packs (My Shiori/Ambience/)
  async function refreshAmbiencePacks() {
    if (!native?.listAmbiencePacks) return;
    try {
      ambiencePacks = (await native.listAmbiencePacks()) || [];
      renderAmbienceFieldPacks();
    } catch {}
  }

  el.fieldShelf?.addEventListener("click", async (e) => {
    if (e.target.closest("input")) return;
    const dlBtn = e.target.closest("[data-dl-amb]");
    if (dlBtn) {
      const id = dlBtn.dataset.dlAmb;
      if (downloadingAmbId || !native?.downloadAmbiencePack) return;
      downloadingAmbId = id;
      renderAmbienceFieldPacks();
      toast("Downloading real field recording into My Shiori / Ambience…");
      try {
        const res = await native.downloadAmbiencePack(id);
        if (res?.ok) {
          await refreshAmbiencePacks();
          const pack = ambiencePacks.find((x) => x.id === id);
          if (pack) {
            unmuteForUserAction();
            audio.toggleFieldTrack(pack.id, { name: pack.name, url: pack.url, level: 55 });
            ambienceChanged();
          }
          toast(`${pack?.name || "Field recording"} ready & playing offline!`);
        } else {
          toast("Couldn't download field recording — check your internet connection");
        }
      } finally {
        downloadingAmbId = null;
        renderAmbienceFieldPacks();
      }
      return;
    }
    const tile = e.target.closest("[data-field-id]");
    if (!tile) return;
    const pack = ambiencePacks.find((x) => x.id === tile.dataset.fieldId);
    if (!pack || !pack.installed) return;
    unmuteForUserAction();
    audio.toggleFieldTrack(pack.id, { name: pack.name, url: pack.url });
    motion.triggerSquash(tile);
    ambienceChanged();
  });

  el.fieldShelf?.addEventListener("input", (e) => {
    const slider = e.target.closest("[data-field-slider]");
    if (!slider) return;
    const pack = ambiencePacks.find((x) => x.id === slider.dataset.fieldSlider);
    if (!pack) return;
    if (Number(slider.value) > 0) unmuteForUserAction();
    audio.setFieldLevel(pack.id, slider.value, { name: pack.name, url: pack.url });
    const tile = slider.closest(".amb-field-tile");
    const pct = tile?.querySelector(".amb-pct");
    if (pct) pct.textContent = `${slider.value}%`;
    refresh();
  });

  refreshAmbiencePacks();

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
      rafId = requestAnimationFrame(frame);
    } else {
      rafId = null;
      lastVisFrame = 0;
    }
  }

  function ensureVisualizer() {
    if (rafId) return;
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
    refreshLocal: refreshOfflinePacks,
  };
})();

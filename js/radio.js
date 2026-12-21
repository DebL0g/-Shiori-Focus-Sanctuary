// Shiori music engine.
// Sources:  "yt"      single YouTube video (hidden IFrame player, no YouTube UI)
//           "ytlist"  a whole YouTube playlist
//           "local"   an audio file from the user's music folder (offline)
// The hidden player stays >= 240x160 inside the viewport (opacity ~0) because
// YouTube refuses to play 1x1 / off-screen players.
window.ShioriRadio = (() => {
  let player = null;
  let playerReady = false;
  let apiState = "idle"; // idle | loading | ready | failed
  let pending = null; // track waiting for the player/API

  const localEl = new Audio();
  localEl.preload = "auto";
  localEl.crossOrigin = "anonymous";
  let localAttached = false;

  let current = null; // the track being played
  let playing = false;
  let buffering = false;
  let loop = false;
  let musicVol = 80;
  let masterVol = 85;
  let masterMuted = false;
  let progressTimer = null;
  let lastVideoId = null;

  const listeners = { state: [], progress: [], ended: [], meta: [] };
  const emit = (type, payload) => listeners[type].forEach((fn) => fn(payload));

  const effective = () => (masterMuted ? 0 : Math.round((musicVol * masterVol) / 100));
  const isYT = () => current && (current.source === "yt" || current.source === "ytlist");

  function setState(next) {
    if (next.playing !== undefined) playing = next.playing;
    if (next.buffering !== undefined) buffering = next.buffering;
    emit("state", { playing, buffering, error: next.error || null });
  }

  function applyVolume() {
    const vol = effective();
    localEl.volume = vol / 100;
    if (!player || !playerReady) return;
    try {
      if (vol <= 0) player.mute();
      else { player.unMute(); player.setVolume(vol); }
    } catch {}
  }

  // ---------------------------------------------------------------- progress
  function startProgress() {
    if (progressTimer) return;
    progressTimer = setInterval(() => {
      if (!current) return;
      let cur = 0, dur = 0;
      if (current.source === "local") {
        cur = localEl.currentTime || 0;
        dur = Number.isFinite(localEl.duration) ? localEl.duration : 0;
      } else if (player && playerReady) {
        try { cur = player.getCurrentTime() || 0; dur = player.getDuration() || 0; } catch {}
      }
      emit("progress", { currentTime: cur, duration: dur });
    }, 400);
  }

  // ------------------------------------------------------------ YouTube API
  function loadApi() {
    if (apiState === "loading" || apiState === "ready") return;
    if (window.YT && window.YT.Player && window.YT.loaded) { apiState = "ready"; return; }
    apiState = "loading";
    document.getElementById("yt-iframe-api-script")?.remove();
    window.onYouTubeIframeAPIReady = () => {
      apiState = "ready";
      if (pending) { const t = pending; pending = null; play(t); }
    };
    const tag = document.createElement("script");
    tag.id = "yt-iframe-api-script";
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => {
      apiState = "failed";
      if (pending) {
        pending = null;
        setState({ playing: false, buffering: false, error: "offline" });
      }
    };
    document.head.appendChild(tag);
  }

  function createPlayer(track) {
    const host = document.getElementById("yt-headless-host");
    if (!host) return;
    const origin = window.location.origin && window.location.origin !== "null" ? window.location.origin : undefined;
    const vars = {
      autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3,
      modestbranding: 1, playsinline: 1, rel: 0, origin,
    };
    const opts = { width: "240", height: "160", playerVars: vars, events: {} };
    if (track.source === "ytlist") {
      vars.listType = "playlist";
      vars.list = track.id;
    } else {
      opts.videoId = track.id;
    }
    opts.events.onReady = (ev) => {
      playerReady = true;
      try {
        const ifr = ev.target.getIframe();
        ifr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        ifr.setAttribute("allow", "autoplay; encrypted-media");
        ifr.setAttribute("tabindex", "-1");
      } catch {}
      applyVolume();
      if (current && current !== track) loadInto(current);
      else player.playVideo();
      startProgress();
    };
    opts.events.onStateChange = onYTState;
    opts.events.onError = (e) => {
      const code = e?.data;
      const reason = code === 101 || code === 150 || code === 153 ? "embedding-disabled"
        : code === 100 ? "not-found" : "error";
      setState({ playing: false, buffering: false, error: reason });
    };
    player = new window.YT.Player(host, opts);
  }

  function loadInto(track) {
    if (!player || !playerReady) return;
    try { player.setLoop(false); } catch {}
    if (track.source === "ytlist") {
      player.loadPlaylist({ list: track.id, listType: "playlist", index: 0 });
      if (loop) setTimeout(() => { try { player.setLoop(true); } catch {} }, 600);
    } else {
      player.loadVideoById(track.id);
    }
    applyVolume();
  }

  function onYTState(e) {
    if (!isYT()) return;
    const S = window.YT.PlayerState;
    if (e.data === S.PLAYING) {
      applyVolume();
      setState({ playing: true, buffering: false });
      try {
        const d = player.getVideoData();
        if (d && d.video_id && d.video_id !== lastVideoId) {
          lastVideoId = d.video_id;
          emit("meta", { title: d.title, author: d.author, videoId: d.video_id });
        }
      } catch {}
    } else if (e.data === S.BUFFERING) {
      setState({ buffering: true });
    } else if (e.data === S.PAUSED) {
      setState({ playing: false, buffering: false });
    } else if (e.data === S.ENDED) {
      if (current.source === "ytlist") {
        // YouTube advances playlists itself; only report the very end
        let last = true;
        try {
          const list = player.getPlaylist() || [];
          last = player.getPlaylistIndex() >= list.length - 1;
        } catch {}
        if (!last) return;
        if (loop) { player.playVideoAt(0); return; }
      } else if (loop) {
        player.seekTo(0, true);
        player.playVideo();
        return;
      }
      setState({ playing: false, buffering: false });
      emit("ended");
    }
  }

  // ------------------------------------------------------------ Local audio
  localEl.addEventListener("playing", () => { if (current?.source === "local") setState({ playing: true, buffering: false }); });
  localEl.addEventListener("pause", () => { if (current?.source === "local") setState({ playing: false, buffering: false }); });
  localEl.addEventListener("waiting", () => { if (current?.source === "local") setState({ buffering: true }); });
  localEl.addEventListener("ended", () => {
    if (current?.source !== "local") return;
    if (loop) { localEl.currentTime = 0; localEl.play().catch(() => {}); return; }
    setState({ playing: false, buffering: false });
    emit("ended");
  });
  localEl.addEventListener("error", () => {
    if (current?.source === "local") setState({ playing: false, buffering: false, error: "not-found" });
  });

  function destroyYTPlayer() {
    if (!player) return;
    try { player.destroy(); } catch {}
    player = null;
    playerReady = false;
    const host = document.getElementById("yt-headless-host");
    if (host) host.innerHTML = "";
  }

  // ------------------------------------------------------------ Public API
  function play(track) {
    if (!track) return;
    current = track;
    lastVideoId = null;
    setState({ playing: false, buffering: true });
    startProgress();

    if (track.source === "local") {
      // Tear down the hidden YouTube IFrame when playing offline/local to free its renderer + GPU RAM
      destroyYTPlayer();
      if (!localAttached && window.ShioriAudio) {
        try { window.ShioriAudio.attachMusicElement(localEl); localAttached = true; } catch {}
      }
      window.ShioriAudio?.resume();
      const encodedRel = String(track.id || "").split("/").map(encodeURIComponent).join("/");
      localEl.src = `/local-music/${encodedRel}`;
      applyVolume();
      localEl.play().catch(() => setState({ playing: false, buffering: false, error: "error" }));
      emit("meta", { title: track.title, author: track.artist });
      return;
    }

    localEl.pause();
    if (!navigator.onLine) {
      setState({ playing: false, buffering: false, error: "offline" });
      return;
    }
    if (apiState !== "ready") {
      if (window.YT && window.YT.Player && window.YT.loaded) apiState = "ready";
    }
    if (apiState !== "ready") {
      pending = track;
      if (apiState === "failed") apiState = "idle";
      loadApi();
      return;
    }
    if (!player) createPlayer(track);
    else if (playerReady) loadInto(track);
  }

  function togglePlay() {
    if (!current) return false;
    if (current.source === "local") {
      if (localEl.paused) { window.ShioriAudio?.resume(); localEl.play().catch(() => {}); }
      else localEl.pause();
      return !localEl.paused;
    }
    if (!player || !playerReady) return false;
    if (playing) player.pauseVideo();
    else player.playVideo();
    return !playing;
  }

  function pause() {
    if (!current) return;
    if (current.source === "local") localEl.pause();
    else if (player && playerReady) player.pauseVideo();
  }

  // Inside a YouTube playlist: step between its videos. Returns false when
  // the caller should move to the next/previous entry of Shiori's list.
  function step(dir) {
    if (current?.source !== "ytlist" || !player || !playerReady) return false;
    try {
      const list = player.getPlaylist() || [];
      const idx = player.getPlaylistIndex();
      if (dir > 0 && idx < list.length - 1) { player.nextVideo(); return true; }
      if (dir < 0 && idx > 0) { player.previousVideo(); return true; }
    } catch {}
    return false;
  }

  function seekToFraction(frac) {
    if (!current) return;
    if (current.source === "local") {
      if (Number.isFinite(localEl.duration)) localEl.currentTime = localEl.duration * frac;
      return;
    }
    if (!player || !playerReady) return;
    const dur = player.getDuration() || 0;
    if (dur > 0) player.seekTo(Math.max(0, Math.min(dur, dur * frac)), true);
  }

  function setMusicVolume(v) { musicVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0))); applyVolume(); }
  function setMasterVolume(v) { masterVol = Math.max(0, Math.min(100, Number(v) || 0)); applyVolume(); }
  function setMasterMuted(m) { masterMuted = Boolean(m); applyVolume(); }
  function setLoop(on) {
    loop = Boolean(on);
    if (current?.source === "ytlist" && player && playerReady) { try { player.setLoop(loop); } catch {} }
  }

  window.addEventListener("online", () => { if (apiState === "failed") apiState = "idle"; });

  // Warm the API up at boot so the first play starts quickly
  if (navigator.onLine) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadApi);
    else loadApi();
  }

  return {
    play,
    togglePlay,
    pause,
    step,
    seekToFraction,
    setMusicVolume,
    setMasterVolume,
    setMasterMuted,
    setLoop,
    current: () => current,
    getMusicVolume: () => musicVol,
    isPlaying: () => playing,
    isBuffering: () => buffering,
    isLocal: () => current?.source === "local",
    onState: (fn) => listeners.state.push(fn),
    onProgress: (fn) => listeners.progress.push(fn),
    onEnded: (fn) => listeners.ended.push(fn),
    onMeta: (fn) => listeners.meta.push(fn),
  };
})();

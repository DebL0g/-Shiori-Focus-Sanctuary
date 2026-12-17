// Shiori Native Audio Deck Engine (Reliable Hidden YouTube IFrame Player API)
// Keeps player >= 240x160 inside the viewport (at opacity 0.001, z-index -1)
// so YouTube's viewport/anti-bot policy NEVER blocks playback!
window.ShioriRadio = (() => {
  let player = null;
  let apiReady = false;
  let playerReady = false;
  let pendingVideoId = null;
  let playing = false;
  let buffering = false;
  let loop = false;
  let musicVol = 80;
  let masterVol = 85;
  let masterMuted = false;
  let progressTimer = null;

  const listeners = { state: [], progress: [], ended: [] };
  const emit = (type, payload) => listeners[type].forEach((fn) => fn(payload));

  function effectiveVolume() {
    if (masterMuted) return 0;
    return Math.round((musicVol * masterVol) / 100);
  }

  function applyVolume() {
    if (!player || !playerReady) return;
    try {
      const vol = effectiveVolume();
      if (vol <= 0) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(vol);
      }
    } catch {}
  }

  function startProgressPoll() {
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(() => {
      if (!player || !playerReady) return;
      try {
        const cur = player.getCurrentTime?.() || 0;
        const dur = player.getDuration?.() || 0;
        emit("progress", { currentTime: cur, duration: dur });
      } catch {}
    }, 350);
  }

  function createPlayer(videoId) {
    const host = document.getElementById("yt-headless-host");
    if (!host || !window.YT || !window.YT.Player) return;

    const origin = window.location.origin && window.location.origin !== "null"
      ? window.location.origin
      : undefined;

    player = new window.YT.Player(host, {
      width: "240",
      height: "160",
      videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        origin,
      },
      events: {
        onReady: (ev) => {
          playerReady = true;
          try {
            const ifr = ev.target.getIframe?.();
            if (ifr) {
              ifr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
              ifr.setAttribute("allow", "autoplay; encrypted-media");
            }
          } catch {}
          applyVolume();
          if (pendingVideoId && pendingVideoId !== videoId) {
            player.loadVideoById(pendingVideoId);
            pendingVideoId = null;
          } else {
            player.playVideo();
          }
          startProgressPoll();
        },
        onStateChange: (e) => {
          const S = window.YT.PlayerState;
          if (e.data === S.PLAYING) {
            playing = true;
            buffering = false;
            applyVolume();
            emit("state", { playing: true, buffering: false });
          } else if (e.data === S.BUFFERING) {
            buffering = true;
            emit("state", { playing, buffering: true });
          } else if (e.data === S.PAUSED) {
            playing = false;
            buffering = false;
            emit("state", { playing: false, buffering: false });
          } else if (e.data === S.ENDED) {
            if (loop) {
              player.seekTo(0, true);
              player.playVideo();
            } else {
              playing = false;
              buffering = false;
              emit("state", { playing: false, buffering: false });
              emit("ended");
            }
          }
        },
        onError: (e) => {
          buffering = false;
          playing = false;
          emit("state", { playing: false, buffering: false, error: true, code: e?.data });
        },
      },
    });
  }

  function ensureApi() {
    if (apiReady && window.YT?.Player) return;
    if (document.getElementById("yt-iframe-api-script")) return;
    window.onYouTubeIframeAPIReady = () => {
      apiReady = true;
      if (pendingVideoId && !player) {
        const id = pendingVideoId;
        pendingVideoId = null;
        createPlayer(id);
      }
    };
    const tag = document.createElement("script");
    tag.id = "yt-iframe-api-script";
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }

  // Preload the API script quietly at boot so first click plays instantly!
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureApi);
  } else {
    ensureApi();
  }

  function loadTrack(videoId) {
    buffering = true;
    emit("state", { playing, buffering: true });
    if (!player) {
      pendingVideoId = videoId;
      ensureApi();
      if ((apiReady || window.YT?.Player) && window.YT?.Player) {
        apiReady = true;
        pendingVideoId = null;
        createPlayer(videoId);
      }
    } else if (playerReady) {
      player.loadVideoById(videoId);
      player.playVideo();
      applyVolume();
    } else {
      pendingVideoId = videoId;
    }
  }

  function togglePlay() {
    if (!player || !playerReady) return false;
    if (playing) player.pauseVideo();
    else player.playVideo();
    return !playing;
  }

  function pause() { if (player && playerReady) player.pauseVideo(); }
  function stop() {
    if (player && playerReady) player.stopVideo();
    playing = false;
    buffering = false;
    emit("state", { playing: false, buffering: false });
    emit("progress", { currentTime: 0, duration: 0 });
  }

  function seekToFraction(frac) {
    if (!player || !playerReady) return;
    const dur = player.getDuration?.() || 0;
    if (dur > 0) player.seekTo(Math.max(0, Math.min(dur, dur * frac)), true);
  }

  function setMusicVolume(v) {
    musicVol = Math.max(0, Math.min(100, Number(v) || 0));
    applyVolume();
  }

  function setMasterVolume(v) {
    masterVol = Math.max(0, Math.min(100, Number(v) || 0));
    applyVolume();
  }

  function setMasterMuted(muted) {
    masterMuted = Boolean(muted);
    applyVolume();
  }

  function setLoop(enabled) { loop = Boolean(enabled); }

  return {
    loadTrack,
    togglePlay,
    pause,
    stop,
    seekToFraction,
    setMusicVolume,
    setMasterVolume,
    setMasterMuted,
    setLoop,
    getMusicVolume: () => musicVol,
    isPlaying: () => playing,
    isBuffering: () => buffering,
    onState: (fn) => listeners.state.push(fn),
    onProgress: (fn) => listeners.progress.push(fn),
    onEnded: (fn) => listeners.ended.push(fn),
  };
})();

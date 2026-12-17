// Shiori mini player — a tiny always-on-top window that mirrors the main window's timer and music.
(() => {
  const native = window.shioriNative;
  const $ = (id) => document.getElementById(id);
  const CIRC = 2 * Math.PI * 26;
  const PLAY = '<polygon points="7 4 19 12 7 20 7 4"/>';
  const PAUSE = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
  let lastImage = "";

  function render(s) {
    if (!s) return;
    const root = document.documentElement.style;
    if (s.accent) root.setProperty("--accent", s.accent);
    if (s.accent2) root.setProperty("--accent-2", s.accent2);
    if (s.sceneImage && s.sceneImage !== lastImage) {
      lastImage = s.sceneImage;
      $("mini-art").style.backgroundImage = `url("${s.sceneImage}")`;
    }
    $("mini-scene").textContent = s.sceneTitle || "Shiori";
    $("mini-mode").textContent = s.modeLabel || "Deep Focus";
    $("mini-readout").textContent = s.timerReadout || "25:00";
    $("mini-timer-icon").textContent = s.timerRunning ? "❚❚" : "▶";
    $("mini-ring-fill").style.strokeDashoffset = String(CIRC * (1 - Math.max(0, Math.min(1, s.progress || 0))));
    $("mini-track").textContent = s.trackTitle || "Nothing playing";
    $("mini-play-icon").innerHTML = s.musicPlaying ? PAUSE : PLAY;
    $("mini").classList.toggle("playing", Boolean(s.musicPlaying));
    document.title = s.timerRunning ? `${s.timerReadout} · Shiori Mini` : "Shiori Mini";
  }

  $("mini-ring-fill").style.strokeDasharray = String(CIRC);
  if (!native) return;
  native.onState(render);
  $("mini-timer").addEventListener("click", () => native.miniCommand("toggle-timer"));
  $("mini-play").addEventListener("click", () => native.miniCommand("toggle-music"));
  $("mini-next").addEventListener("click", () => native.miniCommand("next-track"));
  $("mini-expand").addEventListener("click", () => native.showMain());
  $("mini-close").addEventListener("click", () => native.closeMini());
  document.addEventListener("keydown", (e) => {
    if (e.key === " ") { e.preventDefault(); native.miniCommand("toggle-timer"); }
    if (e.key === "Escape") native.closeMini();
  });
})();

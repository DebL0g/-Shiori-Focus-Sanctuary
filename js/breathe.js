// Breathing pause (box 4-4-4-4 and calm 4-7-8)
window.ShioriBreathe = (() => {
  const { $, bus } = window.Shiori;
  const SEQ = {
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

  const modal = $("breathe-modal");
  const orb = $("breathe-orb");
  const phaseEl = $("breathe-phase");
  const countEl = $("breathe-count");
  const toggleBtn = $("breathe-toggle-btn");
  const patterns = $("breathe-patterns");
  let pattern = "box";
  let running = false;
  let timer = null;

  function stop() {
    running = false;
    clearTimeout(timer);
    orb.classList.remove("expand", "contract");
    phaseEl.textContent = "Ready";
    countEl.textContent = "";
    toggleBtn.textContent = "Start Breathing";
  }

  function step(i) {
    if (!running) return;
    const seq = SEQ[pattern];
    const s = seq[i % seq.length];
    orb.style.transitionDuration = `${s.secs}s`;
    orb.classList.remove("expand", "contract");
    orb.classList.add(s.scale);
    phaseEl.textContent = s.phase;
    let left = s.secs;
    countEl.textContent = `${left}s`;
    const tick = () => {
      if (!running) return;
      left -= 1;
      if (left > 0) { countEl.textContent = `${left}s`; timer = setTimeout(tick, 1000); }
      else step(i + 1);
    };
    timer = setTimeout(tick, 1000);
  }

  function start() { running = true; toggleBtn.textContent = "Stop"; step(0); }
  function open() { modal.classList.remove("hidden"); bus.emit("modal:change"); toggleBtn.focus(); }
  function close() { stop(); modal.classList.add("hidden"); bus.emit("modal:change"); }

  $("breathe-open-btn").addEventListener("click", open);
  $("breathe-close-btn").addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  patterns.addEventListener("click", (e) => {
    const b = e.target.closest(".dur-chip");
    if (!b) return;
    pattern = b.dataset.pattern;
    patterns.querySelectorAll(".dur-chip").forEach((x) => x.classList.toggle("active", x === b));
    if (running) { stop(); start(); }
  });
  toggleBtn.addEventListener("click", () => (running ? stop() : start()));

  return { open, close, isOpen: () => !modal.classList.contains("hidden") };
})();

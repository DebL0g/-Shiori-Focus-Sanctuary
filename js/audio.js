// Procedural Web Audio Ambient Soundscape Engine (100% offline)
window.ShioriAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let analyser = null;
  let isEnabled = false;
  let masterVolume = 85;
  let masterMuted = false;
  let ambientMuted = false;
  let chimeTimer = null;

  const volumes = {
    rain: 0,
    wind: 0,
    vinyl: 0,
    drone: 0,
    chimes: 0,
  };

  const channelGains = {};

  const PRESETS = {
    "rainy-garden": { label: "Rainy Hydrangeas", rain: 58, wind: 26, vinyl: 12, drone: 0, chimes: 18 },
    "midnight-desk": { label: "Midnight Study", rain: 18, wind: 0, vinyl: 48, drone: 34, chimes: 0 },
    "temple-wind": { label: "Evening Chimes", rain: 0, wind: 46, vinyl: 10, drone: 16, chimes: 52 },
    "deep-cosmos": { label: "Starlight Drift", rain: 22, wind: 18, vinyl: 0, drone: 56, chimes: 24 },
    silence: { label: "Silent", rain: 0, wind: 0, vinyl: 0, drone: 0, chimes: 0 },
  };

  function createNoiseBuffer(audioCtx, seconds, mode) {
    const length = audioCtx.sampleRate * seconds;
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === "pink") {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
          b6 = white * 0.115926;
        } else if (mode === "brown") {
          out[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = out[i];
          out[i] *= 2.8;
        } else if (mode === "vinyl") {
          const crackle = Math.random() < 0.0008 ? (Math.random() * 2 - 1) * 0.55 : 0;
          lastOut = (lastOut + 0.015 * white) / 1.015;
          out[i] = lastOut * 0.8 + crackle;
        }
      }
    }
    return buffer;
  }

  function initGraph() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.84;

    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    // 1. Rain channel (pink noise -> gentle lowpass + soft high shelf)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = createNoiseBuffer(ctx, 5, "pink");
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "lowpass";
    rainFilter.frequency.value = 1800;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();
    channelGains.rain = rainGain;

    // 2. Wind channel (brown noise -> LFO-modulated bandpass)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(ctx, 6, "brown");
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 1.6;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 210;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSrc.start();
    windLfo.start();
    channelGains.wind = windGain;

    // 3. Vinyl channel
    const vinylSrc = ctx.createBufferSource();
    vinylSrc.buffer = createNoiseBuffer(ctx, 5, "vinyl");
    vinylSrc.loop = true;
    const vinylFilter = ctx.createBiquadFilter();
    vinylFilter.type = "bandpass";
    vinylFilter.frequency.value = 1350;
    vinylFilter.Q.value = 0.7;
    const vinylGain = ctx.createGain();
    vinylGain.gain.value = 0;
    vinylSrc.connect(vinylFilter);
    vinylFilter.connect(vinylGain);
    vinylGain.connect(masterGain);
    vinylSrc.start();
    channelGains.vinyl = vinylGain;

    // 4. Harmonic Drone channel (warm detuned fifths)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 280;
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);

    [110, 164.81, 220.4].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.18 : 0.07;
      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
    });
    channelGains.drone = droneGain;

    // 5. Chimes channel gain (notes spawned periodically)
    const chimesGain = ctx.createGain();
    chimesGain.gain.value = 0;
    chimesGain.connect(masterGain);
    channelGains.chimes = chimesGain;

    scheduleNextChime();
  }

  function scheduleNextChime() {
    if (chimeTimer) clearTimeout(chimeTimer);
    const delay = 2600 + Math.random() * 4400;
    chimeTimer = setTimeout(() => {
      if (ctx && isEnabled && volumes.chimes > 0) {
        triggerChimeNote();
      }
      scheduleNextChime();
    }, delay);
  }

  function triggerChimeNote() {
    // Japanese Yo / Pentatonic scale frequencies
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(env);
    env.connect(channelGains.chimes);
    osc.start(now);
    osc.stop(now + 3.3);
  }

  function applyGains() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const masterScale = (masterMuted || ambientMuted) ? 0 : masterVolume / 100;
    masterGain.gain.setTargetAtTime(masterScale * 0.92, now, 0.1);
    const scales = { rain: 0.45, wind: 0.35, vinyl: 0.32, drone: 0.38, chimes: 0.45 };
    for (const key of Object.keys(volumes)) {
      const target = isEnabled ? (volumes[key] / 100) * scales[key] : 0;
      channelGains[key].gain.setTargetAtTime(target, now, 0.14);
    }
  }

  function setMasterVolume(val) {
    masterVolume = Math.max(0, Math.min(100, Number(val) || 0));
    applyGains();
  }

  function setMasterMuted(muted) {
    masterMuted = Boolean(muted);
    applyGains();
  }

  function setAmbientMuted(muted) {
    ambientMuted = Boolean(muted);
    if (!ambientMuted && Object.values(volumes).every((v) => v === 0)) {
      applyPreset("rainy-garden");
      return;
    }
    if (!ambientMuted) ensureStarted();
    applyGains();
  }

  function ensureStarted() {
    isEnabled = true;
    initGraph();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    applyGains();
  }

  async function toggleEnabled() {
    if (!isEnabled) {
      await ensureStarted();
      // If all sliders are 0, gently load Rainy Hydrangeas
      const anyActive = Object.values(volumes).some((v) => v > 0);
      if (!anyActive) {
        applyPreset("rainy-garden");
      }
    } else {
      isEnabled = false;
      applyGains();
    }
    return isEnabled;
  }

  function setChannel(name, value) {
    volumes[name] = Math.max(0, Math.min(100, Number(value) || 0));
    if (volumes[name] > 0) {
      ambientMuted = false;
      ensureStarted();
    } else {
      applyGains();
    }
  }

  function applyPreset(presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) return;
    for (const ch of Object.keys(volumes)) {
      volumes[ch] = preset[ch];
    }
    if (presetKey === "silence") {
      isEnabled = false;
      applyGains();
    } else {
      ambientMuted = false;
      ensureStarted();
    }
    return preset;
  }

  function isChannelActive(ch) {
    return isEnabled && !masterMuted && !ambientMuted && (volumes[ch] || 0) > 0;
  }

  function getActiveSummary() {
    if (!isEnabled) return "Silent";
    const active = Object.entries(volumes).filter(([, v]) => v > 0);
    if (active.length === 0) return "Silent";
    for (const p of Object.values(PRESETS)) {
      if (
        p.rain === volumes.rain &&
        p.wind === volumes.wind &&
        p.vinyl === volumes.vinyl &&
        p.drone === volumes.drone &&
        p.chimes === volumes.chimes
      ) {
        return p.label;
      }
    }
    return `${active.length} ch mix`;
  }

  function playCompletionChime() {
    initGraph();
    if (ctx.state === "suspended") ctx.resume();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.16;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  function getFrequencyData() {
    if (!analyser || !isEnabled) return null;
    const arr = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(arr);
    return arr;
  }

  return {
    PRESETS,
    volumes,
    toggleEnabled,
    setChannel,
    setMasterVolume,
    setMasterMuted,
    setAmbientMuted,
    isAmbientMuted: () => ambientMuted,
    isChannelActive,
    applyPreset,
    getActiveSummary,
    playCompletionChime,
    getFrequencyData,
    isPlaying: () => isEnabled && !masterMuted && !ambientMuted && Object.values(volumes).some((v) => v > 0),
  };
})();

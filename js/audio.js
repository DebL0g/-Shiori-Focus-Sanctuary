// Procedural Web Audio ambient engine (100% offline).
// Each channel has a remembered `level` (0-100) and an `on` flag, so toggling a
// channel never loses its volume. Master volume/mute scale everything.
window.ShioriAudio = (() => {
  const CHANNELS = ["rain", "wind", "waves", "vinyl", "drone", "chimes"];
  // Loudness trim per channel so 50% feels similar across sounds
  const TRIM = { rain: 0.45, wind: 0.38, waves: 0.5, vinyl: 0.32, drone: 0.36, chimes: 0.45 };

  const PRESETS = {
    "rainy-garden": { label: "Rainy Garden", rain: 58, wind: 24, chimes: 16 },
    "midnight-desk": { label: "Midnight Study", rain: 18, vinyl: 48, drone: 30 },
    "temple-wind": { label: "Evening Chimes", wind: 44, vinyl: 10, chimes: 52 },
    "seaside": { label: "Seaside Shrine", waves: 62, wind: 22, chimes: 14 },
    "deep-cosmos": { label: "Starlight Drift", rain: 20, wind: 16, drone: 54, chimes: 22 },
  };

  const DEFAULT_LEVEL = { rain: 55, wind: 40, waves: 55, vinyl: 42, drone: 38, chimes: 42 };

  const channels = {};
  CHANNELS.forEach((ch) => { channels[ch] = { level: DEFAULT_LEVEL[ch], on: false }; });

  let ctx = null;
  let masterGain = null;
  let ambientAnalyser = null;
  let musicAnalyser = null;
  let masterVolume = 85;
  let masterMuted = false;
  let chimeTimer = null;
  const gains = {};
  const listeners = [];
  const emit = () => listeners.forEach((fn) => fn());

  function noiseBuffer(seconds, mode) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const out = buffer.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === "pink") {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
          b6 = white * 0.115926;
        } else if (mode === "brown") {
          last = (last + 0.02 * white) / 1.02;
          out[i] = last * 2.8;
        } else {
          const crackle = Math.random() < 0.0008 ? (Math.random() * 2 - 1) * 0.55 : 0;
          last = (last + 0.015 * white) / 1.015;
          out[i] = last * 0.8 + crackle;
        }
      }
    }
    return buffer;
  }

  function loopSource(buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
  }

  function channelGain(name) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(masterGain);
    gains[name] = g;
    return g;
  }

  function initGraph() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    ambientAnalyser = ctx.createAnalyser();
    ambientAnalyser.fftSize = 128;
    ambientAnalyser.smoothingTimeConstant = 0.82;
    masterGain.connect(ambientAnalyser);
    ambientAnalyser.connect(ctx.destination);

    const pink = noiseBuffer(5, "pink");
    const brown = noiseBuffer(6, "brown");

    // Rain: pink noise, soft lowpass
    const rainF = ctx.createBiquadFilter();
    rainF.type = "lowpass";
    rainF.frequency.value = 1800;
    loopSource(pink).connect(rainF);
    rainF.connect(channelGain("rain"));

    // Breeze: brown noise through a slowly sweeping bandpass
    const windF = ctx.createBiquadFilter();
    windF.type = "bandpass";
    windF.frequency.value = 420;
    windF.Q.value = 1.6;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 210;
    windLfo.connect(windDepth);
    windDepth.connect(windF.frequency);
    windLfo.start();
    loopSource(brown).connect(windF);
    windF.connect(channelGain("wind"));

    // Waves: brown noise with a slow swell (amplitude LFO) + gentle lowpass
    const waveF = ctx.createBiquadFilter();
    waveF.type = "lowpass";
    waveF.frequency.value = 680;
    const swell = ctx.createGain();
    swell.gain.value = 0.55;
    const swellLfo = ctx.createOscillator();
    swellLfo.frequency.value = 0.085;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.45;
    swellLfo.connect(swellDepth);
    swellDepth.connect(swell.gain);
    swellLfo.start();
    loopSource(noiseBuffer(7, "brown")).connect(waveF);
    waveF.connect(swell);
    swell.connect(channelGain("waves"));

    // Vinyl crackle
    const vinylF = ctx.createBiquadFilter();
    vinylF.type = "bandpass";
    vinylF.frequency.value = 1350;
    vinylF.Q.value = 0.7;
    loopSource(noiseBuffer(5, "vinyl")).connect(vinylF);
    vinylF.connect(channelGain("vinyl"));

    // Harmonic drone (warm fifths)
    const droneF = ctx.createBiquadFilter();
    droneF.type = "lowpass";
    droneF.frequency.value = 280;
    droneF.connect(channelGain("drone"));
    [110, 164.81, 220.4].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.18 : 0.07;
      osc.connect(g);
      g.connect(droneF);
      osc.start();
    });

    // Chimes: notes spawned on a timer
    channelGain("chimes");
    scheduleChime();
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    chimeTimer = setTimeout(() => {
      if (ctx && channels.chimes.on && !masterMuted) playChime();
      scheduleChime();
    }, 2600 + Math.random() * 4400);
  }

  function playChime() {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(scale[Math.floor(Math.random() * scale.length)], now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    osc.connect(env);
    env.connect(gains.chimes);
    osc.start(now);
    osc.stop(now + 3.3);
  }

  function anyOn() {
    return CHANNELS.some((ch) => channels[ch].on && channels[ch].level > 0);
  }

  function apply() {
    if (anyOn()) {
      initGraph();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    }
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = masterMuted ? 0 : (masterVolume / 100) * 0.92;
    masterGain.gain.setTargetAtTime(master, now, 0.1);
    CHANNELS.forEach((ch) => {
      const c = channels[ch];
      const target = c.on ? (c.level / 100) * TRIM[ch] : 0;
      gains[ch].gain.setTargetAtTime(target, now, 0.14);
    });
  }

  // ---- Public API --------------------------------------------------------
  function setChannelOn(ch, on) {
    if (!channels[ch]) return;
    channels[ch].on = Boolean(on);
    if (channels[ch].on && channels[ch].level === 0) channels[ch].level = DEFAULT_LEVEL[ch];
    apply();
    emit();
  }

  function toggleChannel(ch) {
    setChannelOn(ch, !channels[ch]?.on);
    return channels[ch]?.on;
  }

  function setLevel(ch, level) {
    if (!channels[ch]) return;
    channels[ch].level = Math.max(0, Math.min(100, Math.round(Number(level) || 0)));
    // Moving a slider up turns the channel on; dragging to 0 turns it off
    channels[ch].on = channels[ch].level > 0;
    apply();
    emit();
  }

  function applyMix(mix) {
    CHANNELS.forEach((ch) => {
      const v = mix?.[ch] || 0;
      if (v > 0) channels[ch].level = v;
      channels[ch].on = v > 0;
    });
    apply();
    emit();
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (p) applyMix(p);
    return p;
  }

  function allOff() {
    CHANNELS.forEach((ch) => { channels[ch].on = false; });
    apply();
    emit();
  }

  // Toggle all ambience: off -> restore last mix (or a gentle default)
  let lastMix = null;
  function toggleAll() {
    if (anyOn()) {
      lastMix = currentMix();
      allOff();
      return false;
    }
    applyMix(lastMix && Object.keys(lastMix).length ? lastMix : PRESETS["rainy-garden"]);
    return true;
  }

  function currentMix() {
    const mix = {};
    CHANNELS.forEach((ch) => { if (channels[ch].on && channels[ch].level > 0) mix[ch] = channels[ch].level; });
    return mix;
  }

  function matchPreset() {
    const mix = currentMix();
    const keys = Object.keys(mix);
    if (keys.length === 0) return null;
    for (const [key, p] of Object.entries(PRESETS)) {
      const pk = CHANNELS.filter((ch) => p[ch]);
      if (pk.length === keys.length && pk.every((ch) => p[ch] === mix[ch])) return key;
    }
    return null;
  }

  function summary() {
    const key = matchPreset();
    if (key) return PRESETS[key].label;
    const n = Object.keys(currentMix()).length;
    return n === 0 ? "" : `${n}-layer ambience`;
  }

  function setMasterVolume(v) {
    masterVolume = Math.max(0, Math.min(100, Number(v) || 0));
    apply();
  }

  function setMasterMuted(m) {
    masterMuted = Boolean(m);
    apply();
  }

  function playCompletionChime() {
    initGraph();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (masterMuted) return;
    const vol = Math.max(0.25, masterVolume / 100);
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.16;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.14 * vol, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  // Route a local <audio> element through Web Audio so the visualizer can
  // read its real spectrum. Its volume is still controlled by element.volume.
  let mediaSource = null;
  function attachMusicElement(el) {
    initGraph();
    if (mediaSource) return;
    mediaSource = ctx.createMediaElementSource(el);
    musicAnalyser = ctx.createAnalyser();
    musicAnalyser.fftSize = 128;
    musicAnalyser.smoothingTimeConstant = 0.8;
    mediaSource.connect(musicAnalyser);
    musicAnalyser.connect(ctx.destination);
  }

  function resume() {
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  const ambientBuf = new Uint8Array(64);
  const musicBuf = new Uint8Array(64);
  function getAmbientSpectrum() {
    if (!ambientAnalyser || !anyOn() || masterMuted) return null;
    ambientAnalyser.getByteFrequencyData(ambientBuf);
    return ambientBuf;
  }
  function getMusicSpectrum() {
    if (!musicAnalyser) return null;
    musicAnalyser.getByteFrequencyData(musicBuf);
    return musicBuf;
  }

  function getState() {
    const out = {};
    CHANNELS.forEach((ch) => { out[ch] = { ...channels[ch] }; });
    return out;
  }

  function loadState(saved, { autoplay = false } = {}) {
    if (!saved) return;
    CHANNELS.forEach((ch) => {
      if (!saved[ch]) return;
      channels[ch].level = Math.max(0, Math.min(100, Number(saved[ch].level) || 0)) || DEFAULT_LEVEL[ch];
      channels[ch].on = autoplay ? Boolean(saved[ch].on) : false;
    });
    lastMix = {};
    CHANNELS.forEach((ch) => { if (saved[ch]?.on) lastMix[ch] = channels[ch].level; });
    apply();
    emit();
  }

  return {
    CHANNELS,
    PRESETS,
    toggleChannel,
    setChannelOn,
    setLevel,
    applyPreset,
    applyMix,
    allOff,
    toggleAll,
    currentMix,
    matchPreset,
    summary,
    setMasterVolume,
    setMasterMuted,
    playCompletionChime,
    attachMusicElement,
    resume,
    getAmbientSpectrum,
    getMusicSpectrum,
    getState,
    loadState,
    channel: (ch) => ({ ...channels[ch] }),
    isPlaying: () => anyOn() && !masterMuted,
    anyOn,
    onChange: (fn) => listeners.push(fn),
  };
})();

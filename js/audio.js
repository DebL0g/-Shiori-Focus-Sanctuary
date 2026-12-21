// 8-channel multi-layer procedural Web Audio DSP engine + looping real field-recording mixer.
// 100% offline procedural channels with shared stereo room reverb, modal glass chimes,
// raindrop plinks & distant thunder, hearth wood crackles, bamboo breeze, surf crests,
// summer evening crickets, quiet tea-room acoustics, and warm vinyl dust — plus optional
// 1-click CC0 real field recordings stored in My Shiori/Ambience/.
window.ShioriAudio = (() => {
  const CHANNELS = ["rain", "fire", "wind", "waves", "chimes", "night", "cafe", "vinyl"];

  // Calibrated loudness trim per channel so 50% feels balanced across all 8 layers
  const TRIM = {
    rain: 0.48,
    fire: 0.52,
    wind: 0.42,
    waves: 0.54,
    chimes: 0.52,
    night: 0.34,
    cafe: 0.46,
    vinyl: 0.36,
  };

  const DEFAULT_LEVEL = {
    rain: 58,
    fire: 56,
    wind: 42,
    waves: 58,
    chimes: 44,
    night: 46,
    cafe: 52,
    vinyl: 40,
  };

  const PRESETS = {
    "rainy-garden": { label: "Rainy Tea Room", rain: 62, wind: 22, chimes: 24 },
    "midnight-desk": { label: "Midnight Fireplace", fire: 64, rain: 24, vinyl: 34 },
    "kyoto-night": { label: "Kyoto Summer Night", night: 52, wind: 24, chimes: 32 },
    "seaside": { label: "Seaside Shrine", waves: 64, wind: 26, chimes: 18 },
    "cozy-cafe": { label: "Quiet Café Desk", cafe: 58, rain: 28, vinyl: 30 },
    "temple-wind": { label: "Bamboo & Fūrin", wind: 48, chimes: 54, night: 18 },
  };

  const channels = {};
  CHANNELS.forEach((ch) => { channels[ch] = { level: DEFAULT_LEVEL[ch], on: false }; });

  // Real CC0 field-recording layers (stored in My Shiori/Ambience/, served at /local-ambience/...)
  // Map<id, { id, name, url, on, level, audioEl }>
  const fieldTracks = new Map();

  let ctx = null;
  let masterGain = null;
  let reverbNode = null;
  let reverbReturn = null;
  let ambientAnalyser = null;
  let musicAnalyser = null;
  let masterVolume = 85;
  let masterMuted = false;

  const gains = {};
  const listeners = [];
  const emit = () => listeners.forEach((fn) => fn());

  // Timers for organic stochastic sound events
  let chimeTimer = null;
  let dropTimer = null;
  let thunderTimer = null;
  let crackleTimer = null;
  let cricketTimer = null;
  let clinkTimer = null;

  function makePanner(panVal) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, panVal));
      return p;
    }
    return ctx.createGain();
  }

  // Warm cedar-room stereo impulse response (2.2s smooth velvet decay)
  function createReverbImpulse(seconds = 2.2) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const out = impulse.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.7);
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency damping for warm wooden acoustics
        const damp = 0.24 + 0.35 * (1 - t);
        lp += damp * (white - lp);
        out[i] = lp * env * 0.55;
      }
    }
    return impulse;
  }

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
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.056;
          b6 = white * 0.115926;
        } else if (mode === "brown") {
          last = (last + 0.02 * white) / 1.02;
          out[i] = last * 2.9;
        } else {
          // Vinyl: gentle warm surface noise + delicate micro-dust ticks
          const r = Math.random();
          let pop = 0;
          if (r < 0.00035) pop = (Math.random() * 2 - 1) * 0.48;
          else if (r < 0.0014) pop = (Math.random() * 2 - 1) * 0.14;
          last = (last + 0.016 * white) / 1.016;
          out[i] = last * 0.65 + pop;
        }
      }
      // Smooth 40ms loop crossfade at tail to eliminate any loop seam clicks
      const fade = Math.min(Math.floor(ctx.sampleRate * 0.04), Math.floor(length / 8));
      for (let i = 0; i < fade; i++) {
        const w = i / fade;
        out[length - fade + i] = out[length - fade + i] * (1 - w) + out[i] * w;
      }
    }
    return buffer;
  }

  function loopSource(buffer, rate = 1) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start();
    return src;
  }

  function channelGain(name, reverbSend = 0) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(masterGain);
    if (reverbSend > 0 && reverbNode) {
      const send = ctx.createGain();
      send.gain.value = reverbSend;
      g.connect(send);
      send.connect(reverbNode);
    }
    gains[name] = g;
    return g;
  }

  function initGraph() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    // Gentle soft-knee compressor so layering 4-5 sounds never clips
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.02;
    comp.release.value = 0.25;

    ambientAnalyser = ctx.createAnalyser();
    ambientAnalyser.fftSize = 128;
    ambientAnalyser.smoothingTimeConstant = 0.82;

    masterGain.connect(comp);
    comp.connect(ambientAnalyser);
    ambientAnalyser.connect(ctx.destination);

    // Shared stereo room reverb
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = createReverbImpulse(2.2);
    reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.34;
    reverbNode.connect(reverbReturn);
    reverbReturn.connect(masterGain);

    const pinkA = noiseBuffer(6, "pink");
    const pinkB = noiseBuffer(7, "pink");
    const brownA = noiseBuffer(7, "brown");
    const brownB = noiseBuffer(8, "brown");
    const vinylBuf = noiseBuffer(6, "vinyl");

    // 1. RAIN: silky roof rain bed + stereo raindrop plinks + rare distant thunder
    const rainBus = channelGain("rain", 0.22);
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = "highpass";
    rainHp.frequency.value = 190;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = "lowpass";
    rainLp.frequency.value = 1950;
    const rainBedG = ctx.createGain();
    rainBedG.gain.value = 0.82;
    // Subtle breeze shimmer modulating rain brightness
    const rainLfo = ctx.createOscillator();
    rainLfo.frequency.value = 0.09;
    const rainLfoDepth = ctx.createGain();
    rainLfoDepth.gain.value = 320;
    rainLfo.connect(rainLfoDepth);
    rainLfoDepth.connect(rainLp.frequency);
    rainLfo.start();
    loopSource(pinkA).connect(rainHp);
    rainHp.connect(rainLp);
    rainLp.connect(rainBedG);
    rainBedG.connect(rainBus);

    // 2. FIRE: warm hearth rumble + flame flicker + stochastic stereo wood pops/embers
    const fireBus = channelGain("fire", 0.12);
    const fireLp = ctx.createBiquadFilter();
    fireLp.type = "lowpass";
    fireLp.frequency.value = 230;
    const fireFlicker = ctx.createGain();
    fireFlicker.gain.value = 0.72;
    const fireLfo = ctx.createOscillator();
    fireLfo.frequency.value = 0.42;
    const fireLfoG = ctx.createGain();
    fireLfoG.gain.value = 0.22;
    fireLfo.connect(fireLfoG);
    fireLfoG.connect(fireFlicker.gain);
    fireLfo.start();
    loopSource(brownA).connect(fireLp);
    fireLp.connect(fireFlicker);
    fireFlicker.connect(fireBus);

    // Warm mid-glow flame whoosh layer
    const flameBp = ctx.createBiquadFilter();
    flameBp.type = "bandpass";
    flameBp.frequency.value = 540;
    flameBp.Q.value = 1.1;
    const flameG = ctx.createGain();
    flameG.gain.value = 0.24;
    loopSource(pinkB, 0.92).connect(flameBp);
    flameBp.connect(flameG);
    flameG.connect(fireBus);

    // 3. WIND: dual decorrelated stereo bamboo breeze sweeps
    const windBus = channelGain("wind", 0.18);
    [
      { freq: 380, depth: 185, rate: 0.078, pan: -0.42, buf: brownA },
      { freq: 520, depth: 230, rate: 0.118, pan: 0.42, buf: pinkB },
    ].forEach((cfg, idx) => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = cfg.freq;
      bp.Q.value = idx === 0 ? 1.7 : 2.1;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = cfg.rate;
      const d = ctx.createGain();
      d.gain.value = cfg.depth;
      lfo.connect(d);
      d.connect(bp.frequency);
      lfo.start();
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.75 : 0.45;
      const p = makePanner(cfg.pan);
      loopSource(cfg.buf, idx === 0 ? 1 : 0.95).connect(bp);
      bp.connect(g);
      g.connect(p);
      p.connect(windBus);
    });

    // 4. WAVES: dual-band ocean undertow + gently breaking surf foam crest
    const wavesBus = channelGain("waves", 0.24);
    const waveDeepF = ctx.createBiquadFilter();
    waveDeepF.type = "lowpass";
    waveDeepF.frequency.value = 460;
    const waveSwell = ctx.createGain();
    waveSwell.gain.value = 0.56;
    const waveLfo = ctx.createOscillator();
    waveLfo.frequency.value = 0.082;
    const waveDepth = ctx.createGain();
    waveDepth.gain.value = 0.42;
    waveLfo.connect(waveDepth);
    waveDepth.connect(waveSwell.gain);
    waveLfo.start();
    loopSource(brownB).connect(waveDeepF);
    waveDeepF.connect(waveSwell);
    waveSwell.connect(wavesBus);

    // Surf foam crest
    const foamF = ctx.createBiquadFilter();
    foamF.type = "bandpass";
    foamF.frequency.value = 1350;
    foamF.Q.value = 0.85;
    const foamG = ctx.createGain();
    foamG.gain.value = 0.26;
    const foamLfo = ctx.createOscillator();
    foamLfo.frequency.value = 0.082;
    const foamDepth = ctx.createGain();
    foamDepth.gain.value = 0.22;
    foamLfo.connect(foamDepth);
    foamDepth.connect(foamG.gain);
    foamLfo.start();
    loopSource(pinkA, 1.04).connect(foamF);
    foamF.connect(foamG);
    foamG.connect(wavesBus);

    // 5. CHIMES: modal glass fūrin wind chimes routed generously into room reverb
    channelGain("chimes", 0.52);

    // 6. NIGHT: soft summer evening crickets + subtle night-air floor
    const nightBus = channelGain("night", 0.26);
    const nightAirF = ctx.createBiquadFilter();
    nightAirF.type = "bandpass";
    nightAirF.frequency.value = 310;
    nightAirF.Q.value = 0.9;
    const nightAirG = ctx.createGain();
    nightAirG.gain.value = 0.2;
    loopSource(brownA, 0.85).connect(nightAirF);
    nightAirF.connect(nightAirG);
    nightAirG.connect(nightBus);

    // 7. CAFE: cozy wooden tea-room warmth + gentle formant-shaped room murmur + soft cup clinks
    const cafeBus = channelGain("cafe", 0.2);
    [
      { freq: 340, q: 1.4, gain: 0.65, rate: 0.19, depth: 60, pan: -0.35, buf: pinkA },
      { freq: 760, q: 1.8, gain: 0.42, rate: 0.27, depth: 110, pan: 0.35, buf: pinkB },
      { freq: 185, q: 0.7, gain: 0.5, rate: 0.08, depth: 25, pan: 0, buf: brownB },
    ].forEach((f) => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f.freq;
      bp.Q.value = f.q;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = f.rate;
      const d = ctx.createGain();
      d.gain.value = f.depth;
      lfo.connect(d);
      d.connect(bp.frequency);
      lfo.start();
      const g = ctx.createGain();
      g.gain.value = f.gain;
      const p = makePanner(f.pan);
      loopSource(f.buf).connect(bp);
      bp.connect(g);
      g.connect(p);
      p.connect(cafeBus);
    });

    // 8. VINYL: cozy warm turntable floor + delicate micro-dust crackle
    const vinylBus = channelGain("vinyl", 0.06);
    const vinylHp = ctx.createBiquadFilter();
    vinylHp.type = "highpass";
    vinylHp.frequency.value = 280;
    const vinylLp = ctx.createBiquadFilter();
    vinylLp.type = "lowpass";
    vinylLp.frequency.value = 2600;
    loopSource(vinylBuf).connect(vinylHp);
    vinylHp.connect(vinylLp);
    vinylLp.connect(vinylBus);

    // Kick off organic stochastic event schedulers
    scheduleChime();
    scheduleRaindrop();
    scheduleThunder();
    scheduleCrackle();
    scheduleCricket();
    scheduleClink();
  }

  // ---- Stochastic acoustic detail synthesizers ----------------------------

  // Glass fūrin bell with 3 inharmonic modal partials (authentic glass chime timbre!)
  function playModalChime(targetBus, baseFreq, amp = 0.15, panVal = null) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = makePanner(panVal ?? (Math.random() * 1.2 - 0.6));
    pan.connect(targetBus);

    const partials = [
      { ratio: 1.0, gain: 1.0, decay: 3.1 },
      { ratio: 2.756, gain: 0.34, decay: 1.65 },
      { ratio: 5.404, gain: 0.11, decay: 0.72 },
    ];
    partials.forEach((pt) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * pt.ratio, now);
      // Slight gentle shimmer on attack
      osc.frequency.exponentialRampToValueAtTime(baseFreq * pt.ratio * 0.9985, now + pt.decay);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp * pt.gain, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + pt.decay);
      osc.connect(env);
      env.connect(pan);
      osc.start(now);
      osc.stop(now + pt.decay + 0.08);
    });
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    chimeTimer = setTimeout(() => {
      if (ctx && channels.chimes.on && !masterMuted) {
        const yoScale = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.51];
        const f = yoScale[Math.floor(Math.random() * yoScale.length)];
        playModalChime(gains.chimes, f, 0.12 + Math.random() * 0.05);
        // Occasional soft double-sway chime
        if (Math.random() < 0.28) {
          setTimeout(() => {
            if (ctx && channels.chimes.on && !masterMuted) {
              const f2 = yoScale[Math.floor(Math.random() * yoScale.length)];
              playModalChime(gains.chimes, f2, 0.08);
            }
          }, 260 + Math.random() * 340);
        }
      }
      scheduleChime();
    }, 2400 + Math.random() * 4400);
  }

  // Individual raindrop plinks hitting wooden eaves / puddles
  function scheduleRaindrop() {
    clearTimeout(dropTimer);
    const lvl = channels.rain.on ? channels.rain.level : 0;
    const wait = lvl > 0 ? Math.max(95, (620 - lvl * 4.4) * (0.55 + Math.random())) : 1400;
    dropTimer = setTimeout(() => {
      if (ctx && channels.rain.on && !masterMuted && gains.rain) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const pan = makePanner(Math.random() * 1.5 - 0.75);
        const startF = 720 + Math.random() * 1450;
        osc.type = "sine";
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.exponentialRampToValueAtTime(startF * 1.38, now + 0.042);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.032 + Math.random() * 0.028, now + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
        osc.connect(env);
        env.connect(pan);
        pan.connect(gains.rain);
        osc.start(now);
        osc.stop(now + 0.08);
      }
      scheduleRaindrop();
    }, wait);
  }

  // Rare distant thunder rumble when rain is steady
  function scheduleThunder() {
    clearTimeout(thunderTimer);
    thunderTimer = setTimeout(() => {
      if (ctx && channels.rain.on && channels.rain.level >= 42 && !masterMuted && gains.rain) {
        const now = ctx.currentTime;
        const dur = 3.8 + Math.random() * 2.4;
        const len = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          last = (last + 0.025 * (Math.random() * 2 - 1)) / 1.025;
          d[i] = last * 3.2;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(115, now);
        lp.frequency.exponentialRampToValueAtTime(52, now + dur);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.22, now + 0.65);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        const pan = makePanner(Math.random() * 1.1 - 0.55);
        src.connect(lp);
        lp.connect(env);
        env.connect(pan);
        pan.connect(gains.rain);
        src.start(now);
      }
      scheduleThunder();
    }, 18000 + Math.random() * 22000);
  }

  // Crisp fireplace wood pops & ember crackles
  function scheduleCrackle() {
    clearTimeout(crackleTimer);
    const lvl = channels.fire.on ? channels.fire.level : 0;
    const wait = lvl > 0 ? Math.max(85, (460 - lvl * 3.2) * (0.4 + Math.random() * 1.2)) : 1400;
    crackleTimer = setTimeout(() => {
      if (ctx && channels.fire.on && !masterMuted && gains.fire) {
        const now = ctx.currentTime;
        const isBigPop = Math.random() < 0.22;
        const dur = isBigPop ? 0.032 : 0.014;
        const len = Math.max(64, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, isBigPop ? 2.4 : 3.2);
          d[i] = (Math.random() * 2 - 1) * env;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = isBigPop ? 1150 + Math.random() * 900 : 2400 + Math.random() * 2200;
        bp.Q.value = isBigPop ? 1.8 : 2.6;
        const g = ctx.createGain();
        g.gain.value = isBigPop ? 0.48 : 0.28 + Math.random() * 0.16;
        const pan = makePanner(Math.random() * 1.1 - 0.55);
        src.connect(bp);
        bp.connect(g);
        g.connect(pan);
        pan.connect(gains.fire);
        src.start(now);
      }
      scheduleCrackle();
    }, wait);
  }

  // Soft Japanese evening suzumushi / cricket chirp bursts
  function scheduleCricket() {
    clearTimeout(cricketTimer);
    cricketTimer = setTimeout(() => {
      if (ctx && channels.night.on && !masterMuted && gains.night) {
        const now = ctx.currentTime;
        const carrierF = 3950 + Math.random() * 520;
        const pulses = 3 + Math.floor(Math.random() * 4);
        const pan = makePanner(Math.random() * 1.3 - 0.65);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 4600;
        lp.connect(pan);
        pan.connect(gains.night);

        for (let p = 0; p < pulses; p++) {
          const t0 = now + p * 0.095;
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(carrierF, t0);
          env.gain.setValueAtTime(0.0001, t0);
          env.gain.linearRampToValueAtTime(0.052, t0 + 0.015);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.072);
          osc.connect(env);
          env.connect(lp);
          osc.start(t0);
          osc.stop(t0 + 0.08);
        }
      }
      scheduleCricket();
    }, 900 + Math.random() * 2100);
  }

  // Occasional gentle ceramic teacup clink inside the quiet tea-room
  function scheduleClink() {
    clearTimeout(clinkTimer);
    clinkTimer = setTimeout(() => {
      if (ctx && channels.cafe.on && !masterMuted && gains.cafe) {
        const now = ctx.currentTime;
        const pan = makePanner(Math.random() * 1.1 - 0.55);
        pan.connect(gains.cafe);
        [2380, 3890].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f + Math.random() * 120, now);
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.014, now + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
          osc.connect(env);
          env.connect(pan);
          osc.start(now);
          osc.stop(now + 0.18);
        });
      }
      scheduleClink();
    }, 9000 + Math.random() * 14000);
  }

  // ---- Real field-recording layer helpers ---------------------------------

  function syncFieldAudio(entry) {
    const active = entry.on && entry.level > 0 && !masterMuted;
    const vol = Math.max(0, Math.min(1, (entry.level / 100) * (masterVolume / 100) * 0.78));
    if (active) {
      if (!entry.audioEl) {
        const a = new Audio();
        a.loop = true;
        a.preload = "auto";
        a.src = entry.url;
        entry.audioEl = a;
      } else if (entry.audioEl.src !== new URL(entry.url, location.href).href) {
        entry.audioEl.src = entry.url;
      }
      entry.audioEl.volume = vol;
      if (entry.audioEl.paused) entry.audioEl.play().catch(() => {});
    } else if (entry.audioEl) {
      entry.audioEl.pause();
      entry.audioEl.volume = 0;
    }
  }

  function anyFieldOn() {
    for (const f of fieldTracks.values()) {
      if (f.on && f.level > 0) return true;
    }
    return false;
  }

  function anyProceduralOn() {
    return CHANNELS.some((ch) => channels[ch].on && channels[ch].level > 0);
  }

  function anyOn() {
    return anyProceduralOn() || anyFieldOn();
  }

  function apply() {
    if (anyProceduralOn()) {
      initGraph();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    }
    if (ctx) {
      const now = ctx.currentTime;
      const master = masterMuted ? 0 : (masterVolume / 100) * 0.94;
      masterGain.gain.setTargetAtTime(master, now, 0.1);
      CHANNELS.forEach((ch) => {
        const c = channels[ch];
        const target = c.on ? (c.level / 100) * TRIM[ch] : 0;
        gains[ch].gain.setTargetAtTime(target, now, 0.14);
      });
    }
    fieldTracks.forEach((entry) => syncFieldAudio(entry));
  }

  // ---- Public API --------------------------------------------------------

  function normalizeMix(mix) {
    if (!mix) return {};
    const out = { ...mix };
    // Map legacy "drone" channel gracefully to warm hearth fire
    if (out.drone && !out.fire) out.fire = out.drone;
    return out;
  }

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
    channels[ch].on = channels[ch].level > 0;
    apply();
    emit();
  }

  function toggleFieldTrack(id, { name, url, level = 55 } = {}) {
    let entry = fieldTracks.get(id);
    if (!entry) {
      entry = { id, name: name || id, url, on: false, level, audioEl: null };
      fieldTracks.set(id, entry);
    } else if (url) {
      entry.url = url;
      if (name) entry.name = name;
    }
    entry.on = !entry.on;
    if (entry.on && entry.level === 0) entry.level = 55;
    apply();
    emit();
    return entry.on;
  }

  function setFieldLevel(id, level, { name, url } = {}) {
    let entry = fieldTracks.get(id);
    if (!entry) {
      entry = { id, name: name || id, url, on: false, level: 55, audioEl: null };
      fieldTracks.set(id, entry);
    } else if (url) {
      entry.url = url;
      if (name) entry.name = name;
    }
    entry.level = Math.max(0, Math.min(100, Math.round(Number(level) || 0)));
    entry.on = entry.level > 0;
    apply();
    emit();
  }

  function getFieldState(id) {
    const f = fieldTracks.get(id);
    return f ? { on: f.on, level: f.level } : { on: false, level: 55 };
  }

  function applyMix(rawMix) {
    const mix = normalizeMix(rawMix);
    CHANNELS.forEach((ch) => {
      const v = mix?.[ch] || 0;
      if (v > 0) channels[ch].level = v;
      channels[ch].on = v > 0;
    });
    apply();
    emit();
  }

  function applyPreset(key) {
    const p = PRESETS[key] || (key === "deep-cosmos" ? PRESETS["kyoto-night"] : null);
    if (p) applyMix(p);
    return p;
  }

  function allOff() {
    CHANNELS.forEach((ch) => { channels[ch].on = false; });
    fieldTracks.forEach((f) => { f.on = false; });
    apply();
    emit();
  }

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
    const activeFields = [];
    fieldTracks.forEach((f) => { if (f.on && f.level > 0) activeFields.push(f.name); });
    const key = matchPreset();
    const procLabel = key ? PRESETS[key].label : (() => {
      const n = Object.keys(currentMix()).length;
      return n === 0 ? "" : `${n}-layer ambience`;
    })();
    if (procLabel && activeFields.length) return `${procLabel} + ${activeFields[0]}`;
    if (procLabel) return procLabel;
    if (activeFields.length) return activeFields.join(" + ");
    return "";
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

  // Gentle botanical glass chime played when tending / watering the Bonsai Garden
  function playGardenChime() {
    initGraph();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (masterMuted) return;
    const vol = Math.max(0.22, masterVolume / 100);
    const notes = [587.33, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        if (!ctx || masterMuted) return;
        playModalChime(reverbNode || ctx.destination, f, 0.08 * vol, idx === 0 ? -0.3 : idx === 2 ? 0.3 : 0);
      }, idx * 120);
    });
  }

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
      const src = saved[ch] || (ch === "fire" ? saved.drone : null);
      if (!src) return;
      channels[ch].level = Math.max(0, Math.min(100, Number(src.level) || 0)) || DEFAULT_LEVEL[ch];
      channels[ch].on = autoplay ? Boolean(src.on) : false;
    });
    lastMix = {};
    CHANNELS.forEach((ch) => {
      const src = saved[ch] || (ch === "fire" ? saved.drone : null);
      if (src?.on) lastMix[ch] = channels[ch].level;
    });
    apply();
    emit();
  }

  return {
    CHANNELS,
    PRESETS,
    toggleChannel,
    setChannelOn,
    setLevel,
    toggleFieldTrack,
    setFieldLevel,
    getFieldState,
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
    playGardenChime,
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

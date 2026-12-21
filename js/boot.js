// Shiori Book-Spread Startup Splash ("Three Hanging Shiori Bookmarks")
// Completely distinct from the update cutscene:
// - Left shoji door: 3 vertical Shiori bookmark ribbons hanging from a silk cord
//   with animated pixel-art tassels, cascading one-by-one from artwork *into*
//   high-render colored ASCII via a Bayer pixel-tile dissolve.
// - Right shoji door: editorial Japanese title page with climbing pixel seam vine,
//   time-of-day greeting, and live streak / cards-due whisper.
// - Exit: bookmarks glide upward while twin shoji doors slide smoothly apart!
window.ShioriBoot = (() => {
  const { $ } = window.Shiori;
  const storage = window.ShioriStorage;
  const cutscene = window.ShioriCutscene;

  const overlay = $("boot-overlay");
  const leftCanvas = $("boot-left-canvas");
  const seamCanvas = $("boot-seam-canvas");
  const lCtx = leftCanvas ? leftCanvas.getContext("2d") : null;
  const sCtx = seamCanvas ? seamCanvas.getContext("2d") : null;

  // Classic 4x4 Bayer ordered-dither matrix (0..15) for crisp pixel-tile dissolve!
  const BAYER = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];
  const KANA = "栞桜静光花詩霧月風雪";
  const PETAL_MAT = ["..11...", ".1221..", "12221..", ".121...", "..1...."];

  let active = false;
  let parting = false;
  let runSeq = 0;
  let rafId = null;
  let startTime = 0;
  let lastNow = 0;
  let targetPct = 0;
  let displayPct = 0;
  let bootReady = false;
  let readyAt = 0;
  let onDoneCb = null;
  let partTimer = null;
  let paceTimer = null;

  let bookmarks = []; // [{ art, hdCanvas, asciiCanvas, w, h, x, y, cordLen, phase, tileGrid }]
  let petalSprite = null;
  let activeTheme = {
    title: "",
    accent: "#a8cde4",
    accent2: "#e8b4c4",
    bg: "#121018",
    fontDisplay: '"Shippori Mincho", Georgia, serif',
  };
  const particles = [];

  function resolveActiveSceneTheme() {
    try {
      const scenes = window.SHIORI_SCENES || [];
      const savedId = storage?.getSceneId?.();
      const s = scenes.find((x) => x.id === savedId) || scenes[0];
      if (s) {
        return {
          title: s.title || "",
          accent: s.accent || "#a8cde4",
          accent2: s.accent2 || s.accent || "#e8b4c4",
          bg: s.bgTint || "#121018",
          fontDisplay: s.fontDisplay || '"Shippori Mincho", Georgia, serif',
        };
      }
    } catch {}
    return {
      title: "",
      accent: "#a8cde4",
      accent2: "#e8b4c4",
      bg: "#121018",
      fontDisplay: '"Shippori Mincho", Georgia, serif',
    };
  }

  function greetingForHour(h) {
    if (h < 5) return "Late-night sanctuary";
    if (h < 12) return "Good morning";
    if (h < 17) return "Quiet afternoon";
    if (h < 21) return "Soft evening";
    return "Night study";
  }

  function buildStatsWhisper() {
    try {
      const stats = storage.getStats();
      const decks = storage.getDecks();
      let due = 0;
      for (const d of decks) {
        for (const c of (d.cards || [])) {
          if (storage.isDue(c)) due += 1;
        }
      }
      const parts = [];
      if (stats.streak > 0) parts.push(`${stats.streak}-day streak`);
      if (stats.todayMinutes > 0) parts.push(`${stats.todayMinutes}m focused today`);
      if (due > 0) parts.push(`${due} ${due === 1 ? "card" : "cards"} due`);
      return parts.length ? parts.join(" · ") : "Fresh page · ready for your first quiet block";
    } catch {
      return "Your quiet focus sanctuary";
    }
  }

  function coverDraw(ctx, img, w, h, inset = 0) {
    const padX = Math.round(img.naturalWidth * inset);
    const padY = Math.round(img.naturalHeight * inset);
    const iw = Math.max(1, img.naturalWidth - padX * 2);
    const ih = Math.max(1, img.naturalHeight - padY * 2);
    const ir = iw / ih;
    const br = w / Math.max(1, h);
    let sw = iw, sh = ih, sx = padX, sy = padY;
    if (ir > br) {
      sw = Math.round(ih * br);
      sx = padX + Math.round((iw - sw) / 2);
    } else {
      sh = Math.round(iw / br);
      sy = padY + Math.round((ih - sh) * 0.25); // bias slightly upward toward faces/eyes
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }

  function buildBookmarkTriptych(arts, imgs, leftW, leftH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const gap = Math.max(14, Math.min(24, Math.round(leftW * 0.035)));
    const maxCardW = Math.min(168, Math.floor((leftW - 72 - gap * 2) / 3));
    const cardW = Math.max(108, maxCardW);
    const cardH = Math.min(Math.floor(leftH * 0.62), Math.round(cardW * 2.32));
    const totalW = cardW * 3 + gap * 2;
    const startX = Math.round((leftW - totalW) / 2);
    const baseTop = Math.max(66, Math.round((leftH - cardH - 72) / 2));
    const drops = [0, 26, 10]; // staggered hanging lengths like real suspended bookmarks

    const out = [];
    for (let i = 0; i < 3; i++) {
      const art = arts[i];
      const img = imgs[i];
      if (!img) continue;

      const hd = document.createElement("canvas");
      hd.width = Math.ceil(cardW * dpr);
      hd.height = Math.ceil(cardH * dpr);
      const hctx = hd.getContext("2d");
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      coverDraw(hctx, img, cardW, cardH, art.inset || 0);

      const ascii = cutscene.bakeAsciiFromSource(hd, cardW, cardH, { cellH: 7.2, edgeThreshold: 145 });

      // Tile grid for ordered Bayer pixel-tile dissolve
      const tCols = 16;
      const tRows = Math.max(24, Math.round((cardH / cardW) * tCols));
      const tiles = [];
      for (let ty = 0; ty < tRows; ty++) {
        for (let tx = 0; tx < tCols; tx++) {
          const bayer = BAYER[(ty & 3) * 4 + (tx & 3)] / 16;
          const vert = ty / tRows;
          // Organic mix of top-down drift + Bayer checkerboard pixel bloom
          const thresh = vert * 0.58 + bayer * 0.42;
          tiles.push({ tx, ty, thresh });
        }
      }

      out.push({
        art,
        hdCanvas: hd,
        asciiCanvas: ascii,
        w: cardW,
        h: cardH,
        x: startX + i * (cardW + gap),
        y: baseTop + drops[i],
        cordY: Math.max(24, baseTop - 36),
        phase: i * 1.4,
        tCols,
        tRows,
        tiles,
      });
    }
    return out;
  }

  // Draw a traditional hanging Japanese bookmark shape (subtle pointed/notched bottom)
  function bookmarkPath(c, x, y, w, h) {
    const r = 8;
    const notch = 12;
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h);
    c.lineTo(x + w / 2, y + h - notch);
    c.lineTo(x, y + h);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // Swaying pixel-art silk tassel hanging from each bookmark's bottom notch
  function drawPixelTassel(c, cx, topY, elapsed, phase, col1, col2) {
    const P = 3;
    const swing = Math.sin(elapsed * 1.45 + phase) * 3.2;
    // Short braided cord from notch
    c.fillStyle = "#e8c87a";
    for (let s = 0; s < 4; s++) {
      c.fillRect(Math.round(cx - 1 + (swing * s) / 8), Math.round(topY + s * P), P, P);
    }
    // Gold knot bead
    const kx = Math.round(cx + swing * 0.45);
    const ky = Math.round(topY + 4 * P);
    c.fillStyle = "#e8c87a";
    c.fillRect(kx - 4, ky, 9, 5);
    c.fillStyle = "#fff4d2";
    c.fillRect(kx - 2, ky + 1, 5, 2);

    // 4 swaying pixel silk strands
    const strands = [-4, -1, 2, 5];
    for (let i = 0; i < strands.length; i++) {
      const col = i % 2 === 0 ? col1 : col2;
      c.fillStyle = col;
      const len = i === 1 || i === 2 ? 9 : 7;
      for (let d = 0; d < len; d++) {
        const f = d / len;
        const sx = kx + strands[i] + Math.round(swing * f * 1.6);
        c.fillRect(sx, ky + 5 + d * P, 2, P);
      }
    }
  }

  function drawSeamVine(elapsed, w, h) {
    if (!sCtx || !w || !h) return;
    sCtx.clearRect(0, 0, w, h);
    const P = 3;
    const accent = activeTheme.accent;
    const accent2 = activeTheme.accent2;
    // Hairline wooden shoji frame line
    sCtx.fillStyle = `${accent}26`;
    sCtx.fillRect(0, 0, 1, h);

    // Gentle pixel vine climbing down the shoji seam
    const steps = Math.min(110, Math.floor((h * 0.78) / 5));
    let vx = 6, vy = 22;
    for (let i = 0; i < steps; i++) {
      const a = Math.PI * 0.5 + Math.sin(i * 0.24 + elapsed * 0.85) * 0.34;
      vx += Math.cos(a) * 3.4;
      vy += Math.sin(a) * 5.2;
      vx = Math.max(3, Math.min(w - 10, vx));
      sCtx.fillStyle = `${accent}52`;
      sCtx.fillRect(Math.round(vx), Math.round(vy), P, P);
      if (i % 3 === 1) {
        sCtx.fillStyle = accent;
        sCtx.fillRect(Math.round(vx + (i % 2 === 0 ? P : -P)), Math.round(vy), P, P);
      }
      if (i % 11 === 5) {
        sCtx.fillStyle = accent2;
        sCtx.fillRect(Math.round(vx - P), Math.round(vy - P), P * 2, P * 2);
        sCtx.fillStyle = "#fff8ee";
        sCtx.fillRect(Math.round(vx), Math.round(vy), P, P);
      }
    }
  }

  function sizeCanvases() {
    if (!leftCanvas || !lCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lr = leftCanvas.parentElement.getBoundingClientRect();
    const lw = Math.max(280, Math.round(lr.width));
    const lh = Math.max(280, Math.round(lr.height));
    leftCanvas.width = Math.round(lw * dpr);
    leftCanvas.height = Math.round(lh * dpr);
    lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (seamCanvas && sCtx) {
      const sr = seamCanvas.getBoundingClientRect();
      const sw = Math.max(24, Math.round(sr.width));
      const sh = Math.max(200, Math.round(sr.height));
      seamCanvas.width = Math.round(sw * dpr);
      seamCanvas.height = Math.round(sh * dpr);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (!particles.length) {
      for (let i = 0; i < 24; i++) {
        particles.push({
          x: Math.random() * lw,
          y: Math.random() * lh,
          vx: 0.2 + Math.random() * 0.4,
          vy: 0.3 + Math.random() * 0.45,
          alpha: 0.28 + Math.random() * 0.42,
          seed: Math.random() * 6.28,
        });
      }
    }
  }

  function renderFrame(now) {
    if (!active || !lCtx) { rafId = null; return; }
    rafId = requestAnimationFrame(renderFrame);

    const dt = lastNow ? Math.min(50, Math.max(8, now - lastNow)) : 16.7;
    lastNow = now;
    const elapsed = (now - startTime) / 1000;

    const diff = targetPct - displayPct;
    if (Math.abs(diff) < 0.08) displayPct = targetPct;
    else displayPct += diff * Math.min(1, dt * 0.01);

    const lr = leftCanvas.parentElement.getBoundingClientRect();
    const lw = Math.round(lr.width), lh = Math.round(lr.height);

    // Mode-tinted shoji panel background
    lCtx.fillStyle = activeTheme.bg;
    lCtx.fillRect(0, 0, lw, lh);

    // Soft ambient radial tint matching the last active Shiori mode
    const a1 = activeTheme.accent;
    const a2 = activeTheme.accent2;
    const bgGrad = lCtx.createRadialGradient(lw * 0.5, lh * 0.45, 30, lw * 0.5, lh * 0.45, Math.max(lw, lh) * 0.74);
    bgGrad.addColorStop(0, `${a1}26`);
    bgGrad.addColorStop(0.55, `${a2}12`);
    bgGrad.addColorStop(1, "rgba(0,0,0,0)");
    lCtx.fillStyle = bgGrad;
    lCtx.fillRect(0, 0, lw, lh);

    // Drifting pixel petals & faint kanji behind the bookmarks
    const step = dt / 24;
    lCtx.imageSmoothingEnabled = false;
    lCtx.font = `500 10px "Cascadia Code", Consolas, monospace`;
    lCtx.textAlign = "center";
    lCtx.textBaseline = "middle";
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += (p.vx + Math.sin(elapsed * 0.8 + p.seed) * 0.3) * step;
      p.y += p.vy * step;
      if (p.y > lh + 14 || p.x > lw + 14) { p.x = Math.random() * lw; p.y = -12; }
      lCtx.globalAlpha = p.alpha * 0.65;
      if (i % 4 === 0) {
        lCtx.fillStyle = i % 8 === 0 ? a1 : a2;
        lCtx.fillText(KANA[i % KANA.length], Math.round(p.x), Math.round(p.y));
      } else if (petalSprite) {
        lCtx.drawImage(petalSprite, Math.round(p.x), Math.round(p.y));
      }
    }
    lCtx.globalAlpha = 1;

    // Top wooden hanging bar + 3 cascading bookmarks
    if (bookmarks.length) {
      const liftY = parting ? -28 : 0;
      const barY = bookmarks[0].cordY + liftY;
      const barX0 = bookmarks[0].x - 16;
      const barX1 = bookmarks[bookmarks.length - 1].x + bookmarks[bookmarks.length - 1].w + 16;

      // Subtle hanging rod tinted to the active mode
      lCtx.fillStyle = `${a1}48`;
      lCtx.fillRect(barX0, barY, barX1 - barX0, 2);
      lCtx.fillStyle = `${a2}88`;
      lCtx.fillRect(barX0 - 3, barY - 2, 5, 6);
      lCtx.fillRect(barX1 - 2, barY - 2, 5, 6);

      for (let idx = 0; idx < bookmarks.length; idx++) {
        const bm = bookmarks[idx];
        // Staggered entrance drop + gentle breathing float
        const enterF = Math.min(1, Math.max(0, (elapsed - idx * 0.1) / 0.38));
        const ease = 1 - Math.pow(1 - enterF, 3);
        const floatY = Math.sin(elapsed * 0.95 + bm.phase) * 2.4;
        const bx = bm.x;
        const by = Math.round(bm.y + (1 - ease) * -18 + floatY + liftY);

        // Cascading Bayer pixel-tile dissolve (bookmark 1 -> 2 -> 3)
        // Maps displayPct 12..88 across the 3 staggered bookmarks!
        const startP = 12 + idx * 14;
        const endP = startP + 46;
        const morph = Math.max(0, Math.min(1, (displayPct - startP) / (endP - startP)));

        // Hanging silk thread from rod to bookmark hole
        lCtx.fillStyle = `${a1}72`;
        lCtx.fillRect(Math.round(bx + bm.w / 2), barY + 2, 1, Math.max(0, by + 10 - (barY + 2)));

        // Bookmark shadow
        lCtx.save();
        lCtx.globalAlpha = ease * 0.45;
        bookmarkPath(lCtx, bx + 4, by + 6, bm.w, bm.h);
        lCtx.fillStyle = "#060509";
        lCtx.fill();
        lCtx.restore();

        // Bookmark body (HD -> Bayer pixel-tile dissolve -> colored ASCII!)
        lCtx.save();
        lCtx.globalAlpha = ease;
        bookmarkPath(lCtx, bx, by, bm.w, bm.h);
        lCtx.clip();

        if (morph <= 0.001) {
          lCtx.drawImage(bm.hdCanvas, bx, by, bm.w, bm.h);
        } else if (morph >= 0.999) {
          lCtx.drawImage(bm.asciiCanvas, bx, by, bm.w, bm.h);
        } else {
          // Base HD image
          lCtx.drawImage(bm.hdCanvas, bx, by, bm.w, bm.h);
          // Reveal colored ASCII in crisp Bayer pixel tiles!
          const tw = bm.w / bm.tCols;
          const th = bm.h / bm.tRows;
          const dprX = bm.asciiCanvas.width / bm.w;
          const dprY = bm.asciiCanvas.height / bm.h;
          for (let k = 0; k < bm.tiles.length; k++) {
            const tile = bm.tiles[k];
            if (morph >= tile.thresh) {
              const rx = tile.tx * tw;
              const ry = tile.ty * th;
              lCtx.drawImage(
                bm.asciiCanvas,
                rx * dprX, ry * dprY, tw * dprX, th * dprY,
                bx + rx, by + ry, tw + 0.6, th + 0.6
              );
              // Brief soft pixel-glint right as a tile crystallizes into ASCII
              if (morph - tile.thresh < 0.065) {
                lCtx.fillStyle = k % 2 === 0 ? `${a1}2e` : `${a2}2e`;
                lCtx.fillRect(Math.round(bx + rx), Math.round(by + ry), Math.ceil(tw), Math.ceil(th));
              }
            }
          }
        }
        lCtx.restore();

        // Delicate mode-tinted bookmark outline + top eyelet hole
        lCtx.save();
        lCtx.globalAlpha = ease;
        bookmarkPath(lCtx, bx + 0.5, by + 0.5, bm.w - 1, bm.h - 1);
        lCtx.strokeStyle = morph > 0.5 ? `${a1}96` : `${a1}40`;
        lCtx.lineWidth = 1.25;
        lCtx.stroke();

        // Top eyelet ring
        lCtx.fillStyle = activeTheme.bg;
        lCtx.beginPath();
        lCtx.arc(bx + bm.w / 2, by + 11, 3.2, 0, Math.PI * 2);
        lCtx.fill();
        lCtx.strokeStyle = a1;
        lCtx.lineWidth = 1.2;
        lCtx.stroke();

        // Swaying pixel silk tassel hanging from bottom notch in active mode palette!
        drawPixelTassel(lCtx, bx + bm.w / 2, by + bm.h - 12, elapsed, bm.phase, idx % 2 === 0 ? a1 : a2, idx % 2 === 0 ? a2 : a1);
        lCtx.restore();
      }
    }

    // Animate climbing pixel seam vine on the right shoji door
    if (seamCanvas) {
      const sr = seamCanvas.getBoundingClientRect();
      drawSeamVine(elapsed, Math.round(sr.width), Math.round(sr.height));
    }

    // Update thin hairline progress bar on the right page
    const fill = $("boot-page-fill");
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round(displayPct)))}%`;

    // Part the twin shoji doors after a serene linger beat once preloaded & crystallized!
    if (bootReady && displayPct >= 98.5 && !parting) {
      if (!readyAt) readyAt = now;
      if (now - readyAt > 1250) partDoors();
    }
  }

  function partDoors() {
    if (!active || parting) return;
    parting = true;
    overlay.classList.add("is-parting");
    const cb = onDoneCb;
    onDoneCb = null;
    partTimer = setTimeout(() => {
      partTimer = null;
      close();
      cb?.();
    }, 560);
  }

  function close() {
    if (!active) return;
    active = false;
    parting = false;
    runSeq += 1;
    if (paceTimer) { clearInterval(paceTimer); paceTimer = null; }
    if (partTimer) { clearTimeout(partTimer); partTimer = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    // Release GPU-backed boot canvases & offscreen portrait/ASCII bitmaps once doors close
    for (const bm of bookmarks) {
      if (bm.hdCanvas) { bm.hdCanvas.width = 1; bm.hdCanvas.height = 1; }
      if (bm.asciiCanvas) { bm.asciiCanvas.width = 1; bm.asciiCanvas.height = 1; }
    }
    bookmarks = [];
    if (leftCanvas) { leftCanvas.width = 1; leftCanvas.height = 1; }
    if (seamCanvas) { seamCanvas.width = 1; seamCanvas.height = 1; }
    overlay.classList.add("hidden");
    overlay.classList.remove("is-parting");
    window.ShioriCreative?.setPaused?.(false);
  }

  async function run({ tasks = [], onDone = null } = {}) {
    if (!overlay || !leftCanvas || !cutscene) { onDone?.(); return; }
    const seq = ++runSeq;
    if (paceTimer) { clearInterval(paceTimer); paceTimer = null; }
    if (partTimer) { clearTimeout(partTimer); partTimer = null; }

    // Sync the splash palette with the last active Shiori mode (Gilded Wreath, Miku Melody, etc.)
    activeTheme = resolveActiveSceneTheme();

    // Rotate starting trio across all 6 anime artworks on each launch
    let startIdx = Number(localStorage.getItem("shiori.bootArtIdx"));
    if (!Number.isFinite(startIdx)) startIdx = 0;
    localStorage.setItem("shiori.bootArtIdx", String((startIdx + 1) % cutscene.artworks.length));

    const trioArts = [0, 1, 2].map((o) => cutscene.artworks[(startIdx + o) % cutscene.artworks.length]);
    overlay.style.setProperty("--boot-accent", activeTheme.accent);
    overlay.style.setProperty("--boot-accent2", activeTheme.accent2);
    overlay.style.setProperty("--boot-bg", activeTheme.bg);
    overlay.style.setProperty("--boot-font", activeTheme.fontDisplay);

    // Populate right-hand editorial Japanese book page
    const greet = greetingForHour(new Date().getHours());
    $("boot-greeting").textContent = activeTheme.title ? `${greet} · ${activeTheme.title}` : greet;
    $("boot-whisper").textContent = buildStatsWhisper();
    $("boot-page-status").textContent = "Opening your sanctuary…";
    $("boot-trio-credits").textContent = trioArts.map((a) => a.title).join(" · ");

    active = true;
    parting = false;
    bootReady = false;
    targetPct = 10;
    displayPct = 0;
    readyAt = 0;
    onDoneCb = onDone;
    startTime = performance.now();
    lastNow = 0;
    bookmarks = [];

    overlay.classList.remove("hidden", "is-parting");
    window.ShioriCreative?.setPaused?.(true);
    sizeCanvases();
    petalSprite = cutscene.bakeTinySprite(PETAL_MAT, { 1: activeTheme.accent, 2: activeTheme.accent2 }, 2);

    if (!rafId) rafId = requestAnimationFrame(renderFrame);

    // Load & bake the 3 bookmark portraits in parallel with real app preload tasks
    const bakeTrio = Promise.all(trioArts.map((a) => cutscene.loadImg(a.src).catch(() => null))).then((imgs) => {
      if (!active || seq !== runSeq) return;
      const lr = leftCanvas.parentElement.getBoundingClientRect();
      bookmarks = buildBookmarkTriptych(trioArts, imgs, Math.round(lr.width), Math.round(lr.height));
    });

    const totalTasks = Math.max(1, tasks.length + 1);
    let completed = 0;
    const minChoreo = new Promise((r) => { setTimeout(r, 2800); });

    paceTimer = setInterval(() => {
      if (!active || seq !== runSeq) { clearInterval(paceTimer); paceTimer = null; return; }
      const elapsedMs = performance.now() - startTime;
      const timePct = Math.min(93, 10 + (elapsedMs / 2700) * 83);
      const taskPct = 15 + (completed / totalTasks) * 82;
      targetPct = Math.max(targetPct, Math.min(96, Math.min(timePct, taskPct + 25)));
    }, 55);

    const allTasks = [
      bakeTrio.finally(() => { completed += 1; }),
      ...tasks.map((t) =>
        Promise.race([
          Promise.resolve().then(() => t.run()),
          new Promise((r) => { setTimeout(r, 3000); }),
        ])
          .catch(() => {})
          .finally(() => {
            if (!active || seq !== runSeq) return;
            completed += 1;
            if (t.label && !bootReady) $("boot-page-status").textContent = t.label;
          })
      ),
    ];

    Promise.all([Promise.all(allTasks), minChoreo]).then(() => {
      if (seq !== runSeq) return;
      if (paceTimer) { clearInterval(paceTimer); paceTimer = null; }
      if (!active) return;
      $("boot-page-status").textContent = "Sanctuary ready";
      targetPct = 100;
      bootReady = true;
    });
  }

  overlay?.addEventListener("click", () => { if (active) partDoors(); });
  window.addEventListener("resize", () => { if (active) sizeCanvases(); }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.key === "Escape" || e.code === "Space" || e.key === "Enter") {
      e.preventDefault();
      e.stopImmediatePropagation();
      partDoors();
    }
  }, true);

  // Synchronously pre-apply active mode palette (or hide if splash is disabled)
  // before Electron's first paint so the Sanctuary never flashes behind the doors!
  if (overlay) {
    const splashEnabled = storage?.getPrefs?.()?.bootSplash !== false;
    if (!splashEnabled) {
      overlay.classList.add("hidden");
    } else {
      activeTheme = resolveActiveSceneTheme();
      overlay.style.setProperty("--boot-accent", activeTheme.accent);
      overlay.style.setProperty("--boot-accent2", activeTheme.accent2);
      overlay.style.setProperty("--boot-bg", activeTheme.bg);
      overlay.style.setProperty("--boot-font", activeTheme.fontDisplay);
      const greet = greetingForHour(new Date().getHours());
      if ($("boot-greeting")) $("boot-greeting").textContent = activeTheme.title ? `${greet} · ${activeTheme.title}` : greet;
      if ($("boot-whisper")) $("boot-whisper").textContent = buildStatsWhisper();
      if (lCtx && leftCanvas) {
        sizeCanvases();
        const lr = leftCanvas.parentElement.getBoundingClientRect();
        lCtx.fillStyle = activeTheme.bg;
        lCtx.fillRect(0, 0, Math.round(lr.width), Math.round(lr.height));
      }
    }
  }

  return {
    run,
    close,
    isOpen: () => active,
  };
})();

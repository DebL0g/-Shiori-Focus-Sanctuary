// Shiori High-Render Colored ASCII Anime Update Cutscene
// Renders Sobel edge-aware, full-RGB colored ASCII portraits from Shiori's
// cutscene gallery with cascading katakana rain materialization, living
// phosphor shimmer, and a golden scanline ASCII -> Full-HD reveal morph.
window.ShioriCutscene = (() => {
  const { $, toast, native } = window.Shiori;

  const ARTWORKS = [
    { src: "assets/cutscene/pahoejoe-glasses.jpg", title: "Midnight Lenses", credit: "@pahoejoe", accent: "#a8cde4", accent2: "#e8b4c4" },
    { src: "assets/cutscene/cyan-singer.jpg", title: "Quiet Resonance", credit: "Resonance", accent: "#8cc8c8", accent2: "#b4bce6" },
    { src: "assets/cutscene/ink-hair.jpg", title: "Ink & Cream", credit: "Sumi Breeze", accent: "#e8cfa0", accent2: "#df9eb2" },
    { src: "assets/cutscene/daisies-eyes.jpg", title: "Daisy Ribbon", credit: "@8lensrc", accent: "#98cfc8", accent2: "#ebd094" },
    { src: "assets/cutscene/white-lilies.jpg", title: "Halo & Lilies", credit: "Sanctuary Lily", accent: "#96ccc8", accent2: "#ece0cc", inset: 0.16 },
    { src: "assets/cutscene/plum-snow.jpg", title: "Plum Blossom in Snow", credit: "Winter Plum", accent: "#e49aa8", accent2: "#cddaf0" },
  ];

  const FLAVOR_LINES = [
    "Folding fresh shoji panels…",
    "Tuning the rain & wind chimes…",
    "Steeping sencha for the new release…",
    "Brushing dust off the study desk…",
    "Arranging quiet bookmarks…",
    "Sealing the sanctuary scroll…",
  ];

  // Delicate, calm glyph ramp (softer than harsh dense hacker symbols)
  const RAMP = "  .·:∘;=+*#";
  const KANA = "栞桜静光花詩霧月風雪";

  // Tiny baked pixel sakura petal & blossom sprites for calm Shiori atmosphere
  const PETAL_MAT = ["..11...", ".1221..", "12221..", ".121...", "..1...."];
  const SPARK_MAT = ["..2..", ".212.", "21312", ".212.", "..2.."];
  function bakeTinySprite(mat, pal, px) {
    const off = document.createElement("canvas");
    off.width = mat[0].length * px;
    off.height = mat.length * px;
    const c = off.getContext("2d");
    for (let r = 0; r < mat.length; r++) {
      for (let k = 0; k < mat[r].length; k++) {
        const ch = mat[r][k];
        if (ch !== "." && pal[ch]) {
          c.fillStyle = pal[ch];
          c.fillRect(k * px, r * px, px, px);
        }
      }
    }
    return off;
  }

  const overlay = $("cutscene-overlay");
  const canvas = $("cutscene-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  let active = false;
  let previewMode = false;
  let rafId = null;
  let artIdx = 0;
  let startTime = 0;
  let lastNow = 0;
  let flavorIdx = 0;
  let lastFlavorSwap = 0;

  // Progress state (0..100, smoothly interpolated for visual polish)
  let targetPct = 0;
  let displayPct = 0;
  let stage = "connecting"; // connecting | downloading | verifying | installing | ready | error
  let modeLabel = "HOT PATCH";
  let versionFrom = "";
  let versionTo = "";
  let metricsText = "Connecting to GitHub Releases…";
  let errorText = "";
  let readyAt = 0;
  let finishCallback = null;
  let finishedTriggered = false;
  let previewTimer = null;

  // Baked high-render ASCII surface for current artwork
  let baked = null; // { img, asciiCanvas, w, h, cols, rows, cellW, cellH, colOffsets, sparks, art }
  const particles = [];

  function fmtBytes(b) {
    if (!b || b <= 0) return "0 KB";
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function loadImg(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  // Gentle warm color balance (cozy washi ink feel instead of harsh neon)
  function enhanceRgb(r, g, b, lumNorm) {
    const avg = (r + g + b) / 3;
    const satBoost = 1.06;
    let nr = avg + (r - avg) * satBoost;
    let ng = avg + (g - avg) * satBoost;
    let nb = avg + (b - avg) * satBoost;
    // Soft warm paper tint in highlights
    const lift = 1.02 + (1 - lumNorm) * 0.14;
    nr = Math.min(248, Math.max(30, Math.round(nr * lift + 4)));
    ng = Math.min(244, Math.max(28, Math.round(ng * lift + 2)));
    nb = Math.min(240, Math.max(32, Math.round(nb * lift)));
    return `rgb(${nr},${ng},${nb})`;
  }

  // Bake high-density Sobel edge-aware colored ASCII portrait into an offscreen HiDPI canvas
  function bakeAscii(img, art, viewW, viewH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Reserve clean headroom at bottom for the terminal HUD
    const maxW = Math.min(980, Math.floor(viewW * 0.86));
    const maxH = Math.min(540, Math.floor((viewH - 185) * 0.94));
    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let drawW = maxW;
    let drawH = Math.round(drawW / imgRatio);
    if (drawH > maxH) {
      drawH = maxH;
      drawW = Math.round(drawH * imgRatio);
    }
    drawW = Math.max(320, drawW);
    drawH = Math.max(220, drawH);

    // High-density monospace cells (~7.5-9px tall => 150-220 cols x 55-75 rows!)
    const cellH = drawH > 420 ? 8 : 7.5;
    const fontStr = `600 ${cellH}px "Cascadia Code", Consolas, "Courier New", monospace`;

    const probe = document.createElement("canvas").getContext("2d");
    probe.font = fontStr;
    const cellW = Math.max(4.4, probe.measureText("M").width * 0.96);

    const cols = Math.min(220, Math.max(72, Math.floor(drawW / cellW)));
    const rows = Math.min(92, Math.max(34, Math.floor(drawH / cellH)));
    const finalW = Math.round(cols * cellW);
    const finalH = Math.round(rows * cellH);

    // Sample image pixels at exact character-cell grid
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, 0, 0, cols, rows);
    const pix = sctx.getImageData(0, 0, cols, rows).data;

    // Luminance array + auto-contrast percentiles
    const lum = new Float32Array(cols * rows);
    const hist = new Uint32Array(256);
    for (let i = 0; i < cols * rows; i++) {
      const p = i * 4;
      const v = 0.299 * pix[p] + 0.587 * pix[p + 1] + 0.114 * pix[p + 2];
      lum[i] = v;
      hist[Math.min(255, v | 0)]++;
    }
    // Stretch contrast gently (3rd -> 98th percentile) so faces & lineart have rich range
    let acc = 0, lo = 0, hi = 255;
    const total = cols * rows;
    for (let b = 0; b < 256; b++) { acc += hist[b]; if (acc >= total * 0.03) { lo = b; break; } }
    acc = 0;
    for (let b = 255; b >= 0; b--) { acc += hist[b]; if (acc >= total * 0.02) { hi = b; break; } }
    const span = Math.max(40, hi - lo);

    // Render soft ink-colored ASCII onto crisp HiDPI offscreen canvas
    const off = document.createElement("canvas");
    off.width = Math.ceil(finalW * dpr);
    off.height = Math.ceil(finalH * dpr);
    const octx = off.getContext("2d");
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = "#121018";
    octx.fillRect(0, 0, finalW, finalH);

    // Dreamy under-painting wash so the artwork reads gently beneath the ASCII veil
    octx.save();
    octx.globalAlpha = 0.36;
    octx.filter = "blur(3px) saturate(1.05)";
    octx.drawImage(img, 0, 0, finalW, finalH);
    octx.restore();

    octx.font = fontStr;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.globalAlpha = 0.88;

    const highlights = [];
    const rampLen = RAMP.length - 1;

    for (let y = 0; y < rows; y++) {
      const py = y * cellH + cellH * 0.52;
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const p = idx * 4;
        const r = pix[p], g = pix[p + 1], b = pix[p + 2];
        const norm = Math.max(0, Math.min(1, (lum[idx] - lo) / span));

        // Gentle Sobel edge detector for clean anime contours (higher threshold = calmer texture)
        let ch;
        let isEdge = false;
        if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
          const tl = lum[idx - cols - 1], tc = lum[idx - cols], tr = lum[idx - cols + 1];
          const ml = lum[idx - 1],                             mr = lum[idx + 1];
          const bl = lum[idx + cols - 1], bc = lum[idx + cols], br = lum[idx + cols + 1];
          const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
          const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
          const mag = Math.hypot(gx, gy);
          if (mag > 150) {
            isEdge = true;
            const ang = (Math.atan2(gy, gx) * 180 / Math.PI + 180) % 180;
            if (ang < 22.5 || ang >= 157.5) ch = "|";
            else if (ang < 67.5) ch = "/";
            else if (ang < 112.5) ch = "-";
            else ch = "\\";
          }
        }

        if (!isEdge) {
          if (norm < 0.06) continue;
          ch = RAMP[Math.min(rampLen, Math.max(1, Math.round(norm * rampLen)))];
        }

        octx.fillStyle = enhanceRgb(r, g, b, norm);
        const px = x * cellW + cellW * 0.5;
        octx.fillText(ch, px, py);

        if ((norm > 0.78 || isEdge) && ((x * 31 + y * 17) % 89 === 0)) {
          highlights.push({ x: px, y: py, color: enhanceRgb(r, g, b, 1), phase: (x * 0.3 + y * 0.5) });
        }
      }
    }
    octx.globalAlpha = 1;

    // Gentle staggered column drift delays
    const colOffsets = new Float32Array(cols);
    for (let x = 0; x < cols; x++) {
      const centerDist = Math.abs(x / cols - 0.5) * 2;
      colOffsets[x] = centerDist * 0.35 + ((Math.sin(x * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.45;
    }

    const petalSprite = bakeTinySprite(PETAL_MAT, { 1: art.accent2, 2: "#fff0f4" }, 2);
    const sparkSprite = bakeTinySprite(SPARK_MAT, { 1: art.accent, 2: "#f6ecd8", 3: "#ffffff" }, 2);
    return { img, asciiCanvas: off, w: finalW, h: finalH, cols, rows, cellW, cellH, colOffsets, highlights, art, petalSprite, sparkSprite };
  }

  function resetParticles(w, h) {
    particles.length = 0;
    for (let i = 0; i < 42; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0.25 + Math.random() * 0.55,
        vy: 0.35 + Math.random() * 0.65,
        size: i % 3 === 0 ? 4 : 3,
        alpha: 0.35 + Math.random() * 0.5,
        seed: Math.random() * 6.28,
        kind: i % 4 === 0 ? "spark" : "petal",
      });
    }
  }

  let loadSeq = 0;
  async function loadArtwork(idx) {
    const seq = ++loadSeq;
    artIdx = (idx + ARTWORKS.length) % ARTWORKS.length;
    const art = ARTWORKS[artIdx];
    overlay.style.setProperty("--cs-accent", art.accent);
    overlay.style.setProperty("--cs-accent2", art.accent2);
    $("cutscene-art-label").textContent = `${art.title} · ${art.credit}`;
    try {
      const img = await loadImg(art.src);
      if (!active || seq !== loadSeq) return;
      baked = bakeAscii(img, art, window.innerWidth, window.innerHeight);
    } catch {}
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!particles.length) resetParticles(w, h);
    if (baked?.img) baked = bakeAscii(baked.img, baked.art, w, h);
  }

  function updateHud() {
    const pct = Math.max(0, Math.min(100, Math.round(displayPct)));
    const barSlots = 16;
    const filled = Math.round((pct / 100) * barSlots);
    const asciiBar = `${"●".repeat(filled)}${"·".repeat(barSlots - filled)}`;

    $("cutscene-ver-badge").textContent = versionTo ? `v${versionFrom} → v${versionTo}` : `v${versionFrom || "2.5.0"}`;
    $("cutscene-mode-pill").textContent = previewMode ? "Preview" : (modeLabel === "HOT PATCH" ? "Quick Patch" : "Upgrade");
    $("cutscene-bar-ascii").textContent = asciiBar;
    $("cutscene-pct").textContent = `${pct}%`;
    $("cutscene-bar-fill").style.width = `${pct}%`;

    const stageLabel =
      stage === "connecting" ? "Connecting"
      : stage === "downloading" ? "Downloading"
      : stage === "verifying" ? "Verifying"
      : stage === "installing" ? "Preparing"
      : stage === "ready" ? "Ready"
      : "Paused";
    $("cutscene-stage-tag").textContent = stageLabel;
    $("cutscene-metrics").textContent = errorText || metricsText;
    $("cutscene-flavor").textContent = stage === "ready"
      ? (previewMode ? "Preview complete — press Space or Next Artwork to explore" : `Welcome to v${versionTo}…`)
      : FLAVOR_LINES[flavorIdx % FLAVOR_LINES.length];

    $("cutscene-close-btn").classList.toggle("hidden", !previewMode && stage !== "error" && stage !== "ready");
    $("cutscene-stamp").classList.toggle("visible", stage === "ready" && displayPct >= 99);
  }

  function drawPixelCornerBlossom(c, x, y, col1, col2) {
    const P = 3;
    c.fillStyle = col1;
    c.fillRect(x - P, y - P * 2, P * 2, P);
    c.fillRect(x - P * 2, y - P, P, P * 2);
    c.fillRect(x + P, y - P, P, P * 2);
    c.fillRect(x - P, y + P, P * 2, P);
    c.fillStyle = col2;
    c.fillRect(x - P, y - P, P * 2, P * 2);
  }

  // Shared Sobel colored-ASCII baker for any pre-cropped source canvas/image
  function bakeAsciiFromSource(srcCanvas, w, h, { cellH = 7.5, edgeThreshold = 148 } = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fontStr = `600 ${cellH}px "Cascadia Code", Consolas, "Courier New", monospace`;
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = fontStr;
    const cellW = Math.max(4.2, probe.measureText("M").width * 0.96);

    const cols = Math.min(180, Math.max(24, Math.floor(w / cellW)));
    const rows = Math.min(96, Math.max(24, Math.floor(h / cellH)));

    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(srcCanvas, 0, 0, cols, rows);
    const pix = sctx.getImageData(0, 0, cols, rows).data;

    const lum = new Float32Array(cols * rows);
    const hist = new Uint32Array(256);
    for (let i = 0; i < cols * rows; i++) {
      const p = i * 4;
      const v = 0.299 * pix[p] + 0.587 * pix[p + 1] + 0.114 * pix[p + 2];
      lum[i] = v;
      hist[Math.min(255, v | 0)]++;
    }
    let acc = 0, lo = 0, hi = 255;
    const total = cols * rows;
    for (let b = 0; b < 256; b++) { acc += hist[b]; if (acc >= total * 0.03) { lo = b; break; } }
    acc = 0;
    for (let b = 255; b >= 0; b--) { acc += hist[b]; if (acc >= total * 0.02) { hi = b; break; } }
    const span = Math.max(40, hi - lo);

    const off = document.createElement("canvas");
    off.width = Math.ceil(w * dpr);
    off.height = Math.ceil(h * dpr);
    const octx = off.getContext("2d");
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = "#121018";
    octx.fillRect(0, 0, w, h);

    octx.save();
    octx.globalAlpha = 0.34;
    octx.filter = "blur(2.5px) saturate(1.06)";
    octx.drawImage(srcCanvas, 0, 0, w, h);
    octx.restore();

    octx.font = fontStr;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.globalAlpha = 0.9;

    const cw = w / cols, chh = h / rows;
    const rampLen = RAMP.length - 1;
    for (let y = 0; y < rows; y++) {
      const py = y * chh + chh * 0.52;
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const p = idx * 4;
        const norm = Math.max(0, Math.min(1, (lum[idx] - lo) / span));
        let ch;
        let isEdge = false;
        if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
          const tl = lum[idx - cols - 1], tc = lum[idx - cols], tr = lum[idx - cols + 1];
          const ml = lum[idx - 1],                             mr = lum[idx + 1];
          const bl = lum[idx + cols - 1], bc = lum[idx + cols], br = lum[idx + cols + 1];
          const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
          const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
          if (Math.hypot(gx, gy) > edgeThreshold) {
            isEdge = true;
            const ang = (Math.atan2(gy, gx) * 180 / Math.PI + 180) % 180;
            ch = (ang < 22.5 || ang >= 157.5) ? "|" : ang < 67.5 ? "/" : ang < 112.5 ? "-" : "\\";
          }
        }
        if (!isEdge) {
          if (norm < 0.06) continue;
          ch = RAMP[Math.min(rampLen, Math.max(1, Math.round(norm * rampLen)))];
        }
        octx.fillStyle = enhanceRgb(pix[p], pix[p + 1], pix[p + 2], norm);
        octx.fillText(ch, x * cw + cw * 0.5, py);
      }
    }
    octx.globalAlpha = 1;
    return off;
  }

  function renderFrame(now) {
    if (!active || !ctx) { rafId = null; return; }
    rafId = requestAnimationFrame(renderFrame);

    const dt = lastNow ? Math.min(50, Math.max(8, now - lastNow)) : 16.7;
    lastNow = now;
    const elapsed = (now - startTime) / 1000;

    const diff = targetPct - displayPct;
    if (Math.abs(diff) < 0.06) displayPct = targetPct;
    else displayPct += diff * Math.min(1, dt * 0.0065);

    if (now - lastFlavorSwap > 2800) {
      lastFlavorSwap = now;
      flavorIdx = (flavorIdx + 1) % FLAVOR_LINES.length;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle = "#121018";
    ctx.fillRect(0, 0, w, h);

    if (baked) {
      const cx = Math.round((w - baked.w) / 2);
      const cy = Math.round((h - 148 - baked.h) / 2) + 12 + Math.sin(elapsed * 0.75) * 2.5;

      const grad = ctx.createRadialGradient(w / 2, cy + baked.h * 0.5, 40, w / 2, cy + baked.h * 0.5, Math.max(baked.w, baked.h) * 0.78);
      grad.addColorStop(0, `${baked.art.accent}22`);
      grad.addColorStop(0.55, `${baked.art.accent2}10`);
      grad.addColorStop(1, "rgba(18,16,24,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const pad = 10;
      const x0 = cx - pad, y0 = cy - pad, fw = baked.w + pad * 2, fh = baked.h + pad * 2;
      ctx.strokeStyle = "rgba(246, 232, 206, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, fw - 1, fh - 1);
      ctx.strokeStyle = `${baked.art.accent}44`;
      ctx.strokeRect(x0 - 4.5, y0 - 4.5, fw + 9, fh + 9);
      const sway = Math.round(Math.sin(elapsed * 1.1) * 1.5);
      drawPixelCornerBlossom(ctx, x0 - 4, y0 - 4 + sway, baked.art.accent2, "#fff5e6");
      drawPixelCornerBlossom(ctx, x0 + fw + 4, y0 + fh + 4 - sway, baked.art.accent, "#fff5e6");
      ctx.restore();

      const rainProgress = Math.min(1, Math.max(elapsed / 1.8, displayPct / 22));
      const revealFrac = Math.max(0, Math.min(1, (displayPct - 80) / 19));

      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, cy, baked.w, baked.h);
      ctx.clip();

      if (rainProgress < 0.999) {
        ctx.font = `500 ${Math.max(8, baked.cellH)}px "Cascadia Code", Consolas, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const dprScale = baked.asciiCanvas.width / baked.w;
        for (let c = 0; c < baked.cols; c++) {
          const localP = Math.max(0, Math.min(1, (rainProgress * 1.65) - baked.colOffsets[c]));
          if (localP <= 0) continue;
          const visH = Math.ceil(localP * baked.h);
          const sx = Math.floor(c * baked.cellW * dprScale);
          const sw = Math.ceil(baked.cellW * dprScale);
          const sh = Math.ceil(visH * dprScale);
          ctx.drawImage(baked.asciiCanvas, sx, 0, sw, sh, cx + c * baked.cellW, cy, baked.cellW + 0.5, visH);

          if (localP < 0.96 && (c % 3) === 0) {
            const headY = cy + visH;
            const kch = KANA[(c + Math.floor(elapsed * 8)) % KANA.length];
            ctx.globalAlpha = 0.72;
            ctx.fillStyle = c % 6 === 0 ? "#f6ecd8" : baked.art.accent2;
            ctx.fillText(kch, cx + c * baked.cellW + baked.cellW * 0.5, headY);
            ctx.globalAlpha = 1;
          }
        }
      } else {
        ctx.drawImage(baked.asciiCanvas, cx, cy, baked.w, baked.h);

        if (revealFrac < 0.95) {
          ctx.font = `500 ${Math.max(8, baked.cellH)}px "Cascadia Code", Consolas, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          for (let i = 0; i < baked.highlights.length; i++) {
            const hl = baked.highlights[i];
            const pulse = Math.sin(elapsed * 1.4 + hl.phase);
            if (pulse > 0.72) {
              ctx.globalAlpha = (pulse - 0.72) * 1.6 * (1 - revealFrac);
              ctx.fillStyle = "#fff6e5";
              ctx.fillText("·", cx + hl.x, cy + hl.y);
            }
          }
          ctx.globalAlpha = 1;
        }

        if (revealFrac > 0.001) {
          const beamY = cy + Math.round(baked.h * revealFrac);
          ctx.save();
          ctx.beginPath();
          ctx.rect(cx, cy, baked.w, Math.max(0, beamY - cy));
          ctx.clip();
          ctx.drawImage(baked.img, cx, cy, baked.w, baked.h);
          ctx.restore();

          if (revealFrac < 0.995) {
            const bGrad = ctx.createLinearGradient(0, beamY - 28, 0, beamY + 28);
            bGrad.addColorStop(0, "rgba(246, 232, 206, 0)");
            bGrad.addColorStop(0.45, `${baked.art.accent2}55`);
            bGrad.addColorStop(0.5, "rgba(255, 245, 224, 0.82)");
            bGrad.addColorStop(0.55, `${baked.art.accent}44`);
            bGrad.addColorStop(1, "rgba(246, 232, 206, 0)");
            ctx.fillStyle = bGrad;
            ctx.fillRect(cx, beamY - 28, baked.w, 56);
          }
        }
      }

      const vig = ctx.createRadialGradient(cx + baked.w / 2, cy + baked.h / 2, Math.min(baked.w, baked.h) * 0.4, cx + baked.w / 2, cy + baked.h / 2, Math.max(baked.w, baked.h) * 0.72);
      vig.addColorStop(0, "rgba(18,16,24,0)");
      vig.addColorStop(1, "rgba(18,16,24,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(cx, cy, baked.w, baked.h);
      ctx.restore();
    }

    const step = dt / 24;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += (p.vx * 0.7 + Math.sin(elapsed * 0.9 + p.seed) * 0.35) * step;
      p.y += p.vy * 0.65 * step;
      if (p.y > h + 16 || p.x > w + 16) {
        p.x = Math.random() * (w + 140) - 70;
        p.y = -14;
      }
      ctx.globalAlpha = p.alpha * 0.72;
      if (baked?.petalSprite && baked?.sparkSprite) {
        const sp = p.kind === "spark" ? baked.sparkSprite : baked.petalSprite;
        ctx.drawImage(sp, Math.round(p.x), Math.round(p.y));
      }
    }
    ctx.globalAlpha = 1;

    updateHud();
    if (!previewMode && stage === "ready" && displayPct >= 99.4 && !finishedTriggered) {
      if (!readyAt) readyAt = now;
      if (now - readyAt > 1250) {
        finishedTriggered = true;
        finishCallback?.();
      }
    }
  }

  function open({ preview = false, from = "2.5.2", to = "2.5.3", mode = "patch", onFinish = null } = {}) {
    if (!overlay || !canvas) return;
    if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
    active = true;
    previewMode = preview;
    stage = "connecting";
    modeLabel = mode === "patch" ? "HOT PATCH" : "INSTALLER";
    versionFrom = from;
    versionTo = to;
    targetPct = 6;
    displayPct = 0;
    metricsText = preview ? "Simulating high-render sanctuary update…" : "Connecting to GitHub Releases…";
    errorText = "";
    readyAt = 0;
    finishedTriggered = false;
    finishCallback = onFinish;
    startTime = performance.now();
    lastNow = 0;
    lastFlavorSwap = startTime;

    overlay.classList.remove("hidden");
    window.ShioriCreative?.setPaused?.(true);
    resizeCanvas();
    loadArtwork(artIdx);
    if (!rafId) rafId = requestAnimationFrame(renderFrame);

    if (preview) {
      let sim = 6;
      previewTimer = setInterval(() => {
        if (!active || !previewMode) { clearInterval(previewTimer); previewTimer = null; return; }
        sim = Math.min(100, sim + 3.2);
        targetPct = sim;
        if (sim < 16) {
          stage = "connecting";
          metricsText = "Connecting to Shiori Sanctuary Releases…";
        } else if (sim < 80) {
          stage = "downloading";
          const mb = (sim / 80 * 2.4).toFixed(2);
          metricsText = `Downloading shiori-patch.tar.gz · ${mb} MB / 2.40 MB · 4.2 MB/s`;
        } else if (sim < 92) {
          stage = "verifying";
          metricsText = "Verifying SHA-256 checksum seal…";
        } else if (sim < 100) {
          stage = "installing";
          metricsText = "Applying sanctuary patch…";
        } else {
          stage = "ready";
          metricsText = `Ready! v${from} → v${to} (Preview mode)`;
          clearInterval(previewTimer);
          previewTimer = null;
        }
      }, 170);
    }
  }

  function setProgress(p) {
    if (!active || previewMode) return;
    if (p.stage) stage = p.stage;
    if (p.mode) modeLabel = p.mode === "patch" ? "HOT PATCH" : "INSTALLER";
    if (typeof p.percent === "number") targetPct = Math.max(targetPct, p.percent);

    if (p.stage === "connecting") {
      metricsText = "Connecting to GitHub Releases…";
    } else if (p.stage === "downloading") {
      const rec = fmtBytes(p.receivedBytes);
      const tot = p.totalBytes ? ` / ${fmtBytes(p.totalBytes)}` : "";
      const spd = p.speedBps ? ` · ${fmtBytes(p.speedBps)}/s` : "";
      metricsText = `Downloading ${modeLabel === "HOT PATCH" ? "patch bundle" : "installer"} · ${rec}${tot}${spd}`;
    } else if (p.stage === "verifying") {
      metricsText = "Verifying SHA-256 integrity seal…";
    } else if (p.stage === "installing") {
      metricsText = modeLabel === "HOT PATCH" ? "Extracting & activating new sanctuary…" : "Preparing silent installer…";
    } else if (p.stage === "ready") {
      targetPct = 100;
      metricsText = modeLabel === "HOT PATCH" ? "Patch ready — reloading Shiori…" : "Launching silent upgrade…";
    } else if (p.stage === "error") {
      errorText = p.error || "Update failed — you can still download from GitHub Releases.";
      toast(errorText);
    }
  }

  function close() {
    if (!active) return;
    active = false;
    if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    overlay.classList.add("hidden");
    $("cutscene-stamp").classList.remove("visible");
    window.ShioriCreative?.setPaused?.(false);
    artIdx = (artIdx + 1) % ARTWORKS.length;
  }

  function nextArtwork() {
    if (!active) return;
    startTime = performance.now();
    loadArtwork(artIdx + 1);
  }

  $("cutscene-next-art")?.addEventListener("click", (e) => { e.stopPropagation(); nextArtwork(); });
  $("cutscene-close-btn")?.addEventListener("click", (e) => { e.stopPropagation(); close(); });
  window.addEventListener("resize", () => { if (active) resizeCanvas(); }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.code === "Space" || e.key === "ArrowRight") {
      e.preventDefault();
      e.stopImmediatePropagation();
      nextArtwork();
    } else if (e.key === "Escape" && (previewMode || stage === "error" || stage === "ready")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  }, true);

  native?.onUpdateProgress?.((p) => setProgress(p));

  return {
    open,
    close,
    setProgress,
    nextArtwork,
    isOpen: () => active,
    artworks: ARTWORKS,
    bakeAsciiFromSource,
    bakeTinySprite,
    loadImg,
  };
})();

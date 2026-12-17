// Shiori Overgrown Panel-Wrapping + Big Flowing Background Pixel-Art Engine
// Layer 1 (#creative-canvas, z-index 2): BIG 6px flowing pixel-art worlds sweeping across the BG
// Layer 2 (#pixel-overlay, z-index 12, pointer-events:none): LUSH, OVERGROWN pixel vines,
// tendrils, gas billows, bamboo, lanterns, icicles, koi, & Miku hologram notes wrapping
// directly around live `.shoji-panel` and `.bar-pill` borders (in both Normal & Zen Mode!).
window.ShioriCreative = (() => {
  const MODES = ["pixel", "flow", "nodes", "off"];
  const STORAGE_KEY = "shiori.creativeMode.v2";

  const SPRITES = {
    sakuraPetal: ["..11...", ".1221..", "12221..", ".121...", "..1...."],
    sakuraBloom: ["..11...", "112211.", "123321.", ".1221..", ".1..1.."],
    leaf: ["....11.", "..1121.", ".1221..", "121....", "1......"],
    toxicCloud: ["..111..", ".12221.", "1223221", "1222221", ".11111."],
    toxicWisp: ["..2....", ".212...", "..221..", "...12..", "..1...."],
    mintPetal: ["..33...", ".3443..", ".343...", "..3...."],
    note: ["...111.", "...1.1.", "...1...", ".111...", "1221...", ".11...."],
    sparkle: ["...2...", "..212..", "2113112", "..212..", "...2..."],
    goldfish: ["1...111..", "11.12221.", "121223221", "11.12221.", "1...111.."],
    ripple: ["..222..", ".2...2.", "2.....2", ".2...2.", "..222.."],
    apple: ["...3...", "..111..", ".12111.", ".11111.", "..111.."],
    higanbana: ["1..1..1", ".1.1.1.", "..121..", ".12221.", "...2..."],
    bubble: ["..111..", ".12..1.", "12....1", "1.....1", ".1...1.", "..111.."],
    snowflake: ["...1...", "1..1..1", ".1.2.1.", "1123211", ".1.2.1.", "1..1..1", "...1..."],
    moon: ["..221..", ".221...", "221....", ".221...", "..221.."],
    coin: [".222.", "23332", "23232", "23332", ".222."],
    lantern: ["..33...", ".1221..", "122221.", "122221.", ".1221..", "..33..."],
    wisp: ["..1....", ".121...", "12321..", ".121...", "..1...."],
  };

  const THEMES = {
    toxic: {
      motion: "rise",
      sprites: ["toxicCloud", "toxicWisp", "mintPetal"],
      pal: { 1: "#8d9c2b", 2: "#cde055", 3: "#68cfc5", 4: "#bdf5ee" },
      bgFlow: "toxicRiver",
      wrapStyle: "toxicOvergrown",
    },
    sakura: {
      motion: "flutter",
      sprites: ["sakuraBloom", "sakuraPetal", "leaf"],
      pal: { 1: "#f09db3", 2: "#ffd6e2", 3: "#f5d78e" },
      altPal: { 1: "#5ea878", 2: "#95d8a8", 3: "#e8f5e0" },
      bgFlow: "sakuraBough",
      wrapStyle: "overgrownVines",
    },
    camellia: {
      motion: "flutter",
      sprites: ["sakuraBloom", "leaf", "sakuraPetal"],
      pal: { 1: "#dce0c8", 2: "#ffffff", 3: "#e8d288" },
      altPal: { 1: "#5b7a50", 2: "#91b380", 3: "#e4ebd8" },
      bgFlow: "sakuraBough",
      wrapStyle: "overgrownVines",
    },
    melody: {
      motion: "float",
      sprites: ["note", "sparkle", "sakuraBloom"],
      pal: { 1: "#58d9cb", 2: "#f7ce7c", 3: "#fff5dc" },
      bgFlow: "mikuWave",
      wrapStyle: "mikuSynthRibbon",
    },
    bamboo: {
      motion: "flutter",
      sprites: ["leaf", "sparkle"],
      pal: { 1: "#5da674", 2: "#92d4a2", 3: "#e8f5d6" },
      bgFlow: "bambooEdges",
      wrapStyle: "bambooOvergrown",
    },
    higanbana: {
      motion: "rise",
      sprites: ["higanbana", "sakuraPetal", "sparkle"],
      pal: { 1: "#d94645", 2: "#f28d7b", 3: "#f4cb84" },
      bgFlow: "crimsonStream",
      wrapStyle: "crimsonOvergrown",
    },
    goldfish: {
      motion: "swim",
      sprites: ["goldfish", "ripple", "sparkle"],
      pal: { 1: "#e86e38", 2: "#f7aa56", 3: "#fff3d8" },
      bgFlow: "oceanSwell",
      wrapStyle: "koiOrbit",
    },
    apple: {
      motion: "flutter",
      sprites: ["apple", "leaf", "sparkle"],
      pal: { 1: "#db4b3e", 2: "#f5b58c", 3: "#89b86c" },
      altPal: { 1: "#c96e3c", 2: "#ebad5e", 3: "#f5dc98" },
      bgFlow: "sakuraBough",
      wrapStyle: "overgrownVines",
    },
    bubbles: {
      motion: "rise",
      sprites: ["bubble", "sparkle", "ripple"],
      pal: { 1: "#6aa6eb", 2: "#d8eeff", 3: "#f09ca8" },
      bgFlow: "oceanSwell",
      wrapStyle: "bubbleFroth",
    },
    fish: {
      motion: "swim",
      sprites: ["goldfish", "bubble", "ripple"],
      pal: { 1: "#3c8ee0", 2: "#8cc8f8", 3: "#eef7ff" },
      bgFlow: "oceanSwell",
      wrapStyle: "fishSchool",
    },
    filigree: {
      motion: "flutter",
      sprites: ["sakuraBloom", "coin", "sparkle"],
      pal: { 1: "#5fa8de", 2: "#e8c474", 3: "#fff2c6" },
      bgFlow: "mikuWave",
      wrapStyle: "goldFiligree",
    },
    snow: {
      motion: "snow",
      sprites: ["snowflake", "sparkle"],
      pal: { 1: "#b8caf7", 2: "#e6eeff", 3: "#ffffff" },
      bgFlow: "snowDrift",
      wrapStyle: "frostIcicles",
    },
    phantom: {
      motion: "rise",
      sprites: ["wisp", "sparkle", "toxicWisp"],
      pal: { 1: "#58c9c0", 2: "#eb8ba8", 3: "#e8fffd" },
      bgFlow: "phantomStream",
      wrapStyle: "phantomOrbit",
    },
    lantern: {
      motion: "float",
      sprites: ["lantern", "sparkle"],
      pal: { 1: "#d95b4e", 2: "#f5c26b", 3: "#fff2c6" },
      bgFlow: "lanternGarland",
      wrapStyle: "shrineRibbons",
    },
    starlight: {
      motion: "float",
      sprites: ["moon", "sparkle"],
      pal: { 1: "#b59ee0", 2: "#f0cf85", 3: "#fff6d8" },
      bgFlow: "mikuWave",
      wrapStyle: "constellationStitch",
    },
  };

  let bgCanvas = null;
  let bgCtx = null;
  let fgCanvas = null;
  let fgCtx = null;

  let mode = localStorage.getItem(STORAGE_KEY) || "pixel";
  if (!MODES.includes(mode)) mode = "pixel";

  let width = 0;
  let height = 0;
  let dpr = 1;
  let accentHex = "#c9d858";
  let accent2Hex = "#69d1c5";
  let pixelThemeKey = "toxic";
  let spriteCache = [];
  let cachedPanels = [];
  let cachedPills = [];
  let rafId = null;
  let lastFrameTime = 0;
  let paused = false;
  let zenBoost = false;
  let tick = 0;

  const pointer = { x: -999, y: -999, active: false };

  const MAX_COUNT = 56;
  const particles = Array.from({ length: MAX_COUNT }, (_, i) => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 1 + (i % 3) * 0.7,
    scale: i % 4 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
    alpha: 0.45 + (i % 4) * 0.14,
    spriteIdx: i % 3,
    seed: i * 0.87,
  }));

  function measurePanels() {
    const activeView = document.querySelector(".view.active");
    const panels = [];
    if (activeView) {
      activeView.querySelectorAll(".shoji-panel:not(.hidden)").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 120 && r.height > 100 && r.bottom > 0 && r.top < window.innerHeight) {
          panels.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
        }
      });
    }
    const pills = [];
    document.querySelectorAll(".bar-pill").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 80 && r.height > 20) {
        pills.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
      }
    });
    cachedPanels = panels;
    cachedPills = pills;
  }

  function bakeSprite(matrix, pal, pixelSize) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const off = document.createElement("canvas");
    off.width = cols * pixelSize;
    off.height = rows * pixelSize;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = matrix[r][c];
        if (ch !== "." && pal[ch]) {
          octx.fillStyle = pal[ch];
          octx.fillRect(c * pixelSize, r * pixelSize, pixelSize, pixelSize);
        }
      }
    }
    return off;
  }

  function rebuildSprites() {
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    spriteCache = theme.sprites.map((name) => {
      const mat = SPRITES[name] || SPRITES.sparkle;
      const pal = (name === "leaf" && theme.altPal) ? theme.altPal : theme.pal;
      return {
        s2: bakeSprite(mat, pal, 2),
        s3: bakeSprite(mat, pal, 3),
        s4: bakeSprite(mat, pal, 4),
      };
    });
  }

  function resetParticle(p, randomPos = true) {
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    p.spriteIdx = Math.floor(Math.random() * Math.max(1, spriteCache.length));
    if (theme.motion === "rise") {
      p.x = Math.random() * width;
      p.y = randomPos ? Math.random() * height : height + 28;
      p.vx = (Math.random() - 0.5) * 0.45;
      p.vy = -(0.5 + Math.random() * 0.8);
    } else if (theme.motion === "swim") {
      p.x = randomPos ? Math.random() * width : -36;
      p.y = 55 + Math.random() * Math.max(200, height - 110);
      p.vx = 0.6 + Math.random() * 0.75;
      p.vy = (Math.random() - 0.5) * 0.22;
    } else if (theme.motion === "snow") {
      p.x = Math.random() * width;
      p.y = randomPos ? Math.random() * height : -24;
      p.vx = (Math.random() - 0.5) * 0.4;
      p.vy = 0.45 + Math.random() * 0.55;
    } else if (theme.motion === "float") {
      p.x = Math.random() * width;
      p.y = randomPos ? Math.random() * height : height + 20;
      p.vx = (Math.random() - 0.5) * 0.35;
      p.vy = -(0.28 + Math.random() * 0.45);
    } else {
      p.x = randomPos ? Math.random() * width : Math.random() * (width + 200) - 100;
      p.y = randomPos ? Math.random() * height : -28;
      p.vx = 0.4 + Math.random() * 0.45;
      p.vy = 0.45 + Math.random() * 0.55;
    }
  }

  function resize() {
    if (!bgCanvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    [bgCanvas, fgCanvas].forEach((c) => {
      if (!c) return;
      c.width = Math.floor(width * dpr);
      c.height = Math.floor(height * dpr);
    });
    if (bgCtx) { bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0); bgCtx.imageSmoothingEnabled = false; }
    if (fgCtx) { fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0); fgCtx.imageSmoothingEnabled = false; }
    measurePanels();
    for (let i = 0; i < MAX_COUNT; i++) {
      if (particles[i].x === 0 && particles[i].y === 0) resetParticle(particles[i], true);
    }
  }

  function pxDot(ctx, x, y, px, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), px, px);
  }

  function pxCircle(ctx, cx, cy, r, px, color) {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.3) {
          ctx.fillRect(Math.round(cx + x * px), Math.round(cy + y * px), px, px);
        }
      }
    }
  }

  function pxBlossom(ctx, cx, cy, px, c1, c2, c3) {
    [[0, -2], [2, -1], [1, 2], [-1, 2], [-2, -1]].forEach(([ox, oy]) => {
      pxCircle(ctx, cx + ox * px, cy + oy * px, 1.35, px, c1);
      ctx.fillStyle = c2;
      ctx.fillRect(Math.round(cx + ox * px), Math.round(cy + oy * px), px, px);
    });
    ctx.fillStyle = c3;
    ctx.fillRect(Math.round(cx), Math.round(cy), px, px);
  }

  function perimeterPoint(r, u) {
    const perim = 2 * (r.width + r.height);
    let d = ((u % 1) + 1) % 1 * perim;
    if (d < r.width) return { x: r.left + d, y: r.top };
    d -= r.width;
    if (d < r.height) return { x: r.right, y: r.top + d };
    d -= r.height;
    if (d < r.width) return { x: r.right - d, y: r.bottom };
    d -= r.width;
    return { x: r.left, y: r.bottom - d };
  }

  // ========================================================================
  // LAYER 1: BIG 6PX FLOWING PIXEL-ART BACKGROUND (Always present!)
  // ========================================================================
  function drawBigBackgroundWorld(theme) {
    const px = 6;
    const t = tick * 0.035;
    bgCtx.save();
    bgCtx.imageSmoothingEnabled = false;

    if (theme.bgFlow === "toxicRiver" || theme.bgFlow === "phantomStream") {
      const cDeep = theme.bgFlow === "toxicRiver" ? "#4e5c18" : "#24595a";
      const cMid = theme.bgFlow === "toxicRiver" ? "#99ad32" : "#58c9c0";
      const cBright = theme.bgFlow === "toxicRiver" ? "#d5e862" : "#eb8ba8";
      for (let i = 0; i < 18; i++) {
        const frac = i / 17;
        const x = frac * (width + 120) - 60;
        const waveY = height * 0.8 - frac * height * 0.56 + Math.sin(t + i * 0.55) * 34;
        const rad = 3.6 + Math.sin(t * 0.8 + i) * 1.1 + (zenBoost ? 1.2 : 0);
        bgCtx.globalAlpha = zenBoost ? 0.44 : 0.34;
        pxCircle(bgCtx, x, waveY + 14, rad + 1.5, px, cDeep);
        bgCtx.globalAlpha = zenBoost ? 0.6 : 0.46;
        pxCircle(bgCtx, x + 8, waveY, rad, px, cMid);
        if (i % 2 === 0) {
          bgCtx.globalAlpha = 0.72;
          pxCircle(bgCtx, x - 6, waveY - 10, rad * 0.52, px, cBright);
        }
      }
    } else if (theme.bgFlow === "sakuraBough") {
      const pal = theme.pal;
      bgCtx.globalAlpha = zenBoost ? 0.74 : 0.56;
      const steps = Math.floor(width / 12);
      for (let i = 0; i < steps; i++) {
        const frac = i / steps;
        const bx = i * 12;
        const by = 46 + Math.sin(frac * 3.4 + t * 0.35) * 38 + frac * 55;
        const thick = frac < 0.35 ? 3 : frac < 0.7 ? 2 : 1;
        bgCtx.fillStyle = "#523a35";
        bgCtx.fillRect(Math.round(bx), Math.round(by), px * 2, px * thick);
        if (i % 7 === 2) pxBlossom(bgCtx, bx + 6, by - 6, px - 1, pal[1], pal[2], pal[3]);
      }
    } else if (theme.bgFlow === "bambooEdges") {
      const xs = [18, 48, width * 0.42, width - 54, width - 24];
      xs.forEach((bx, idx) => {
        bgCtx.globalAlpha = idx === 2 ? 0.28 : 0.56;
        const segs = 7, segH = height / segs;
        for (let s = 0; s < segs; s++) {
          const sx = bx + Math.sin(t + s * 0.4 + idx) * 5;
          const sy = s * segH;
          bgCtx.fillStyle = "#3a6e4c";
          bgCtx.fillRect(Math.round(sx), Math.round(sy), px * 2, segH - 4);
          bgCtx.fillStyle = "#6db884";
          bgCtx.fillRect(Math.round(sx), Math.round(sy), px, segH - 4);
          bgCtx.fillStyle = "#b0e6ba";
          bgCtx.fillRect(Math.round(sx - 2), Math.round(sy), px * 2 + 4, 4);
        }
      });
    } else if (theme.bgFlow === "oceanSwell") {
      [
        { yBase: height - 96, amp: 22, speed: 0.9, col: accentHex, alpha: 0.26 },
        { yBase: height - 58, amp: 18, speed: 1.25, col: accent2Hex, alpha: 0.34 },
        { yBase: height - 26, amp: 12, speed: 1.6, col: "#e8f5ff", alpha: 0.36 },
      ].forEach((L) => {
        bgCtx.globalAlpha = zenBoost ? L.alpha + 0.16 : L.alpha;
        bgCtx.fillStyle = L.col;
        for (let x = 0; x < width; x += px * 2) {
          const wy = L.yBase + Math.sin(x * 0.012 + t * L.speed) * L.amp;
          bgCtx.fillRect(x, Math.round(wy), px * 2, height - wy);
        }
      });
    } else if (theme.bgFlow === "crimsonStream") {
      for (let i = 0; i < 14; i++) {
        const x = (i / 13) * width;
        const y = height * 0.22 + (i / 13) * height * 0.62 + Math.sin(t + i * 0.6) * 28;
        bgCtx.globalAlpha = 0.48;
        pxBlossom(bgCtx, x, y, px - 1, "#d94645", "#f28d7b", "#f4cb84");
      }
    } else if (theme.bgFlow === "lanternGarland") {
      bgCtx.globalAlpha = 0.56;
      for (let i = 0; i < 9; i++) {
        const frac = (i + 0.5) / 9;
        const x = frac * width;
        const y = 36 + Math.sin(frac * Math.PI) * 44 + Math.sin(t + i) * 4;
        bgCtx.fillStyle = "#5a3d38";
        bgCtx.fillRect(Math.round(x + 8), 0, 3, Math.round(y));
        bgCtx.fillStyle = "#d95b4e";
        bgCtx.fillRect(Math.round(x), Math.round(y), px * 3, px * 4);
        bgCtx.fillStyle = "#f7c86d";
        bgCtx.fillRect(Math.round(x + 4), Math.round(y + 5), px * 2, px * 2);
      }
    } else if (theme.bgFlow === "snowDrift") {
      bgCtx.globalAlpha = 0.28;
      bgCtx.fillStyle = "#dce8ff";
      for (let x = 0; x < width; x += px * 2) {
        const wy = height - 48 + Math.sin(x * 0.008 + 0.5) * 24;
        bgCtx.fillRect(x, Math.round(wy), px * 2, height - wy);
      }
    } else {
      // Miku Melody / Filigree / Starlight dual holographic soundwave ribbons
      bgCtx.globalAlpha = zenBoost ? 0.52 : 0.36;
      for (let i = 0; i < 32; i++) {
        const frac = i / 31;
        const x = frac * width;
        const y1 = height * 0.42 + Math.sin(frac * 6.0 + t * 1.2) * 75;
        const y2 = height * 0.58 + Math.cos(frac * 5.0 - t * 1.1) * 65;
        bgCtx.fillStyle = accentHex;
        bgCtx.fillRect(Math.round(x), Math.round(y1), px * 2, px);
        bgCtx.fillStyle = accent2Hex;
        bgCtx.fillRect(Math.round(x), Math.round(y2), px * 2, px);
      }
    }
    bgCtx.restore();
  }

  // ========================================================================
  // LAYER 2: LUSH, OVERGROWN PANEL-WRAPPING PIXEL ART (Panels + Top Pills!)
  // ========================================================================
  function drawOvergrownVineTendril(x0, y0, len, angleBase, px, stemCol, leafCol, spBloom, phase) {
    const t = tick * 0.035;
    let cx = x0, cy = y0;
    for (let i = 0; i < len; i++) {
      const ang = angleBase + Math.sin(i * 0.32 + t + phase) * 0.55;
      cx += Math.cos(ang) * (px + 1);
      cy += Math.sin(ang) * (px + 1);
      pxDot(fgCtx, cx, cy, px, stemCol);
      if (i % 3 === 1) {
        pxDot(fgCtx, cx - Math.sin(ang) * px, cy + Math.cos(ang) * px, px, leafCol);
      }
      if (i % 7 === 4 && spBloom) {
        fgCtx.drawImage(spBloom, Math.round(cx - spBloom.width / 2), Math.round(cy - spBloom.height / 2));
      }
    }
  }

  function drawPanelWraps() {
    if (!fgCtx) return;
    fgCtx.clearRect(0, 0, width, height);
    if (mode === "off") return;

    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    const style = theme.wrapStyle;
    const px = 4;
    const t = tick * 0.04;
    const sp0 = spriteCache[0]?.s3;
    const sp0Big = spriteCache[0]?.s4 || sp0;
    const sp1 = spriteCache[1]?.s3 || sp0;
    const sp2 = spriteCache[2]?.s2 || sp1;

    fgCtx.save();
    fgCtx.imageSmoothingEnabled = false;

    // 1. Wrap lush tendrils along the top bar pills too!
    if (cachedPills.length > 0 && !zenBoost) {
      fgCtx.globalAlpha = 0.85;
      cachedPills.forEach((p, idx) => {
        if (style === "mikuSynthRibbon") {
          // Bouncing synth pixel blocks & notes dancing over top bar
          for (let i = 0; i < 6; i++) {
            const bx = p.left + 16 + i * ((p.width - 32) / 5);
            const bh = 2 + Math.round(Math.abs(Math.sin(t * 1.6 + i + idx)) * 3);
            fgCtx.fillStyle = i % 2 === 0 ? accentHex : accent2Hex;
            fgCtx.fillRect(Math.round(bx), Math.round(p.bottom - bh * 2), 4, bh * 2);
          }
        } else if (style === "overgrownVines" || style === "bambooOvergrown" || style === "crimsonOvergrown") {
          const leafC = style === "crimsonOvergrown" ? "#e35a52" : "#6db884";
          drawOvergrownVineTendril(p.left + 18, p.bottom, 10, 0.08, 3, "#4d3832", leafC, sp1, idx);
          if (sp0) fgCtx.drawImage(sp0, Math.round(p.right - 16), Math.round(p.bottom - 10));
        } else if (style === "toxicOvergrown") {
          pxCircle(fgCtx, p.left + 20, p.bottom + 2, 1.8, 3, "#a8bc36");
          pxCircle(fgCtx, p.right - 22, p.top - 1, 1.5, 3, "#d5e862");
        }
      });
    }

    // 2. Wrap OVERGROWN mode-unique art around every visible .shoji-panel!
    cachedPanels.forEach((r, idx) => {
      const phase = idx * 1.8;

      if (style === "overgrownVines") {
        // LUSH OVERGROWN VINES creeping across corners, curling inward along seams & hanging down!
        const stemCol = "#4f3832";
        const leafCol = theme.altPal ? theme.altPal[2] : "#7bc48a";
        fgCtx.globalAlpha = 0.94;

        // Top-right cascading vine draping into the card edge + hanging down right seam
        drawOvergrownVineTendril(r.right - 120, r.top - 2, 24, 0.06, px, stemCol, leafCol, sp0, phase);
        drawOvergrownVineTendril(r.right - 2, r.top + 4, 28, Math.PI * 0.52, px, stemCol, leafCol, sp0, phase + 1);
        // Curling tendril reaching slightly inward from right seam (like the user's sketch!)
        drawOvergrownVineTendril(r.right, r.top + r.height * 0.36, 15, Math.PI * 0.82, px, stemCol, leafCol, sp1, phase + 2);
        // Bottom-left climbing vine + inward curl
        drawOvergrownVineTendril(r.left, r.bottom - 12, 24, -Math.PI * 0.48, px, stemCol, leafCol, sp0, phase + 3);
        drawOvergrownVineTendril(r.left + 8, r.bottom, 18, -0.14, px, stemCol, leafCol, sp1, phase + 4);
        // Lush blossom clusters at corners
        if (sp0Big) {
          fgCtx.drawImage(sp0Big, Math.round(r.right - 24), Math.round(r.top - 14 + Math.sin(t + phase) * 2));
          fgCtx.drawImage(sp0Big, Math.round(r.left - 12), Math.round(r.bottom - 20 + Math.cos(t + phase) * 2));
        }
      } else if (style === "toxicOvergrown") {
        // Thick bubbling toxic-gold clouds billowing OVER the corners & creeping up both seams!
        fgCtx.globalAlpha = 0.88;
        for (let i = 0; i < 11; i++) {
          const gx = r.left + 14 + i * 24;
          const gy = r.top - 3 - Math.abs(Math.sin(t * 0.85 + i * 0.7 + phase)) * 12;
          pxCircle(fgCtx, gx, gy, 1.8 + (i % 3) * 0.5, px, i % 3 === 0 ? "#7a8c22" : i % 3 === 1 ? "#b6c93e" : "#dff06e");
        }
        for (let i = 0; i < 9; i++) {
          const gy = r.bottom - 14 - i * 26;
          const gx = r.right + Math.sin(t + i + phase) * 7;
          pxCircle(fgCtx, gx, gy, 2.0, px, i % 2 === 0 ? "#9eb032" : "#68cfc5");
        }
        if (sp0Big) {
          fgCtx.drawImage(sp0Big, Math.round(r.left - 14), Math.round(r.top - 16 + Math.sin(t) * 3));
          fgCtx.drawImage(sp0Big, Math.round(r.right - 16), Math.round(r.bottom - 16 - Math.sin(t) * 3));
        }
      } else if (style === "mikuSynthRibbon") {
        // UNIQUE MIKU MELODY STYLE: Holographic teal & gold pixel equalizer border + orbiting notes & diamonds!
        fgCtx.globalAlpha = 0.92;
        const bars = Math.floor((r.width - 40) / 14);
        for (let i = 0; i < bars; i++) {
          const bx = r.left + 20 + i * 14;
          const level = 1 + Math.round(Math.abs(Math.sin(t * 1.5 + i * 0.45 + phase)) * 4);
          fgCtx.fillStyle = i % 3 === 0 ? "#f7ce7c" : "#58d9cb";
          fgCtx.fillRect(Math.round(bx), Math.round(r.top - level * 3), 5, level * 3);
          fgCtx.fillRect(Math.round(bx), Math.round(r.bottom), 5, Math.max(2, (level - 1) * 2));
        }
        // Floating musical notes orbiting the panel perimeter!
        for (let k = 0; k < 4; k++) {
          const u = (tick * 0.0022 + k * 0.25 + idx * 0.3) % 1;
          const pt = perimeterPoint(r, u);
          const sp = k % 2 === 0 ? sp0Big : sp1;
          if (sp) fgCtx.drawImage(sp, Math.round(pt.x - sp.width / 2), Math.round(pt.y - sp.height / 2));
        }
      } else if (style === "bambooOvergrown") {
        // Lush double bamboo stalks climbing both panel seams with arching leaf sprays!
        fgCtx.globalAlpha = 0.92;
        [r.left - 4, r.right - 2].forEach((bx, side) => {
          const segs = 6;
          const span = Math.min(280, r.height * 0.65);
          const yStart = side === 0 ? r.top + 18 : r.bottom - span - 14;
          for (let s = 0; s < segs; s++) {
            const sy = yStart + (span / segs) * s;
            const sw = Math.round(Math.sin(t + s * 0.5 + side) * 2);
            fgCtx.fillStyle = "#356947";
            fgCtx.fillRect(Math.round(bx + sw), Math.round(sy), px + 3, span / segs - 3);
            fgCtx.fillStyle = "#6db884";
            fgCtx.fillRect(Math.round(bx + sw), Math.round(sy), px, span / segs - 3);
            fgCtx.fillStyle = "#baf0c4";
            fgCtx.fillRect(Math.round(bx + sw - 1), Math.round(sy), px + 5, 3);
            if (s % 2 === 1 && sp0) {
              fgCtx.drawImage(sp0, Math.round(bx + (side === 0 ? -16 : 6)), Math.round(sy + 4));
            }
          }
        });
      } else if (style === "koiOrbit" || style === "fishSchool") {
        // BIG detailed multi-pixel Koi / Sea Serpent swimming around the panel perimeter + Chomping Shark!
        fgCtx.globalAlpha = 0.95;
        const isKoi = style === "koiOrbit";
        const body1 = isKoi ? "#e86e38" : "#2d7ad6";
        const body2 = isKoi ? "#f7c268" : "#8fd0ff";
        const finC = isKoi ? "#fff3d8" : "#f08fa0";

        // Undulating multi-segment pixel Sea Serpent / Big Koi wrapping along the border!
        const baseU = (tick * 0.0022 + idx * 0.41) % 1;
        for (let seg = 11; seg >= 0; seg--) {
          const u = baseU - seg * 0.011;
          const pt = perimeterPoint(r, u);
          const wig = Math.sin(t * 2.2 + seg * 0.7) * 4;
          const rad = seg === 0 ? 2.6 : seg < 4 ? 2.2 : seg < 8 ? 1.7 : 1.1;
          const col = seg % 3 === 0 ? body2 : body1;
          pxCircle(fgCtx, pt.x + wig, pt.y + wig * 0.4, rad, px, col);
          if (seg === 0) {
            // Glowing eye & dorsal crest
            pxDot(fgCtx, pt.x + wig - 2, pt.y - 3, px, "#fffaf0");
            pxDot(fgCtx, pt.x + wig + 4, pt.y - 4, px, finC);
          } else if (seg % 3 === 1) {
            pxDot(fgCtx, pt.x + wig, pt.y - rad * px, px, finC);
          }
        }

        // Cheeky pixel Shark / Koi head CHOMPING on the bottom-right corner of the panel!
        const chomp = Math.abs(Math.sin(t * 1.4 + phase)) * 6;
        const sx = r.right - 8;
        const sy = r.bottom - 14;
        // Upper jaw
        pxCircle(fgCtx, sx + 4, sy - 6 - chomp * 0.4, 2.4, px, body1);
        pxDot(fgCtx, sx + 6, sy - 10 - chomp * 0.4, px, "#fffaf0"); // eye
        // Pixel teeth
        pxDot(fgCtx, sx - 6, sy - 2 - chomp * 0.3, px - 1, "#ffffff");
        pxDot(fgCtx, sx - 1, sy - 1 - chomp * 0.3, px - 1, "#ffffff");
        // Lower jaw
        pxCircle(fgCtx, sx + 4, sy + 6 + chomp * 0.5, 1.8, px, body2);
        pxDot(fgCtx, sx - 4, sy + 2 + chomp * 0.4, px - 1, "#ffffff");
      } else if (style === "bubbleFroth") {
        // KYOGRE / DEEP CURRENT: Huge pixel Leviathan Sea Serpent coiling around panel + Shark chomping top-right!
        fgCtx.globalAlpha = 0.94;
        const baseU = (tick * 0.002 + idx * 0.35) % 1;
        for (let seg = 14; seg >= 0; seg--) {
          const pt = perimeterPoint(r, baseU - seg * 0.012);
          const wig = Math.sin(t * 2 + seg * 0.65) * 5;
          const rad = seg === 0 ? 2.9 : seg < 5 ? 2.3 : seg < 10 ? 1.8 : 1.1;
          pxCircle(fgCtx, pt.x + wig, pt.y + wig * 0.5, rad, px, seg % 4 === 0 ? "#f08fa0" : "#2f6ec4");
          if (seg === 0) {
            pxDot(fgCtx, pt.x + wig, pt.y - 3, px, "#ffe680"); // Kyogre golden eye!
          }
        }
        // Pixel Shark chomping the left edge of the panel!
        const jaw = Math.abs(Math.sin(t * 1.5 + phase)) * 6;
        const shx = r.left - 4;
        const shy = r.top + r.height * 0.45;
        pxCircle(fgCtx, shx - 8, shy - 6 - jaw * 0.4, 2.6, px, "#3b7ad9");
        pxCircle(fgCtx, shx - 8, shy + 6 + jaw * 0.4, 2.0, px, "#a8d8ff");
        pxDot(fgCtx, shx - 10, shy - 10 - jaw * 0.4, px, "#fffaf0");
        pxDot(fgCtx, shx + 2, shy - 2 - jaw * 0.3, px - 1, "#ffffff");
        pxDot(fgCtx, shx + 2, shy + 3 + jaw * 0.3, px - 1, "#ffffff");
        // Rising bubbles
        for (let i = 0; i < 6; i++) {
          const prog = (tick * 0.01 + i * 0.16 + phase) % 1;
          if (sp0) fgCtx.drawImage(sp0, Math.round(r.right + Math.sin(t + i) * 5 - 8), Math.round(r.bottom - prog * r.height));
        }
      } else if (style === "frostIcicles" || style === "phantomOrbit" || style === "constellationStitch") {
        // YOKAI MODES (Winter Silk / Phantom Dragon / Kasa Spirit):
        // Eerie pixel Yokai hands gripping the panel edges + peeking spirit eyes + hitodama flames!
        fgCtx.globalAlpha = 0.94;
        const isSnow = style === "frostIcicles";
        const isPhantom = style === "phantomOrbit";
        const handCol = isSnow ? "#c4d8ff" : isPhantom ? "#6ad1c8" : "#cbb0e6";
        const clawCol = isSnow ? "#ffffff" : isPhantom ? "#eb8ba8" : "#f5d48a";
        const eyeCol = isSnow ? "#ff7b8a" : isPhantom ? "#ffe880" : "#f5d48a";

        // Helper: Pixel Yokai Hand gripping a vertical panel edge (4 clawed fingers curling inward!)
        const drawYokaiHand = (edgeX, cy, dir) => {
          const grip = Math.sin(t * 1.2 + phase) * 2;
          // Palm behind edge
          pxCircle(fgCtx, edgeX - dir * 10, cy + grip, 2.5, px, handCol);
          // 4 creeping pixel fingers wrapping OVER the panel border!
          [-12, -4, 4, 12].forEach((fy, fi) => {
            const reach = (fi === 1 || fi === 2) ? 4 : 3;
            for (let k = 0; k < reach; k++) {
              pxDot(fgCtx, edgeX + dir * (k * px - 4), cy + fy + grip + (k === reach - 1 ? 1 : 0), px, k === reach - 1 ? clawCol : handCol);
            }
          });
        };

        drawYokaiHand(r.left, r.top + r.height * 0.32, 1);
        drawYokaiHand(r.right, r.top + r.height * 0.66, -1);

        // Peeking Yokai eyes bobbing behind the top edge of the panel!
        const blink = Math.sin(t * 0.7 + phase) > -0.92;
        const ex = r.left + r.width * 0.5;
        const ey = r.top - 10 + Math.sin(t + phase) * 2;
        pxCircle(fgCtx, ex, ey + 2, 3.2, px, "rgba(18, 15, 28, 0.85)");
        if (blink) {
          pxDot(fgCtx, ex - 8, ey, px, eyeCol);
          pxDot(fgCtx, ex + 5, ey, px, eyeCol);
        }

        // Orbiting Hitodama spirit flames (鬼火) around the border
        for (let k = 0; k < 3; k++) {
          const u = (tick * 0.0025 + k * 0.33 + idx * 0.25) % 1;
          const pt = perimeterPoint(r, u);
          pxCircle(fgCtx, pt.x, pt.y, 1.5, px, handCol);
          pxDot(fgCtx, pt.x, pt.y - px, px, clawCol);
          pxDot(fgCtx, pt.x, pt.y - px * 2, px - 1, "#ffffff");
        }

        // Extra snow icicles for Winter Silk!
        if (isSnow) {
          for (let x = r.left + 18; x < r.right - 18; x += 22) {
            const len = 2 + ((Math.floor(x) + idx) % 4);
            for (let j = 0; j < len; j++) pxDot(fgCtx, x, r.top + j * px, px, j === 0 ? "#ffffff" : "#b8caf7");
          }
        }
      } else if (style === "shrineRibbons" || style === "goldFiligree") {
        // TUNED-UP SHRINE LANTERNS & GOLD FILIGREE:
        // Wooden eaves crossbar + swaying glowing multi-layered chōchin lanterns + warm halo + tassels!
        fgCtx.globalAlpha = 0.95;
        const isGold = style === "goldFiligree";
        const barCol = isGold ? "#b89448" : "#4a2a26";
        const bodyCol = isGold ? "#5fa8de" : "#d94b42";
        const glowCol = isGold ? "#fff0b8" : "#ffd275";

        // Decorative eaves / filigree crossbar along top of panel
        fgCtx.fillStyle = barCol;
        fgCtx.fillRect(Math.round(r.left + 12), Math.round(r.top - 4), Math.round(r.width - 24), px);

        const spots = [r.left + 32, r.left + 84, r.right - 84, r.right - 32];
        spots.forEach((sx, i) => {
          const swing = Math.round(Math.sin(t * 1.1 + i * 1.1 + phase) * 3);
          const cordLen = i % 2 === 0 ? 4 : 6;
          // Hanging cord
          for (let j = 0; j < cordLen; j++) {
            pxDot(fgCtx, sx + Math.round((swing * j) / cordLen), r.top + j * px, px - 1, barCol);
          }
          const lx = sx + swing;
          const ly = r.top + cordLen * px;
          // Soft lantern aura
          fgCtx.globalAlpha = 0.25;
          pxCircle(fgCtx, lx, ly + 8, 4.2, px, glowCol);
          fgCtx.globalAlpha = 0.95;
          // Lantern cap, glowing body, inner core, bottom cap, & red/gold tassel
          fgCtx.fillStyle = barCol;
          fgCtx.fillRect(Math.round(lx - 6), Math.round(ly), 14, 3);
          fgCtx.fillStyle = bodyCol;
          fgCtx.fillRect(Math.round(lx - 8), Math.round(ly + 3), 18, 14);
          fgCtx.fillStyle = glowCol;
          fgCtx.fillRect(Math.round(lx - 4), Math.round(ly + 6), 10, 8);
          fgCtx.fillStyle = "#fffaf0";
          fgCtx.fillRect(Math.round(lx - 2), Math.round(ly + 8), 6, 4);
          fgCtx.fillStyle = barCol;
          fgCtx.fillRect(Math.round(lx - 6), Math.round(ly + 17), 14, 3);
          // Swaying tassel
          pxDot(fgCtx, lx + Math.round(swing * 0.5), ly + 20, px - 1, glowCol);
          pxDot(fgCtx, lx + Math.round(swing * 0.7), ly + 24, px - 1, bodyCol);
        });
      } else if (style === "crimsonOvergrown") {
        fgCtx.globalAlpha = 0.92;
        drawOvergrownVineTendril(r.right - 90, r.top, 20, 0.1, px, "#5e2528", "#d94645", sp0Big, phase);
        drawOvergrownVineTendril(r.left, r.bottom - 16, 20, -Math.PI * 0.45, px, "#5e2528", "#f28d7b", sp0Big, phase + 2);
      } else {
        fgCtx.globalAlpha = 0.9;
        for (let i = 0; i < 12; i++) {
          pxDot(fgCtx, r.left + 12 + i * 10, r.top - 2, px - 1, i % 2 ? accentHex : accent2Hex);
          pxDot(fgCtx, r.right - 12 - i * 10, r.bottom - 1, px - 1, i % 2 ? accent2Hex : accentHex);
        }
        if (sp0Big) {
          fgCtx.drawImage(sp0Big, Math.round(r.left - 10), Math.round(r.top - 12 + Math.sin(t) * 2));
          fgCtx.drawImage(sp0Big, Math.round(r.right - 12), Math.round(r.bottom - 12 - Math.sin(t) * 2));
        }
      }
    });

    fgCtx.restore();
  }

  function drawPixelScene() {
    bgCtx.clearRect(0, 0, width, height);
    bgCtx.imageSmoothingEnabled = false;
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;

    drawBigBackgroundWorld(theme);

    const activeCount = zenBoost ? MAX_COUNT : 34;
    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      const spObj = spriteCache[p.spriteIdx % spriteCache.length];
      if (!spObj) continue;
      const sprite = p.scale === 4 ? spObj.s4 : p.scale === 3 ? spObj.s3 : spObj.s2;

      if (theme.motion === "flutter") {
        p.x += p.vx + Math.sin(tick * 0.04 + p.seed) * 0.7;
        p.y += p.vy;
        if (p.y > height + 28 || p.x > width + 36) resetParticle(p, false);
      } else if (theme.motion === "rise") {
        p.x += p.vx + Math.sin(tick * 0.035 + p.seed) * 0.5;
        p.y += p.vy;
        if (p.y < -36) resetParticle(p, false);
      } else if (theme.motion === "swim") {
        p.x += p.vx;
        p.y += Math.sin(tick * 0.04 + p.seed) * 0.5;
        if (p.x > width + 44) resetParticle(p, false);
      } else if (theme.motion === "snow") {
        p.x += p.vx + Math.sin(tick * 0.025 + p.seed) * 0.4;
        p.y += p.vy;
        if (p.y > height + 28) resetParticle(p, false);
      } else {
        p.x += p.vx + Math.cos(tick * 0.025 + p.seed) * 0.4;
        p.y += p.vy;
        if (p.y < -28) resetParticle(p, false);
      }

      if (pointer.active) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 16000 && d2 > 4) {
          const inv = 1 / Math.sqrt(d2);
          p.x += dx * inv * 1.1;
          p.y += dy * inv * 1.1;
        }
      }

      const pulse = theme.motion === "float" ? 0.55 + 0.45 * Math.sin(tick * 0.06 + p.seed) : 1;
      bgCtx.globalAlpha = p.alpha * pulse * (zenBoost ? 1.15 : 0.9);
      bgCtx.drawImage(sprite, Math.round(p.x), Math.round(p.y));
    }
    bgCtx.globalAlpha = 1;

    drawPanelWraps();
  }

  function drawFlow() {
    bgCtx.fillStyle = "rgba(14, 14, 18, 0.14)";
    bgCtx.fillRect(0, 0, width, height);
    bgCtx.lineWidth = 1.3;
    const activeCount = zenBoost ? MAX_COUNT : 36;
    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      const prevX = p.x, prevY = p.y;
      const angle = Math.sin(p.x * 0.004 + tick * 0.008) * 2.0 + Math.cos(p.y * 0.004 - tick * 0.006) * 2.0 + p.seed;
      p.x += Math.cos(angle) * 0.95;
      p.y += Math.sin(angle) * 0.95;
      bgCtx.strokeStyle = i % 3 === 0 ? accent2Hex : accentHex;
      bgCtx.globalAlpha = p.alpha * 0.65;
      bgCtx.beginPath();
      bgCtx.moveTo(prevX, prevY);
      bgCtx.lineTo(p.x, p.y);
      bgCtx.stroke();
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) resetParticle(p, true);
    }
    bgCtx.globalAlpha = 1;
    drawPanelWraps();
  }

  function drawNodes() {
    bgCtx.clearRect(0, 0, width, height);
    const activeCount = zenBoost ? MAX_COUNT : 36;
    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      p.x += p.vx || 0.35;
      p.y += p.vy || 0.25;
      if (p.x < 0 || p.x > width) p.vx = -(p.vx || 0.35);
      if (p.y < 0 || p.y > height) p.vy = -(p.vy || 0.25);
      bgCtx.fillStyle = i % 3 === 0 ? accent2Hex : accentHex;
      bgCtx.globalAlpha = p.alpha * 0.8;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.size + 0.5, 0, Math.PI * 2);
      bgCtx.fill();
      for (let j = i + 1; j < activeCount; j++) {
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
        if (d2 < 17000) {
          bgCtx.strokeStyle = accentHex;
          bgCtx.globalAlpha = (1 - d2 / 17000) * 0.16;
          bgCtx.lineWidth = 0.85;
          bgCtx.beginPath();
          bgCtx.moveTo(p.x, p.y);
          bgCtx.lineTo(q.x, q.y);
          bgCtx.stroke();
        }
      }
    }
    bgCtx.globalAlpha = 1;
    drawPanelWraps();
  }

  function loop(now) {
    if (paused || mode === "off") { rafId = null; return; }
    rafId = requestAnimationFrame(loop);
    if (now - lastFrameTime < 36) return;
    lastFrameTime = now;
    tick += 1;
    if (tick % 24 === 0) measurePanels();

    if (mode === "pixel") drawPixelScene();
    else if (mode === "flow") drawFlow();
    else if (mode === "nodes") drawNodes();
  }

  function start() {
    if (!bgCanvas || paused || mode === "off" || rafId) return;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

  function setMode(nextMode) {
    if (!MODES.includes(nextMode)) return mode;
    mode = nextMode;
    localStorage.setItem(STORAGE_KEY, mode);
    if (bgCtx) bgCtx.clearRect(0, 0, width, height);
    if (fgCtx) fgCtx.clearRect(0, 0, width, height);
    if (mode === "off") stop();
    else start();
    return mode;
  }

  function cycleMode() { return setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); }

  function setSceneTheme(accent, accent2, pixelTheme) {
    accentHex = accent || "#c9d858";
    accent2Hex = accent2 || "#69d1c5";
    pixelThemeKey = THEMES[pixelTheme] ? pixelTheme : "sakura";
    rebuildSprites();
    if (bgCtx) bgCtx.clearRect(0, 0, width, height);
    for (let i = 0; i < MAX_COUNT; i++) resetParticle(particles[i], true);
    measurePanels();
  }

  function setZenBoost(enabled) {
    zenBoost = Boolean(enabled);
    if (zenBoost && mode === "off") setMode("pixel");
    requestAnimationFrame(() => setTimeout(measurePanels, 70));
  }

  function setPaused(val) {
    paused = Boolean(val);
    if (paused) stop();
    else start();
  }

  function init(bgEl, fgEl) {
    bgCanvas = bgEl;
    fgCanvas = fgEl || null;
    if (!bgCanvas) return;
    bgCtx = bgCanvas.getContext("2d", { alpha: true });
    fgCtx = fgCanvas ? fgCanvas.getContext("2d", { alpha: true }) : null;
    rebuildSprites();
    resize();

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    window.addEventListener("pointerleave", () => { pointer.active = false; }, { passive: true });
    document.addEventListener("visibilitychange", () => setPaused(document.hidden));

    start();
  }

  return {
    init,
    setMode,
    cycleMode,
    setSceneTheme,
    setZenBoost,
    setPaused,
    refreshPanels: measurePanels,
    getMode: () => mode,
  };
})();

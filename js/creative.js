// Shiori pixel-art engine
// Layer 1 (#creative-canvas): big flowing pixel-art world + drifting sprites behind the UI
// Layer 2 (one canvas inside each scrolling view): pixel art that wraps around that
// view's panels. It lives in the scroll container, so it scrolls natively with the UI.
// Each room has its own piece: the Sanctuary uses the artwork mode's piece, while
// Sound, Recall and Rhythm have their own, tinted with the mode's colours.
// Layer 3 (#pixel-overlay, a thin strip): small accents under the header pills.
// Foreground wraps run at ~60+ fps (1:1 crisp pixels, above the blurred panels so
// they never trigger backdrop-filter re-blurs). The background canvas runs at exact
// half resolution (1:2 crisp pixels) to keep GPU compositing and memory light.
window.ShioriCreative = (() => {
  const MODES = ["pixel", "flow", "nodes", "off"];
  const STORAGE_KEY = "shiori.creativeMode.v2";

  // ------------------------------------------------------------------------
  // Small drifting sprites (background particles)
  // ------------------------------------------------------------------------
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
    oak: ["..1.1..", ".11211.", "1122211", ".12221.", "1122211", ".1.2.1.", "...2..."],
  };

  const THEMES = {
    toxic: { motion: "rise", sprites: ["toxicCloud", "toxicWisp", "mintPetal"], pal: { 1: "#8d9c2b", 2: "#cde055", 3: "#68cfc5", 4: "#bdf5ee" }, bgFlow: "toxicRiver", wrap: "hydrangeaWreath" },
    sakura: { motion: "flutter", sprites: ["sakuraBloom", "sakuraPetal", "leaf"], pal: { 1: "#f09db3", 2: "#ffd6e2", 3: "#f5d78e" }, altPal: { 1: "#5ea878", 2: "#95d8a8", 3: "#e8f5e0" }, bgFlow: "sakuraBough", wrap: "overgrownVines" },
    camellia: { motion: "flutter", sprites: ["sakuraBloom", "leaf", "sakuraPetal"], pal: { 1: "#dce0c8", 2: "#ffffff", 3: "#e8d288" }, altPal: { 1: "#5b7a50", 2: "#91b380", 3: "#e4ebd8" }, bgFlow: "sakuraBough", wrap: "overgrownVines" },
    melody: { motion: "float", sprites: ["note", "sparkle", "sakuraBloom"], pal: { 1: "#58d9cb", 2: "#f7ce7c", 3: "#fff5dc" }, bgFlow: "mikuWave", wrap: "mikuTwintails" },
    bamboo: { motion: "flutter", sprites: ["leaf", "sparkle"], pal: { 1: "#5da674", 2: "#92d4a2", 3: "#e8f5d6" }, bgFlow: "bambooEdges", wrap: "bambooOvergrown" },
    higanbana: { motion: "rise", sprites: ["higanbana", "sakuraPetal", "sparkle"], pal: { 1: "#d94645", 2: "#f28d7b", 3: "#f4cb84" }, bgFlow: "crimsonStream", wrap: "crimsonOvergrown" },
    goldfish: { motion: "swim", sprites: ["goldfish", "ripple", "sparkle"], pal: { 1: "#e86e38", 2: "#f7aa56", 3: "#fff3d8" }, bgFlow: "oceanSwell", wrap: "goldfishDrape" },
    apple: { motion: "flutter", sprites: ["apple", "leaf", "sparkle"], pal: { 1: "#db4b3e", 2: "#f5b58c", 3: "#89b86c" }, altPal: { 1: "#c96e3c", 2: "#ebad5e", 3: "#f5dc98" }, bgFlow: "sakuraBough", wrap: "overgrownVines" },
    bubbles: { motion: "rise", sprites: ["bubble", "sparkle", "ripple"], pal: { 1: "#6aa6eb", 2: "#d8eeff", 3: "#f09ca8" }, bgFlow: "oceanSwell", wrap: "leviathan" },
    fish: { motion: "swim", sprites: ["goldfish", "bubble", "ripple"], pal: { 1: "#3c8ee0", 2: "#8cc8f8", 3: "#eef7ff" }, bgFlow: "oceanSwell", wrap: "inkSchool" },
    filigree: { motion: "flutter", sprites: ["sakuraBloom", "coin", "sparkle"], pal: { 1: "#5fa8de", 2: "#e8c474", 3: "#fff2c6" }, bgFlow: "mikuWave", wrap: "goldFiligree" },
    snow: { motion: "snow", sprites: ["snowflake", "sparkle"], pal: { 1: "#b8caf7", 2: "#e6eeff", 3: "#ffffff" }, bgFlow: "snowDrift", wrap: "yukiOnna" },
    phantom: { motion: "rise", sprites: ["wisp", "sparkle", "toxicWisp"], pal: { 1: "#58c9c0", 2: "#eb8ba8", 3: "#e8fffd" }, bgFlow: "phantomStream", wrap: "ghostDragon" },
    lantern: { motion: "float", sprites: ["lantern", "sparkle"], pal: { 1: "#d95b4e", 2: "#f5c26b", 3: "#fff2c6" }, bgFlow: "lanternGarland", wrap: "shrineRibbons" },
    starlight: { motion: "flutter", sprites: ["oak", "sparkle"], pal: { 1: "#9c8496", 2: "#c9b3c4", 3: "#f0e6ee" }, bgFlow: "mikuWave", wrap: "kasaObake" },
  };

  // ------------------------------------------------------------------------
  // Large wrap pieces (baked once at 4px or 3px per pixel)
  // ------------------------------------------------------------------------
  const BIG = {
    goldfish: {
      px: 4,
      pal: { o: "#e8742f", O: "#c4561f", y: "#f8ad62", c: "#f3e6d3", k: "#2a2420", f: "#f39a50" },
      m: [
        ".......fff...........",
        "......fOOOf..........",
        "....oooooooooo....ff.",
        "...oooyyyyooooo..fOf.",
        "..occcoooooooooofOOf.",
        ".occkkcoooOooooOOOf..",
        ".occkkcooooOoooOOOf..",
        "..occcoooooooooofOOf.",
        "...oooooooOoooo..fOf.",
        "....oooooooooo....ff.",
        "......fOOOf..........",
        ".......fff...........",
      ],
    },
    whale: {
      px: 4,
      pal: { b: "#2f5f9e", B: "#1f467a", w: "#dfe8f3", r: "#e0707c", y: "#ffe27a", k: "#10223d" },
      m: [
        "...........bbbbbbbbbbbbbb.............",
        "........bbbbwwwwwbbbbbbbbbbbb.....BBB.",
        "......bbbbbbbbbbbbbbbbbbbbbbbbb..BBBB.",
        "....bbrrrrrbbbbbbbbbwwwbbbbbbbbbbBBB..",
        "...bbrykbbbrbbbbbbbbbbbbbbbbbbbbbBBBB.",
        "..bbbbrrrrrbbbbbbbbbbbbbbbbbbbbbb.BBBB",
        ".bbwwwwwwwwwwrbbbbbbbbbbbbbbbbbb...BBB",
        "bbwwwwwwwwwwwwrrrrrrbbbbbbbbbbb.......",
        ".wwwwwwwwwwwwwwwwwwwrrbbbbbbbB........",
        "...wwwwwwwwwwwwwwwwwwwwBBBBB..........",
      ],
    },
    skull: {
      px: 3,
      pal: { y: "#e9dc4c", Y: "#c3b432", r: "#9a4a2a" },
      m: [
        "...yyyyy...",
        "..yyyyyyy..",
        ".yyyyyyyyy.",
        "yyyyyyyyyyy",
        "yrryyyyrryy",
        "yrrryyrrryy",
        "yyyyyryyyyy",
        ".yyyyyyyyy.",
        "..yYyYyYy..",
        "..Y.Y.Y.Y..",
      ],
    },
    eggFlower: {
      px: 3,
      pal: { w: "#ffffff", W: "#d9e7ef", o: "#f2a443", O: "#d77a1f" },
      m: [
        "...ww...ww...",
        "..wwww.wwww..",
        ".wwwwwwwwwww.",
        "wwwwoooooWww.",
        ".wwooOOOoowww",
        ".wwoOOOOOowW.",
        "wwwooOOOooww.",
        ".wwwoooooWww.",
        "..wwwwwwwwww.",
        "..www...www..",
      ],
    },
    sparkle4: {
      px: 3,
      pal: { y: "#e8c25a", Y: "#ffe9a0", W: "#fffbe6" },
      m: ["...y...", "...y...", "..yYy..", "yyYWYyy", "..yYy..", "...y...", "...y..."],
    },
    note: {
      px: 3,
      pal: { n: "#58d9cb", N: "#2f9f96" },
      m: ["...nnnn", "...n..n", "...n..n", "...n..n", ".nnn.nn", "nNNnnNn", "nNNn.nn", ".nn...."],
    },
    slimFish: {
      px: 3,
      pal: { k: "#163f73", b: "#2f6fbe", l: "#8ec0ef" },
      m: ["....bb.....", "kbbbbbbbb.k", "bblbbbbbbkk", ".kbbbbbbb.k", "....bb....."],
    },
    sleeveHand: {
      px: 4,
      pal: { l: "#c7b6e8", L: "#9d86cf", e: "#eadff7", s: "#f6e4dc", S: "#e0c2b8", n: "#9c88c9" },
      m: [
        "eeeeeeeeeeeeee",
        "lllllllllllllL",
        "llllllllllllLL",
        ".LllllllllllL.",
        "..LLllllllLL..",
        "...sssssssss..",
        "...ssSsssSss..",
        "...s.s.ss.s...",
        "...s.s.ss.s...",
        "...n.s.sn.s...",
        ".....n..n.n...",
      ],
    },
    crystal: {
      px: 3,
      pal: { 1: "#cfe0ff", 2: "#ffffff", 3: "#9fb8ea" },
      m: ["...2...", ".1.2.1.", "..121..", "2213122", "..121..", ".1.2.1.", "...2..."],
    },
    dart: {
      px: 3,
      pal: { t: "#4fb7ae", T: "#2f8a84", p: "#e87a9a", y: "#f2e27a" },
      m: ["p.........", "ppttt.....", ".tttttty..", ".TTTTTTTtt", ".tttttt...", "ppttt.....", "p........."],
    },
    kasa: {
      px: 4,
      pal: { c: "#efe6da", C: "#cdbfb0", g: "#8a7d88", e: "#ffffff", k: "#2b2230", r: "#d24d5c", w: "#6b4f3a" },
      m: [
        ".......ww.......",
        "......wccw......",
        ".....cccccc.....",
        "....ccCccCcc....",
        "...cccCcceecc...",
        "..ccCcccekkecC..",
        ".cccCcccekkeccc.",
        "cCcccCccceeccCcc",
        "gcgcgcgcrrgcgcgc",
        ".g.g.g.g.rr.g.g.",
        ".........r......",
        ".......w........",
        ".......w........",
        "......ww........",
      ],
    },
    claw: {
      px: 4,
      pal: { h: "#8f7d8a", H: "#6c5b68", n: "#2c2230" },
      m: [
        "hh.....",
        "hhh....",
        "hHhhh..",
        "hhhhhhn",
        "hHhh...",
        "hhhhhhn",
        "hHhh...",
        "hhhhhn.",
        "hHh....",
        "hhhhn..",
        "hh.....",
      ],
    },
  };

  // ------------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------------
  let bgCanvas = null, bgCtx = null, fgCanvas = null, fgCtx = null;
  const wrapLayers = new Map(); // view element -> { view, canvas, ctx, w, h, dpr }
  const PILL_H = 96; // height of the header accent strip
  const VIEW_WRAPS = {
    "view-sanctuary": "theme",
    "view-soundscape": "soundCable",
    "view-recall": "bookmarks",
    "view-rhythm": "rhythmVine",
  };
  let bgScale = 0.5;
  const tintCache = {};
  const shadeCache = Object.create(null);
  let shadeCacheSize = 0;
  const PILL_VINE_WRAPS = new Set(["overgrownVines", "bambooOvergrown", "crimsonOvergrown", "kasaObake"]);
  const strandX = new Float32Array(512);
  const strandY = new Float32Array(512);
  let activeViewEl = null;
  let activeWrapLayer = null;
  let fgHasContent = false;
  let lastMeasureTime = 0;

  let mode = localStorage.getItem(STORAGE_KEY) || "pixel";
  if (!MODES.includes(mode)) mode = "pixel";

  let width = 0, height = 0, dpr = 1;
  let accentHex = "#c9d858", accent2Hex = "#69d1c5";
  let pixelThemeKey = "toxic";
  let spriteCache = [];
  let bigCache = {};
  let cachedPanels = [];
  let cachedPills = [];
  let cachedGuards = [];
  let cachedViewW = 0;
  let rafId = null;
  let lastFrameTime = 0;
  let paused = false;
  let zenBoost = false;
  let lowPower = false;
  let fpsMode = "smooth"; // "smooth" (~60+fps) | "balanced" (~30fps) | "low" (~20fps)
  let wrapsEnabled = true;
  let windowFocused = true;
  let tick = 0;
  let frameCount = 0;
  let panelsDirty = true;
  let lastInput = performance.now();

  const pointer = { x: -999, y: -999, active: false };
  const MAX_COUNT = 56;
  const particles = Array.from({ length: MAX_COUNT }, (_, i) => ({
    x: 0, y: 0, vx: 0, vy: 0,
    size: 1 + (i % 3) * 0.7,
    scale: i % 4 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
    alpha: 0.45 + (i % 4) * 0.14,
    spriteIdx: i % 3,
    seed: i * 0.87,
  }));

  // ------------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------------
  function sizeLayer(L, w, h) {
    // Pixel art uses chunky 2-4px blocks with image-rendering: pixelated, so 1:1 CSS
    // pixels avoids fractional-DPR shimmer and saves ~36% GPU fill & VRAM.
    const d = 1;
    if (L.w === w && L.h === h && L.dpr === d) return;
    L.w = w; L.h = h; L.dpr = d;
    L.canvas.width = Math.max(1, w);
    L.canvas.height = Math.max(1, h);
    L.canvas.style.width = `${w}px`;
    L.canvas.style.height = `${h}px`;
    L.ctx.setTransform(1, 0, 0, 1, 0, 0);
    L.ctx.imageSmoothingEnabled = false;
  }

  // Panels and guarded text are measured in the active view's *content* coordinates,
  // so scrolling never changes them and the art never has to catch up.
  function measurePanels() {
    lastMeasureTime = performance.now();
    const view = document.querySelector(".view.active");
    const L = view ? wrapLayers.get(view) : null;
    activeViewEl = view;
    activeWrapLayer = L;
    // Release GPU backing stores for inactive views so only the active room uses VRAM
    wrapLayers.forEach((other) => {
      if (other !== L && (other.w > 0 || other.h > 0)) {
        other.w = 0; other.h = 0; other.dpr = 0;
        other.canvas.width = 1;
        other.canvas.height = 1;
        other.canvas.style.width = "0px";
        other.canvas.style.height = "0px";
      }
    });
    const panels = [];
    const guards = [];
    if (L) {
      const vr = view.getBoundingClientRect();
      const ox = vr.left - view.scrollLeft, oy = vr.top - view.scrollTop;
      view.querySelectorAll(".shoji-panel").forEach((el) => {
        if (el.offsetParent === null || el.classList.contains("zen-fs-hidden")) return;
        const r = el.getBoundingClientRect();
        if (r.width > 120 && r.height > 90) {
          const left = r.left - ox, top = r.top - oy;
          panels.push({ left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height, area: r.width * r.height });
        }
      });
      // text the art must never cover: page titles and header controls
      view.querySelectorAll(".panel-header > *, .panel-ribbon > *, .art-titles > *, .ambience-head").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) guards.push({ x: r.left - ox - 3, y: r.top - oy - 3, w: r.width + 6, h: r.height + 6 });
      });
      let contentH = view.clientHeight;
      for (const ch of view.children) {
        if (ch !== L.canvas) contentH = Math.max(contentH, ch.offsetTop + ch.offsetHeight + 14);
      }
      sizeLayer(L, view.clientWidth, Math.ceil(contentH));
      cachedViewW = view.clientWidth;
    }
    // Biggest panels get the full piece, smaller ones a light accent
    panels.sort((a, b) => b.area - a.area);
    const pills = [];
    document.querySelectorAll(".bar-pill").forEach((el) => {
      if (el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      if (r.width > 80 && r.height > 20) pills.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
    });
    cachedPanels = panels;
    cachedPills = pills;
    cachedGuards = guards;
    panelsDirty = true;
  }

  function bakeSprite(matrix, pal, px) {
    const rows = matrix.length;
    const cols = Math.max(...matrix.map((r) => r.length));
    const off = document.createElement("canvas");
    off.width = cols * px;
    off.height = rows * px;
    const c = off.getContext("2d");
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const ch = matrix[r][col];
        if (ch && ch !== "." && pal[ch]) {
          c.fillStyle = pal[ch];
          c.fillRect(col * px, r * px, px, px);
        }
      }
    }
    return off;
  }

  function mirror(src) {
    const off = document.createElement("canvas");
    off.width = src.width;
    off.height = src.height;
    const c = off.getContext("2d");
    c.translate(src.width, 0);
    c.scale(-1, 1);
    c.drawImage(src, 0, 0);
    return off;
  }

  function rebuildSprites() {
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    spriteCache = theme.sprites.map((name) => {
      const mat = SPRITES[name] || SPRITES.sparkle;
      const pal = name === "leaf" && theme.altPal ? theme.altPal : theme.pal;
      return { s2: bakeSprite(mat, pal, 2), s3: bakeSprite(mat, pal, 3), s4: bakeSprite(mat, pal, 4) };
    });
  }

  function big(name, flipped = false) {
    const key = flipped ? `${name}~` : name;
    if (!bigCache[key]) {
      const def = BIG[name];
      bigCache[key] = flipped ? mirror(big(name)) : bakeSprite(def.m, def.pal, def.px);
    }
    return bigCache[key];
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
    dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    // Pixel art is chunky anyway: render the background at exact 1/2 resolution
    // so every canvas pixel maps cleanly to 2x2 screen pixels with no shimmer.
    bgScale = mode === "pixel" ? 0.5 : (lowPower ? 0.75 : 1);
    bgCanvas.width = Math.ceil(width * bgScale);
    bgCanvas.height = Math.ceil(height * bgScale);
    bgCtx.setTransform(bgScale, 0, 0, bgScale, 0, 0);
    bgCtx.imageSmoothingEnabled = false;
    if (fgCanvas) {
      fgCanvas.width = Math.max(1, width);
      fgCanvas.height = PILL_H;
      fgCtx.setTransform(1, 0, 0, 1, 0, 0);
      fgCtx.imageSmoothingEnabled = false;
      fgHasContent = false;
    }
    measurePanels();
    for (let i = 0; i < MAX_COUNT; i++) {
      if (particles[i].x === 0 && particles[i].y === 0) resetParticle(particles[i], true);
    }
  }

  function px(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }

  function pxCirclePath(ctx, cx, cy, r, size) {
    const rr = r * r + r * 0.3;
    const lim = Math.ceil(r);
    const baseX = Math.round(cx), baseY = Math.round(cy);
    for (let y = -lim; y <= lim; y++) {
      const rem = rr - y * y;
      if (rem < 0) continue;
      const span = Math.floor(Math.sqrt(rem));
      ctx.rect(baseX - span * size, baseY + y * size, (span * 2 + 1) * size, size);
    }
  }

  function pxCircle(ctx, cx, cy, r, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    pxCirclePath(ctx, cx, cy, r, size);
    ctx.fill();
  }

  function pxBlossom(ctx, cx, cy, size, c1, c2, c3) {
    const offs = [[0, -2], [2, -1], [1, 2], [-1, 2], [-2, -1]];
    ctx.fillStyle = c1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) pxCirclePath(ctx, cx + offs[i][0] * size, cy + offs[i][1] * size, 1.35, size);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) ctx.rect(Math.round(cx + offs[i][0] * size), Math.round(cy + offs[i][1] * size), size, size);
    ctx.fill();
    ctx.fillStyle = c3;
    ctx.fillRect(Math.round(cx), Math.round(cy), size, size);
  }

  function draw(ctx, img, x, y) {
    ctx.drawImage(img, Math.round(x), Math.round(y));
  }

  // ------------------------------------------------------------------------
  // LAYER 1: big flowing background world (cached, redrawn every few frames)
  // ------------------------------------------------------------------------
  function drawBigBackgroundWorld(ctx, theme) {
    const P = 6;
    const t = tick * 0.035;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (theme.bgFlow === "toxicRiver" || theme.bgFlow === "phantomStream") {
      const toxic = theme.bgFlow === "toxicRiver";
      const cDeep = toxic ? "#4e5c18" : "#24595a";
      const cMid = toxic ? "#99ad32" : "#58c9c0";
      const cBright = toxic ? "#d5e862" : "#eb8ba8";
      for (let i = 0; i < 18; i++) {
        const frac = i / 17;
        const x = frac * (width + 120) - 60;
        const wy = height * 0.8 - frac * height * 0.56 + Math.sin(t + i * 0.55) * 34;
        const rad = 3.6 + Math.sin(t * 0.8 + i) * 1.1 + (zenBoost ? 1.2 : 0);
        ctx.globalAlpha = zenBoost ? 0.44 : 0.34;
        pxCircle(ctx, x, wy + 14, rad + 1.5, P, cDeep);
        ctx.globalAlpha = zenBoost ? 0.6 : 0.46;
        pxCircle(ctx, x + 8, wy, rad, P, cMid);
        if (i % 2 === 0) {
          ctx.globalAlpha = 0.72;
          pxCircle(ctx, x - 6, wy - 10, rad * 0.52, P, cBright);
        }
      }
    } else if (theme.bgFlow === "sakuraBough") {
      const pal = theme.pal;
      ctx.globalAlpha = zenBoost ? 0.74 : 0.56;
      const steps = Math.floor(width / 12);
      for (let i = 0; i < steps; i++) {
        const frac = i / steps;
        const bx = i * 12;
        const by = 46 + Math.sin(frac * 3.4 + t * 0.35) * 38 + frac * 55;
        const thick = frac < 0.35 ? 3 : frac < 0.7 ? 2 : 1;
        ctx.fillStyle = "#523a35";
        ctx.fillRect(Math.round(bx), Math.round(by), P * 2, P * thick);
        if (i % 7 === 2) pxBlossom(ctx, bx + 6, by - 6, P - 1, pal[1], pal[2], pal[3]);
      }
    } else if (theme.bgFlow === "bambooEdges") {
      const xs = [18, 48, width * 0.42, width - 54, width - 24];
      xs.forEach((bx, idx) => {
        ctx.globalAlpha = idx === 2 ? 0.28 : 0.56;
        const segs = 7, segH = height / segs;
        for (let s = 0; s < segs; s++) {
          const sx = bx + Math.sin(t + s * 0.4 + idx) * 5;
          const sy = s * segH;
          ctx.fillStyle = "#3a6e4c";
          ctx.fillRect(Math.round(sx), Math.round(sy), P * 2, segH - 4);
          ctx.fillStyle = "#6db884";
          ctx.fillRect(Math.round(sx), Math.round(sy), P, segH - 4);
          ctx.fillStyle = "#b0e6ba";
          ctx.fillRect(Math.round(sx - 2), Math.round(sy), P * 2 + 4, 4);
        }
      });
    } else if (theme.bgFlow === "oceanSwell") {
      [
        { yBase: height - 96, amp: 22, speed: 0.9, col: accentHex, alpha: 0.26 },
        { yBase: height - 58, amp: 18, speed: 1.25, col: accent2Hex, alpha: 0.34 },
        { yBase: height - 26, amp: 12, speed: 1.6, col: "#e8f5ff", alpha: 0.36 },
      ].forEach((L) => {
        ctx.globalAlpha = zenBoost ? L.alpha + 0.16 : L.alpha;
        ctx.fillStyle = L.col;
        ctx.beginPath();
        for (let x = 0; x < width; x += P * 2) {
          const wy = L.yBase + Math.sin(x * 0.012 + t * L.speed) * L.amp;
          ctx.rect(x, Math.round(wy), P * 2, height - wy);
        }
        ctx.fill();
      });
    } else if (theme.bgFlow === "crimsonStream") {
      for (let i = 0; i < 14; i++) {
        const x = (i / 13) * width;
        const y = height * 0.22 + (i / 13) * height * 0.62 + Math.sin(t + i * 0.6) * 28;
        ctx.globalAlpha = 0.48;
        pxBlossom(ctx, x, y, P - 1, "#d94645", "#f28d7b", "#f4cb84");
      }
    } else if (theme.bgFlow === "lanternGarland") {
      ctx.globalAlpha = 0.56;
      for (let i = 0; i < 9; i++) {
        const frac = (i + 0.5) / 9;
        const x = frac * width;
        const y = 36 + Math.sin(frac * Math.PI) * 44 + Math.sin(t + i) * 4;
        ctx.fillStyle = "#5a3d38";
        ctx.fillRect(Math.round(x + 8), 0, 3, Math.round(y));
        ctx.fillStyle = "#d95b4e";
        ctx.fillRect(Math.round(x), Math.round(y), P * 3, P * 4);
        ctx.fillStyle = "#f7c86d";
        ctx.fillRect(Math.round(x + 4), Math.round(y + 5), P * 2, P * 2);
      }
    } else if (theme.bgFlow === "snowDrift") {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = "#dce8ff";
      ctx.beginPath();
      for (let x = 0; x < width; x += P * 2) {
        const wy = height - 48 + Math.sin(x * 0.008 + 0.5) * 24;
        ctx.rect(x, Math.round(wy), P * 2, height - wy);
      }
      ctx.fill();
    } else {
      ctx.globalAlpha = zenBoost ? 0.52 : 0.36;
      for (let i = 0; i < 32; i++) {
        const frac = i / 31;
        const x = frac * width;
        const y1 = height * 0.42 + Math.sin(frac * 6.0 + t * 1.2) * 75;
        const y2 = height * 0.58 + Math.cos(frac * 5.0 - t * 1.1) * 65;
        ctx.fillStyle = accentHex;
        ctx.fillRect(Math.round(x), Math.round(y1), P * 2, P);
        ctx.fillStyle = accent2Hex;
        ctx.fillRect(Math.round(x), Math.round(y2), P * 2, P);
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // LAYER 2: pixel art wrapping the panels
  // ------------------------------------------------------------------------
  function vine(ctx, x0, y0, len, angle, size, stem, leafC, bloom, phase) {
    const t = tick * 0.035;
    let cx = x0, cy = y0;
    const n = Math.min(len, 512);
    for (let i = 0; i < n; i++) {
      const a = angle + Math.sin(i * 0.32 + t + phase) * 0.55;
      cx += Math.cos(a) * (size + 1);
      cy += Math.sin(a) * (size + 1);
      strandX[i] = cx;
      strandY[i] = cy;
    }
    ctx.fillStyle = stem;
    ctx.beginPath();
    for (let i = 0; i < n; i++) ctx.rect(Math.round(strandX[i]), Math.round(strandY[i]), size, size);
    ctx.fill();
    ctx.fillStyle = leafC;
    ctx.beginPath();
    for (let i = 1; i < n; i += 3) {
      const a = angle + Math.sin(i * 0.32 + t + phase) * 0.55;
      ctx.rect(Math.round(strandX[i] - Math.sin(a) * size), Math.round(strandY[i] + Math.cos(a) * size), size, size);
    }
    ctx.fill();
    if (bloom) {
      const bw = bloom.width / 2, bh = bloom.height / 2;
      for (let i = 4; i < n; i += 7) draw(ctx, bloom, strandX[i] - bw, strandY[i] - bh);
    }
  }

  // Thick tapered curve using preallocated strandX/strandY buffers, batched by color band
  function strandBuf(ctx, count, size, colors, widthStart, widthEnd) {
    if (count <= 0) return;
    const denom = Math.max(1, count - 1);
    const cLen = colors.length;
    let curCol = null;
    for (let i = 0; i < count; i++) {
      const f = i / denom;
      const col = colors[Math.min(cLen - 1, Math.floor(f * cLen))];
      if (col !== curCol) {
        if (curCol !== null) ctx.fill();
        curCol = col;
        ctx.fillStyle = col;
        ctx.beginPath();
      }
      const w = Math.max(1, Math.round(widthStart + (widthEnd - widthStart) * f));
      const ws = w * size;
      ctx.rect(Math.round(strandX[i] - ws * 0.5), Math.round(strandY[i] - ws * 0.5), ws, ws);
    }
    if (curCol !== null) ctx.fill();
  }


  // ------------------------------------------------------------------------
  // Helpers for the room pieces
  // ------------------------------------------------------------------------
  function shade(hex, f) {
    const key = `${hex}|${f}`;
    const hit = shadeCache[key];
    if (hit) return hit;
    const n = parseInt(String(hex).slice(1, 7), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 1) { r *= f; g *= f; b *= f; }
    else { const k = f - 1; r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    const out = `rgb(${r | 0},${g | 0},${b | 0})`;
    if (shadeCacheSize > 64) {
      for (const k in shadeCache) delete shadeCache[k];
      shadeCacheSize = 0;
    }
    shadeCache[key] = out;
    shadeCacheSize += 1;
    return out;
  }

  // Sprites tinted with the current mode's colours (rebuilt when the mode changes)
  const TINTED = {
    headphones: {
      px: 4,
      m: [
        ".....kkkkk.....",
        "...kkhhhhhkk...",
        "..kh.......hk..",
        ".kh.........hk.",
        ".k...........k.",
        "kk...........kk",
        "aAa.........aAa",
        "aAac.......caAa",
        "aAac.......caAa",
        "aAa.........aAa",
        ".a...........a.",
      ],
      pal: () => ({ k: "#2a2730", h: accent2Hex, a: accentHex, A: shade(accentHex, 0.6), c: "#f3e9d8" }),
    },
    cassette: {
      px: 3,
      m: [
        ".kkkkkkkkkkkkkk.",
        "kaaaaaaaaaaaaaak",
        "kaccccccccccccak",
        "kac.kk....kk.cak",
        "kackddk..kddkcak",
        "kac.kk....kk.cak",
        "kaccccccccccccak",
        "kaaa.kkkkkk.aaak",
        ".kkkkkkkkkkkkkk.",
      ],
      pal: () => ({ k: "#2a2730", a: accentHex, c: "#f3e9d8", d: accent2Hex }),
    },
    asagao: {
      px: 3,
      m: [
        "..111..",
        ".12421.",
        "1224221",
        "1443441",
        "1224221",
        ".12421.",
        "..111..",
      ],
      // morning glories: deep violet-blue rims fading to a pale star centre
      pal: () => ({ 1: "#3f4fb8", 2: "#6f7fe0", 3: "#fffbea", 4: "#c9d2ff" }),
    },
  };
  function tinted(name) {
    if (!tintCache[name]) {
      const def = TINTED[name];
      tintCache[name] = bakeSprite(def.m, def.pal(), def.px);
    }
    return tintCache[name];
  }

  // A coiled cable along a polyline (front of each loop light, back dark), batched into 2 fills
  function coil(ctx, pts, phase) {
    const front = shade(accentHex, 1.25), back = shade(accentHex, 0.55);
    for (let pass = 0; pass < 2; pass++) {
      const wantFront = pass === 1;
      ctx.fillStyle = wantFront ? front : back;
      ctx.beginPath();
      let s = 0;
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k];
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        for (let d = 0; d < len; d += 1.5, s += 1.5) {
          const ang = s * 0.5 + phase;
          if ((Math.cos(ang) > 0) !== wantFront) continue;
          const off = Math.sin(ang) * 4.5;
          const x = a.x + (dx * d) / len + nx * off;
          const y = a.y + (dy * d) / len + ny * off;
          ctx.rect(Math.round(x - 1), Math.round(y - 1), 3, 3);
        }
      }
      ctx.fill();
    }
  }

  function plug(ctx, x, y) {
    ctx.fillStyle = "#2a2730";
    ctx.fillRect(Math.round(x - 4), Math.round(y), 9, 13);
    ctx.fillStyle = accentHex;
    ctx.fillRect(Math.round(x - 4), Math.round(y + 3), 9, 2);
    ctx.fillStyle = "#c9ccd6";
    ctx.fillRect(Math.round(x - 1), Math.round(y + 13), 3, 9);
    ctx.fillStyle = "#8a8e9a";
    ctx.fillRect(Math.round(x - 1), Math.round(y + 17), 3, 1);
  }

  function book(ctx, x, y, w, h, col, k) {
    const dark = shade(col.startsWith("#") ? col : accentHex, 0.55);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
    ctx.fillStyle = dark;
    ctx.fillRect(Math.round(x), Math.round(y), 1, h);
    ctx.fillRect(Math.round(x), Math.round(y + 3), w, 2);
    ctx.fillRect(Math.round(x), Math.round(y + h - 5), w, 2);
    if (h > 22) {
      ctx.fillStyle = "#f3e9d8";
      ctx.fillRect(Math.round(x + 2), Math.round(y + 8 + (k % 2) * 2), w - 4, 3);
    }
  }

  // A silk ribbon hanging from (x, y), swaying, with a notched tail and optional tassel (batched)
  function ribbon(ctx, x, y, len, w, col, dark, t, tassel) {
    for (let pass = 0; pass < 2; pass++) {
      const wantDark = pass === 1;
      ctx.fillStyle = wantDark ? dark : col;
      ctx.beginPath();
      for (let d = 0; d < len; d++) {
        if ((d % 9 === 0) !== wantDark) continue;
        const f = d / len;
        const sx = x + Math.sin(t * 0.9 + f * 2) * f * 3;
        if (d > len - 4) {
          const cut = d - (len - 4);
          const half = Math.max(1, Math.floor(w / 2) - cut + 1);
          ctx.rect(Math.round(sx), Math.round(y + d), half, 1);
          ctx.rect(Math.round(sx + w - half), Math.round(y + d), half, 1);
        } else {
          ctx.rect(Math.round(sx), Math.round(y + d), w, 1);
        }
      }
      ctx.fill();
    }
    if (tassel) {
      const tx = x + Math.sin(t * 0.9 + 2) * 3 + w / 2;
      ctx.fillStyle = "#e8c060";
      ctx.beginPath();
      ctx.rect(Math.round(tx - 3), Math.round(y + len + 1), 6, 5);
      for (let k = -3; k <= 3; k += 2) ctx.rect(Math.round(tx + k), Math.round(y + len + 6), 2, 10);
      ctx.fill();
    }
  }

  // Seven moon phases hanging from a thread — one for each day of the week
  function moonWeek(ctx, r, ph) {
    const t = tick * 0.03;
    const x0 = r.left + r.width * 0.32, x1 = r.left + r.width * 0.68;
    ctx.fillStyle = "rgba(233, 222, 196, 0.7)";
    for (let x = x0; x <= x1; x += 2) {
      const f = (x - x0) / (x1 - x0);
      ctx.fillRect(Math.round(x), Math.round(r.top + 2 + Math.sin(f * Math.PI) * 7), 1, 1);
    }
    for (let k = 0; k < 7; k++) {
      const f = k / 6;
      const mx = x0 + (x1 - x0) * f + Math.sin(t + k) * 0.8;
      const ty = r.top + 2 + Math.sin(f * Math.PI) * 7;
      ctx.fillStyle = "rgba(233, 222, 196, 0.6)";
      ctx.fillRect(Math.round(mx), Math.round(ty), 1, 6);
      const my = ty + 13;
      ctx.globalAlpha = 0.5;
      pxCircle(ctx, mx, my, 3.4, 2, accentHex);
      ctx.globalAlpha = 1;
      pxCircle(ctx, mx, my, 3, 2, "#f4ecd6");
      // the shadow slides off as the week waxes towards full
      pxCircle(ctx, mx - (k / 6) * 14, my, 3, 2, "#1d1b25");
    }
    ctx.globalAlpha = 0.95;
  }

  const WRAPS = {
    // ---- kept styles --------------------------------------------------------
    overgrownVines(ctx, r, i, light, theme) {
      const t = tick * 0.04, ph = i * 1.8, P = 4;
      const sp0 = spriteCache[0]?.s3, big0 = spriteCache[0]?.s4 || sp0, sp1 = spriteCache[1]?.s3 || sp0;
      const stem = "#4f3832", leafC = theme.altPal ? theme.altPal[2] : "#7bc48a";
      ctx.globalAlpha = 0.94;
      vine(ctx, r.right - 120, r.top - 2, light ? 12 : 24, 0.06, P, stem, leafC, sp0, ph);
      if (light) return;
      vine(ctx, r.right - 2, r.top + 4, 28, Math.PI * 0.52, P, stem, leafC, sp0, ph + 1);
      vine(ctx, r.right, r.top + r.height * 0.36, 15, Math.PI * 0.82, P, stem, leafC, sp1, ph + 2);
      vine(ctx, r.left, r.bottom - 12, 24, -Math.PI * 0.48, P, stem, leafC, sp0, ph + 3);
      vine(ctx, r.left + 8, r.bottom, 18, -0.14, P, stem, leafC, sp1, ph + 4);
      if (big0) {
        draw(ctx, big0, r.right - 24, r.top - 14 + Math.sin(t + ph) * 2);
        draw(ctx, big0, r.left - 12, r.bottom - 20 + Math.cos(t + ph) * 2);
      }
    },

    bambooOvergrown(ctx, r, i, light) {
      const t = tick * 0.04, P = 4;
      const leaf = spriteCache[0]?.s3;
      ctx.globalAlpha = 0.92;
      (light ? [r.right - 2] : [r.left - 4, r.right - 2]).forEach((bx, side) => {
        const segs = light ? 3 : 6;
        const span = Math.min(light ? 120 : 280, r.height * 0.65);
        const y0 = side === 0 && !light ? r.top + 18 : r.bottom - span - 14;
        for (let s = 0; s < segs; s++) {
          const sy = y0 + (span / segs) * s;
          const sw = Math.round(Math.sin(t + s * 0.5 + side) * 2);
          ctx.fillStyle = "#356947";
          ctx.fillRect(Math.round(bx + sw), Math.round(sy), P + 3, span / segs - 3);
          ctx.fillStyle = "#6db884";
          ctx.fillRect(Math.round(bx + sw), Math.round(sy), P, span / segs - 3);
          ctx.fillStyle = "#baf0c4";
          ctx.fillRect(Math.round(bx + sw - 1), Math.round(sy), P + 5, 3);
          if (s % 2 === 1 && leaf) draw(ctx, leaf, bx + (side === 0 && !light ? -16 : 6), sy + 4);
        }
      });
    },

    crimsonOvergrown(ctx, r, i, light) {
      const big0 = spriteCache[0]?.s4, ph = i * 1.8;
      ctx.globalAlpha = 0.92;
      vine(ctx, r.right - 90, r.top, light ? 10 : 20, 0.1, 4, "#5e2528", "#d94645", big0, ph);
      if (!light) vine(ctx, r.left, r.bottom - 16, 20, -Math.PI * 0.45, 4, "#5e2528", "#f28d7b", big0, ph + 2);
    },

    shrineRibbons(ctx, r, i, light) { lanterns(ctx, r, i, light, false); },
    goldFiligree(ctx, r, i, light) { lanterns(ctx, r, i, light, true); },

    // ---- Gilded Wreath: hydrangea garland + skull balloons ------------------
    hydrangeaWreath(ctx, r, i, light) {
      const t = tick * 0.04, ph = i * 1.3, P = 3;
      const x0 = r.left + 10, x1 = light ? r.left + r.width * 0.45 : r.right - 10;
      const sag = light ? 8 : 14;
      const cols = ["#7fd3d8", "#5b8fd6", "#a9e6e6", "#4f74c2", "#c8f2ef"];
      ctx.globalAlpha = 0.96;
      // gold bead chain under the flowers (batched into 2 fills)
      const spanX = Math.max(1, x1 - x0);
      for (let odd = 0; odd < 2; odd++) {
        ctx.fillStyle = odd ? "#e9d24a" : "#b8a12e";
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 9) {
          if ((Math.floor(x / 9) & 1) !== odd) continue;
          const f = (x - x0) / spanX;
          ctx.rect(Math.round(x), Math.round(r.top + Math.sin(f * Math.PI) * sag + 2), P, P);
        }
        ctx.fill();
      }
      // flower clusters along the garland (batched by color: 5 fills instead of ~80)
      for (let cIdx = 0; cIdx < cols.length; cIdx++) {
        ctx.fillStyle = cols[cIdx];
        ctx.beginPath();
        let k = 0;
        for (let x = x0; x <= x1; x += 15, k++) {
          const f = (x - x0) / spanX;
          const y = r.top + Math.sin(f * Math.PI) * sag - 6 + Math.sin(t + k + ph) * 0.8;
          if (k % cols.length === cIdx) pxCirclePath(ctx, x, y, 2.2, P);
          if ((k + 2) % cols.length === cIdx) pxCirclePath(ctx, x + 4, y - 3, 1.2, P);
        }
        ctx.fill();
      }
      ctx.fillStyle = "#eafcff";
      ctx.beginPath();
      for (let x = x0, k = 0; x <= x1; x += 15, k++) {
        const f = (x - x0) / spanX;
        const y = r.top + Math.sin(f * Math.PI) * sag - 6 + Math.sin(t + k + ph) * 0.8;
        ctx.rect(Math.round(x - 1), Math.round(y - 1), P, P);
      }
      ctx.fill();
      ctx.fillStyle = "#e9d24a";
      ctx.beginPath();
      for (let x = x0, k = 0; x <= x1; x += 15, k++) {
        if (k % 3 !== 1) continue;
        const f = (x - x0) / spanX;
        const y = r.top + Math.sin(f * Math.PI) * sag - 6 + Math.sin(t + k + ph) * 0.8;
        ctx.rect(Math.round(x + 5), Math.round(y + 4), P, P);
      }
      ctx.fill();
      if (light) return;
      // skull balloons dangling from the garland
      [[r.left + r.width * 0.42, -1], [r.left + r.width * 0.58, 1]].forEach(([ax, dir], j) => {
        const bob = Math.sin(t * 0.9 + j * 1.7 + ph) * 3;
        const sway = Math.sin(t * 0.6 + j) * 4;
        const sk = big("skull", dir < 0);
        const bx = ax + sway - sk.width / 2;
        const by = r.top + 14 + j * 8 + bob;
        // string
        ctx.fillStyle = "#c3b432";
        const sx = bx + sk.width / 2, sy = by + 2;
        for (let s = 0; s < 10; s++) {
          const f = s / 9;
          ctx.fillRect(Math.round(sx + (ax - sx) * f + Math.sin(f * 3 + t) * 2), Math.round(sy + (r.top + 4 - sy) * f), 2, 4);
        }
        draw(ctx, sk, bx, by);
      });
      // faint gas puffs at the bottom corners
      ctx.globalAlpha = 0.55;
      [[r.left + 4, r.bottom + 2], [r.right - 30, r.bottom + 4]].forEach(([gx, gy], j) => {
        const b = Math.sin(t * 0.7 + j * 2) * 0.4;
        pxCircle(ctx, gx, gy, 2.4 + b, 4, "#9fb431");
        pxCircle(ctx, gx + 12, gy - 6, 1.8 + b, 4, "#d5e862");
        pxCircle(ctx, gx + 22, gy + 2, 1.4, 4, "#6fcfc4");
      });
    },

    // ---- Miku Melody: flowing twin-tails with egg-flower hair clips --------
    mikuTwintails(ctx, r, i, light) {
      if (light) return;
      const t = tick * 0.03, ph = i * 1.4;
      const hair = ["#167a74", "#26a89f", "#46c8bc", "#8ae3d9"];
      const egg = big("eggFlower");
      // one tail per panel, on its outer side, so the pair frames the whole room
      const mid = (cachedViewW || width) / 2;
      const dir = (r.left + r.right) / 2 < mid ? -1 : 1;
      // only panels on the outer edge of the room get a tail (keeps Zen tidy)
      if (dir < 0 ? r.left > 60 : r.right < (cachedViewW || width) - 60) return;
      const ax = dir < 0 ? r.left + 14 : r.right - 14;
      const len = r.height * 0.78;
      ctx.globalAlpha = 0.95;
      for (let lock = 0; lock < 3; lock++) {
        const L = len - lock * 40;
        const steps = Math.min(511, Math.ceil(L / 3));
        for (let st = 0; st <= steps; st++) {
          const f = st / steps;
          // sweeps out from the clip, then falls along the outer edge in soft waves
          const out = Math.sin(Math.min(1, f * 3) * Math.PI * 0.5) * (16 + lock * 5);
          const wave = Math.sin(f * 7 + t + ph + lock * 1.1) * (1 + f * 5);
          strandX[st] = ax + dir * (out + wave);
          strandY[st] = r.top - 2 + f * L;
        }
        strandBuf(ctx, steps + 1, 2, lock === 2 ? hair.slice(1) : hair, 3.6 - lock * 0.8, 0.6);
      }
      ctx.fillStyle = "#f2c4d2";
      ctx.fillRect(Math.round(ax + dir * 9 - 4), Math.round(r.top + 6), 8, 5);
      draw(ctx, egg, ax - egg.width / 2, r.top - egg.height / 2 - 3 + Math.sin(t * 0.8) * 1.2);
      // twinkles drifting beside the tail
      const sp = big("sparkle4");
      [0.3, 0.55].forEach((f, k) => {
        ctx.globalAlpha = Math.max(0, Math.sin(t * 1.3 + k * 2.1 + ph)) * 0.85;
        draw(ctx, sp, ax + dir * 34 - sp.width / 2, r.top + r.height * f);
      });
      ctx.globalAlpha = 1;
    },

    // ---- SOUND ROOM: headphones on the deck with a coiled cord; a cassette on the library --
    soundCable(ctx, r, i) {
      const t = tick * 0.05, ph = i * 1.3;
      const playing = Boolean(window.ShioriRadio?.isPlaying?.());
      if (i === 0) {
        const hp = tinted("headphones");
        const hx = r.left + r.width * 0.55 - hp.width / 2;
        const hy = r.top - hp.height + 22 - (playing ? Math.round(Math.abs(Math.sin(t * 2.2)) * 2) : 0);
        const cordEnd = r.top + r.height * 0.55;
        coil(ctx, [
          { x: hx + 6, y: hy + hp.height - 2 },
          { x: hx - 10, y: r.top },
          { x: r.left + 8, y: r.top },
          { x: r.left - 5, y: r.top + 14 },
          { x: r.left - 5, y: cordEnd },
        ], ph);
        plug(ctx, r.left - 5, cordEnd);
        draw(ctx, hp, hx, hy);
        if (playing) {
          ctx.fillStyle = accent2Hex;
          [-1, 1].forEach((dir) => {
            const cx = dir < 0 ? hx - 4 : hx + hp.width + 4, cy = hy + hp.height - 12;
            for (let k = 0; k < 3; k++) {
              const rad = 6 + k * 5;
              ctx.globalAlpha = Math.max(0, Math.sin(t * 2 - k * 0.9)) * 0.8;
              for (let a = -0.8; a <= 0.81; a += 0.16) {
                ctx.fillRect(Math.round(cx + dir * Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 3, 3);
              }
            }
          });
          ctx.globalAlpha = 1;
        }
      } else if (i === 1) {
        const cas = tinted("cassette");
        const cx = r.left + r.width * 0.5 - cas.width / 2, cy = r.top - cas.height + 16;
        // tape ribbon spilling out of the cassette and down the outer edge
        ctx.fillStyle = "#4a3426";
        for (let d = 0; d < r.height * 0.45; d += 1) {
          const f = d / (r.height * 0.45);
          const x = r.right + 4 + Math.sin(f * 9 + t * 0.6 + ph) * (2 + f * 3);
          ctx.fillRect(Math.round(x), Math.round(r.top + 8 + d), 3, 1);
        }
        ctx.fillRect(Math.round(cx + cas.width - 6), Math.round(r.top + 2), Math.round(r.right - (cx + cas.width - 6) + 6), 3);
        draw(ctx, cas, cx, cy);
        if (playing) {
          [[cx + 15, cy + 13], [cx + 33, cy + 13]].forEach(([rx, ry], k) => {
            const a = t * 2.4 + k;
            ctx.fillStyle = "#f3e9d8";
            ctx.fillRect(Math.round(rx + Math.cos(a) * 3), Math.round(ry + Math.sin(a) * 3), 3, 3);
          });
        }
      }
    },

    // ---- RECALL ROOM: books standing on the card, silk shiori bookmarks -----
    bookmarks(ctx, r, i) {
      const t = tick * 0.04, ph = i * 1.7;
      if (i === 0) {
        const base = r.top + 4;
        let bx = r.left + r.width * 0.4;
        const books = [
          { w: 13, h: 34, c: accentHex },
          { w: 10, h: 27, c: "#e7d8bd" },
          { w: 15, h: 38, c: accent2Hex },
          { w: 11, h: 30, c: shade(accentHex, 0.6) },
          { w: 12, h: 33, c: "#c9a774" },
        ];
        books.forEach((b, k) => {
          book(ctx, bx, base - b.h, b.w, b.h, b.c, k);
          if (k === 2) ribbon(ctx, bx + 5, base - 3, 40, 5, "#d9524a", "#8e2c2a", t + ph, false);
          bx += b.w + 2;
        });
        // a leaning book closing the row
        const lw = 11, lh = 32, lc = shade(accent2Hex, 0.7);
        for (let y = 0; y < lh; y++) {
          const off = Math.floor((lh - y) * 0.45);
          ctx.fillStyle = y < 3 || y > lh - 4 ? shade(accent2Hex, 0.45) : lc;
          ctx.fillRect(Math.round(bx + off), Math.round(base - lh + y), lw, 1);
        }
        // ink stone and brush on the bottom-left corner
        const ix = r.left + 14, iy = r.bottom - 8;
        ctx.fillStyle = "#24222b"; ctx.fillRect(ix, Math.round(iy), 30, 12);
        ctx.fillStyle = "#4a4654"; ctx.fillRect(ix + 3, Math.round(iy + 2), 24, 4);
        ctx.fillStyle = "#0f0e13"; ctx.fillRect(ix + 5, Math.round(iy + 3), 8, 2);
        ctx.fillStyle = "#c9a774"; ctx.fillRect(ix - 6, Math.round(iy - 5), 46, 4);
        ctx.fillStyle = "#1d1b22"; ctx.fillRect(ix + 38, Math.round(iy - 6), 9, 6);
      } else if (i === 1) {
        // a silk bookmark tucked over the top-right corner, hanging down the gap
        const col = accentHex, dark = shade(accentHex, 0.62);
        ctx.fillStyle = dark;
        ctx.fillRect(Math.round(r.right - 26), Math.round(r.top - 3), 30, 7);
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(r.right - 26), Math.round(r.top - 3), 30, 4);
        ribbon(ctx, r.right + 1, r.top + 3, 96, 7, col, dark, t + ph, true);
      }
    },

    // ---- RHYTHM ROOM: morning glories climbing the panels + a moon-phase week --
    rhythmVine(ctx, r, i, light) {
      const ph = i * 1.9;
      const bloom = tinted("asagao");
      const stem = "#45663a", leafC = "#7ab56d";
      ctx.globalAlpha = 0.96;
      if (i === 0) {
        vine(ctx, r.left - 3, r.bottom + 4, 34, -Math.PI * 0.5, 4, stem, leafC, bloom, ph);
        moonWeek(ctx, r, ph);
      } else if (i === 1) {
        vine(ctx, r.right + 3, r.top + 22, 30, Math.PI * 0.5, 4, stem, leafC, bloom, ph);
      } else if (i === 2) {
        vine(ctx, r.right - 70, r.bottom + 3, 16, 0.02, 4, stem, leafC, bloom, ph);
      }
    },

    // ---- Goldfish Dream: a big goldfish over the corner + ring bubbles -----
    goldfishDrape(ctx, r, i, light) {
      const t = tick * 0.04, ph = i * 1.4;
      const fish = big("goldfish");
      ctx.globalAlpha = 0.97;
      const fx = r.left + r.width * 0.5 - fish.width / 2 + Math.sin(t * 0.5 + ph) * 18;
      draw(ctx, fish, fx, r.top - 14 + Math.sin(t + ph) * 2);
      // a trail of tiny ring bubbles rising from its mouth
      for (let b = 0; b < 3; b++) {
        const prog = (tick * 0.01 + b / 3) % 1;
        pxCircle(ctx, fx - 6 - prog * 10, r.top + 4 - prog * 8 + b, 1.2 + (1 - prog), 3, b % 2 ? "#f0dcc4" : "#e8742f");
      }
      if (light) return;
      // concentric ring bubbles stacked at the bottom-left corner (like the artwork)
      const rings = [
        { x: r.left + 6, y: r.bottom - 6, rad: 5, c: ["#6b3a22", "#f0dcc4", "#c95a22", "#2a2420"] },
        { x: r.left + 34, y: r.bottom + 10, rad: 3.6, c: ["#c95a22", "#f0dcc4", "#2a2420"] },
        { x: r.left - 10, y: r.bottom - 38, rad: 2.6, c: ["#2a2420", "#f0dcc4", "#e8742f"] },
        { x: r.left + 18, y: r.bottom - 30 - ((tick * 0.5 + i * 20) % 40), rad: 1.8, c: ["#f0dcc4", "#2a2420"] },
      ];
      rings.forEach((g) => {
        g.c.forEach((col, k) => pxCircle(ctx, g.x, g.y, Math.max(0.6, g.rad - k * (g.rad / g.c.length)), 3, col));
      });
      // a small fry swimming along the bottom edge
      const fry = spriteCache[0]?.s3;
      if (fry) draw(ctx, fry, r.left + r.width * 0.3 + Math.sin(t * 0.7) * 30, r.bottom - 2);
    },

    // ---- Ocean Tide: a leviathan whale resting on top + foam crests --------
    leviathan(ctx, r, i, light) {
      const t = tick * 0.04, ph = i * 1.2;
      const whale = big("whale");
      ctx.globalAlpha = 0.97;
      if (!light || r.width > 300) draw(ctx, whale, r.left + r.width * 0.5 - whale.width / 2 + Math.sin(t * 0.3 + ph) * 14, r.top - 12 + Math.sin(t * 0.7 + ph) * 2);
      if (light) return;
      // foam wave crests curling along the bottom edge (batched into 2 fills)
      ctx.fillStyle = "#3f6fb0";
      ctx.beginPath();
      for (let x = r.left - 8; x < r.right + 8; x += 6) {
        const f = (x - r.left) / r.width;
        const h = 6 + Math.round(Math.max(0, Math.sin(f * 9 + t * 1.3 + ph)) * 9);
        ctx.rect(Math.round(x), Math.round(r.bottom - 2), 6, h);
      }
      ctx.fill();
      ctx.fillStyle = "#e9f2fb";
      ctx.beginPath();
      for (let x = r.left - 8; x < r.right + 8; x += 6) {
        const f = (x - r.left) / r.width;
        const h = 6 + Math.round(Math.max(0, Math.sin(f * 9 + t * 1.3 + ph)) * 9);
        ctx.rect(Math.round(x), Math.round(r.bottom - 4), 6, 3);
        if (h > 12) ctx.rect(Math.round(x + 2), Math.round(r.bottom + h - 4), 4, 3);
      }
      ctx.fill();
      // bubbles drifting up the right edge
      ctx.globalAlpha = 0.8;
      for (let b = 0; b < 4; b++) {
        const prog = (tick * 0.006 + b * 0.25 + i * 0.1) % 1;
        pxCircle(ctx, r.right + 6 + Math.sin(t + b) * 4, r.bottom - prog * r.height * 0.7, b % 2 ? 1.2 : 1.8, 3, "#d8eeff");
      }
    },

    // ---- Cobalt Current: a school of slim fish around the corner + ink wash --
    inkSchool(ctx, r, i, light) {
      const t = tick * 0.06, ph = i * 1.1;
      const fish = big("slimFish", true);
      const n = light ? 4 : 9;
      ctx.globalAlpha = 0.95;
      // a school swimming in a loose wave along the top border
      const span = Math.min(r.width * 0.42, 260);
      const cx = r.left + r.width * 0.5;
      for (let k = 0; k < n; k++) {
        const f = k / (n - 1);
        const fx = cx - span / 2 + f * span + Math.sin(t * 0.8 + k * 1.3) * 4;
        const fy = r.top + Math.sin(f * Math.PI * 2 + t + ph) * 5 + (k % 3) * 4 - 4;
        draw(ctx, fish, fx - fish.width / 2, fy - fish.height / 2);
      }
      if (light) return;
      // ink-wash splashes down the left edge
      const blues = ["#2f6fbe", "#5d9ae0", "#a9cdf2", "#1d4f8f"];
      ctx.globalAlpha = 0.6;
      for (let k = 0; k < 7; k++) {
        const y = r.bottom - 20 - k * 22;
        if (y < r.top + 20) break;
        pxCircle(ctx, r.left - 2 + ((k * 7) % 5) - 2, y, 1.4 + (k % 3) * 0.6, 4, blues[k % blues.length]);
      }
      ctx.globalAlpha = 0.9;
      pxCircle(ctx, r.left + 12, r.bottom + 4, 2.4, 4, "#2f6fbe");
      pxCircle(ctx, r.left + 30, r.bottom + 8, 1.4, 4, "#a9cdf2");
    },

    // ---- Winter Silk (yuki-onna): icy hair, a sleeve hand, hanging crystals --
    yukiOnna(ctx, r, i, light) {
      const t = tick * 0.03, ph = i * 1.6;
      const hair = ["#f2f7ff", "#cfe0fb", "#a9c6f0", "#86aee6"];
      ctx.globalAlpha = 0.9;
      const strands = light ? 3 : 6;
      for (let s = 0; s < strands; s++) {
        const len = (light ? 0.25 : 0.55) * r.height + s * 10;
        for (let k = 0; k < 40; k++) {
          const f = k / 39;
          strandX[k] = r.left - 4 - s * 5 + Math.sin(f * 7 + t + s * 0.7 + ph) * (3 + f * 7);
          strandY[k] = r.top - 6 + f * len;
        }
        strandBuf(ctx, 40, 2, hair, 2.5, 1);
      }
      // hair along the top edge too
      for (let s = 0; s < (light ? 2 : 4); s++) {
        for (let k = 0; k < 40; k++) {
          const f = k / 39;
          strandX[k] = r.left - 2 + f * r.width * 0.32;
          strandY[k] = r.top - 6 - s * 4 + Math.sin(f * 8 + t + s) * 3;
        }
        strandBuf(ctx, 40, 2, hair, 2, 1);
      }
      if (light) return;
      // a pale hand in a lavender sleeve resting over the top edge
      const hand = big("sleeveHand");
      draw(ctx, hand, r.left + r.width * 0.5 - hand.width / 2, r.top - 12 + Math.sin(t * 0.8 + ph) * 1.5);
      // snow crystals hanging on threads from the right edge
      const cr = big("crystal");
      [0.22, 0.42, 0.6].forEach((f, k) => {
        const y = r.top + r.height * f;
        const len = 10 + k * 6;
        ctx.fillStyle = "#b8caf7";
        ctx.fillRect(Math.round(r.right + 6), Math.round(y - len), 1, len);
        ctx.fillRect(Math.round(r.right - 2), Math.round(y - len), 10, 2);
        ctx.globalAlpha = 0.6 + 0.35 * Math.sin(t * 2 + k);
        draw(ctx, cr, r.right + 6 - cr.width / 2 + Math.sin(t + k) * 2, y);
        ctx.globalAlpha = 0.9;
      });
      // lavender hem petals fanning from the bottom-left corner (batched into 3 fills)
      const petals = ["#b9a6e6", "#9d86cf", "#d6c9f2"];
      for (let cIdx = 0; cIdx < 3; cIdx++) {
        ctx.fillStyle = petals[cIdx];
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = Math.PI * 0.55 + k * 0.28;
          const ca = Math.cos(a), sa = Math.sin(a);
          for (let d = 0; d < 7; d++) {
            if ((k + d) % 3 !== cIdx) continue;
            const w = d < 2 ? 1.4 : d < 5 ? 1.9 : 1.2;
            pxCirclePath(ctx, r.left + 10 + ca * d * 6, r.bottom + 4 + sa * d * 4 - d * 2, w, 3);
          }
        }
        ctx.fill();
      }
    },

    // ---- Phantom Dragon: a ghostly tail coiling the corner + darts ----------
    ghostDragon(ctx, r, i, light) {
      const t = tick * 0.035, ph = i * 1.3;
      const teal = ["#2b8a8c", "#3fb3ad", "#6fd8cf", "#a9f0e6", "#dffbf6"];
      ctx.globalAlpha = 0.92;
      const L = light ? 0.4 : 0.75;
      for (let k = 0; k < 70; k++) {
        const f = k / 69;
        // rises from behind the bottom-left corner, curls along the left edge
        strandY[k] = r.bottom + 10 - f * r.height * L;
        strandX[k] = r.left - 6 + Math.sin(f * 5.2 + t + ph) * (16 - f * 6) - (f > 0.85 ? (f - 0.85) * 120 : 0);
      }
      strandBuf(ctx, 70, 2, teal, 9, 1.5);
      // pink fins along the tail
      ctx.fillStyle = "#e87a9a";
      for (let k = 10; k < 60; k += 12) {
        const px0 = strandX[k], py0 = strandY[k];
        for (let s = 0; s < 4; s++) ctx.fillRect(Math.round(px0 + 6 + s * 2), Math.round(py0 - s * 2), 2, s * 2 + 2);
      }
      if (light) return;
      // darts riding the top edge
      const dart = big("dart", true);
      [0.7, 0.84].forEach((f, k) => {
        draw(ctx, dart, r.left + r.width * (f - 0.26), r.top - 8 + Math.sin(t * 1.6 + k * 2 + ph) * 3);
      });
      // will-o'-wisp flickering at the bottom-right
      const fl = Math.sin(t * 3 + ph);
      ctx.globalAlpha = 0.5 + 0.3 * fl;
      pxCircle(ctx, r.right - 8, r.bottom - 6, 2.4, 3, "#bff3ee");
      pxCircle(ctx, r.right - 8, r.bottom - 16 - fl * 2, 1.4, 3, "#e8fffd");
      pxCircle(ctx, r.right - 6, r.bottom - 24 - fl * 3, 0.8, 3, "#ffffff");
    },

    // ---- Kasa Spirit: umbrella yokai on the corner, oak sprays, a clawed hand -
    kasaObake(ctx, r, i, light) {
      const t = tick * 0.035, ph = i * 1.5;
      const kasa = big("kasa");
      ctx.globalAlpha = 0.97;
      const hop = Math.abs(Math.sin(t * 0.9 + ph)) * 5;
      const kx = r.left + r.width * 0.52 - kasa.width / 2;
      draw(ctx, kasa, kx, r.top - 16 - hop);
      // blink: cover the eye occasionally
      if (Math.sin(t * 0.55 + ph) > 0.93) {
        ctx.fillStyle = "#cdbfb0";
        ctx.fillRect(Math.round(kx + 9 * 4), Math.round(r.top - 16 - hop + 4 * 4), 16, 12);
      }
      const oak = spriteCache[0]?.s4;
      vine(ctx, r.left + 4, r.bottom, light ? 10 : 22, -Math.PI * 0.5, 4, "#6d5562", "#b49aa9", oak, ph);
      if (light) return;
      vine(ctx, r.left, r.bottom - 6, 16, -0.08, 4, "#6d5562", "#c9b3c4", oak, ph + 2);
      // gnarled hand gripping the left edge
      const claw = big("claw");
      draw(ctx, claw, r.left - claw.width + 14, r.top + r.height * 0.3 + Math.sin(t * 0.7 + ph) * 2);
    },
  };

  function lanterns(ctx, r, i, light, gold) {
    const t = tick * 0.04, ph = i * 1.8, P = 4;
    const bar = gold ? "#b89448" : "#4a2a26";
    const body = gold ? "#5fa8de" : "#d94b42";
    const glow = gold ? "#fff0b8" : "#ffd275";
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = bar;
    ctx.fillRect(Math.round(r.left + 12), Math.round(r.top - 4), Math.round(r.width - 24), P);
    const base = light ? [r.left + 32, r.right - 32] : [r.left + 32, r.left + 84, r.right - 84, r.right - 32];
    // Lanterns step aside from header text instead of hanging over it
    const hits = (x) => cachedGuards.find((g) => x + 12 > g.x && x - 10 < g.x + g.w && g.y < r.top + 52 && g.y + g.h > r.top);
    const spots = [];
    base.forEach((sx, k) => {
      const leftSide = k < base.length / 2;
      for (let n = 0, g; n < 6 && (g = hits(sx)); n++) sx = leftSide ? g.x + g.w + 14 : g.x - 16;
      if (sx < r.left + 20 || sx > r.right - 20 || hits(sx)) return;
      if (spots.some((o) => Math.abs(o - sx) < 34)) return;
      spots.push(sx);
    });
    spots.forEach((sx, k) => {
      const swing = Math.round(Math.sin(t * 1.1 + k * 1.1 + ph) * 3);
      const cord = k % 2 === 0 ? 4 : 6;
      for (let j = 0; j < cord; j++) px(ctx, sx + Math.round((swing * j) / cord), r.top + j * P, P - 1, bar);
      const lx = sx + swing, ly = r.top + cord * P;
      ctx.globalAlpha = 0.25;
      pxCircle(ctx, lx, ly + 8, 4.2, P, glow);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = bar; ctx.fillRect(Math.round(lx - 6), Math.round(ly), 14, 3);
      ctx.fillStyle = body; ctx.fillRect(Math.round(lx - 8), Math.round(ly + 3), 18, 14);
      ctx.fillStyle = glow; ctx.fillRect(Math.round(lx - 4), Math.round(ly + 6), 10, 8);
      ctx.fillStyle = "#fffaf0"; ctx.fillRect(Math.round(lx - 2), Math.round(ly + 8), 6, 4);
      ctx.fillStyle = bar; ctx.fillRect(Math.round(lx - 6), Math.round(ly + 17), 14, 3);
      px(ctx, lx + Math.round(swing * 0.5), ly + 20, P - 1, glow);
      px(ctx, lx + Math.round(swing * 0.7), ly + 24, P - 1, body);
    });
  }

  function drawPills(theme) {
    if (!fgCtx) return;
    const style = theme.wrap;
    const needsPills = !zenBoost && mode !== "off" && cachedPills.length > 0 && PILL_VINE_WRAPS.has(style);
    if (!needsPills) {
      // Avoid dirtying an empty canvas every frame (saves a full-width GPU drop-shadow pass)
      if (fgHasContent) {
        fgCtx.clearRect(0, 0, width, PILL_H);
        fgHasContent = false;
      }
      return;
    }
    fgCtx.clearRect(0, 0, width, PILL_H);
    fgCtx.globalAlpha = 0.85;
    const leafC = style === "crimsonOvergrown" ? "#e35a52" : style === "kasaObake" ? "#b49aa9" : "#6db884";
    const sp = spriteCache[1]?.s3;
    for (let idx = 0; idx < cachedPills.length; idx++) {
      const p = cachedPills[idx];
      vine(fgCtx, p.left + 18, p.bottom, 10, 0.08, 3, "#4d3832", leafC, sp, idx);
    }
    fgCtx.globalAlpha = 1;
    fgHasContent = true;
  }

  function drawPanelWraps() {
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    if (!wrapsEnabled) {
      if (fgHasContent && fgCtx) { fgCtx.clearRect(0, 0, width, PILL_H); fgHasContent = false; }
      if (activeWrapLayer?.w) activeWrapLayer.ctx.clearRect(0, 0, activeWrapLayer.w, activeWrapLayer.h);
      return;
    }
    drawPills(theme);
    const view = activeViewEl;
    const L = activeWrapLayer;
    if (!view || !L || !L.w) return;
    const ctx = L.ctx;
    ctx.clearRect(0, 0, L.w, L.h);
    if (mode === "off") return;
    const kind = VIEW_WRAPS[view.id];
    if (!kind) return;
    const fn = WRAPS[kind === "theme" ? theme.wrap : kind] || WRAPS.overgrownVines;
    const fullCount = zenBoost ? 3 : 2;
    const limit = Math.min(cachedPanels.length, zenBoost ? 5 : 4);
    const needsClip = cachedPanels.length > 1;
    for (let idx = 0; idx < limit; idx++) {
      const r = cachedPanels[idx];
      // Each piece may hug its own panel but never spills into another panel's
      // content or over page titles.
      // (Panels never overlap each other, so even-odd holes are safe here.
      // Text guards sit inside panels and would cancel those holes out, so
      // they are erased once at the end instead.)
      if (needsClip) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, L.w, L.h);
        for (let j = 0; j < cachedPanels.length; j++) {
          const o = cachedPanels[j];
          if (o !== r) ctx.rect(o.left + 6, o.top + 6, o.width - 12, o.height - 12);
        }
        ctx.clip("evenodd");
      }
      ctx.globalAlpha = 1;
      fn(ctx, r, idx, idx >= fullCount, theme);
      if (needsClip) ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (cachedGuards.length) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      for (let i = 0; i < cachedGuards.length; i++) {
        const g = cachedGuards[i];
        ctx.rect(g.x, g.y, g.w, g.h);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------------
  // Particles + frame scheduling
  // ------------------------------------------------------------------------
  function updateParticles(theme, step) {
    const count = lowPower ? 20 : zenBoost ? MAX_COUNT : 34;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      if (theme.motion === "flutter") {
        p.x += (p.vx + Math.sin(tick * 0.04 + p.seed) * 0.7) * step;
        p.y += p.vy * step;
        if (p.y > height + 28 || p.x > width + 36) resetParticle(p, false);
      } else if (theme.motion === "rise") {
        p.x += (p.vx + Math.sin(tick * 0.035 + p.seed) * 0.5) * step;
        p.y += p.vy * step;
        if (p.y < -36) resetParticle(p, false);
      } else if (theme.motion === "swim") {
        p.x += p.vx * step;
        p.y += Math.sin(tick * 0.04 + p.seed) * 0.5 * step;
        if (p.x > width + 44) resetParticle(p, false);
      } else if (theme.motion === "snow") {
        p.x += (p.vx + Math.sin(tick * 0.025 + p.seed) * 0.4) * step;
        p.y += p.vy * step;
        if (p.y > height + 28) resetParticle(p, false);
      } else {
        p.x += (p.vx + Math.cos(tick * 0.025 + p.seed) * 0.4) * step;
        p.y += p.vy * step;
        if (p.y < -28) resetParticle(p, false);
      }
      if (pointer.active) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 16000 && d2 > 4) {
          const inv = 1 / Math.sqrt(d2);
          p.x += dx * inv * 1.1 * step;
          p.y += dy * inv * 1.1 * step;
        }
      }
    }
  }

  function drawParticles(theme) {
    const count = lowPower ? 20 : zenBoost ? MAX_COUNT : 34;
    const spLen = spriteCache.length;
    if (!spLen) return;
    const alphaMul = zenBoost ? 1.15 : 0.9;
    const isFloat = theme.motion === "float";
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const spObj = spriteCache[p.spriteIdx % spLen];
      if (!spObj) continue;
      const sprite = p.scale === 4 ? spObj.s4 : p.scale === 3 ? spObj.s3 : spObj.s2;
      const pulse = isFloat ? 0.55 + 0.45 * Math.sin(tick * 0.06 + p.seed) : 1;
      bgCtx.globalAlpha = p.alpha * pulse * alphaMul;
      bgCtx.drawImage(sprite, Math.round(p.x), Math.round(p.y));
    }
    bgCtx.globalAlpha = 1;
  }

  function drawPixelScene(step, interval) {
    const theme = THEMES[pixelThemeKey] || THEMES.sakura;
    updateParticles(theme, step);
    // The background canvas sits *behind* backdrop-filter: blur panels at 0.5x pixel
    // scale (2px grid), so repainting it every 2nd tick (~30-36fps) during 60+fps runs
    // halves GPU blur recompositing while keeping pixel wraps at full 60+fps.
    const drawBg = panelsDirty || interval >= 29 || pointer.active || (frameCount & 1) === 0;
    if (drawBg) {
      drawBigBackgroundWorld(bgCtx, theme);
      drawParticles(theme);
    }
    drawPanelWraps();
    panelsDirty = false;
  }

  function drawFlow(step) {
    bgCtx.fillStyle = "rgba(14, 14, 18, 0.14)";
    bgCtx.fillRect(0, 0, width, height);
    bgCtx.lineWidth = 1.3;
    const count = lowPower ? 20 : zenBoost ? MAX_COUNT : 36;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const px0 = p.x, py0 = p.y;
      const a = Math.sin(p.x * 0.004 + tick * 0.008) * 2 + Math.cos(p.y * 0.004 - tick * 0.006) * 2 + p.seed;
      p.x += Math.cos(a) * 0.95 * step;
      p.y += Math.sin(a) * 0.95 * step;
      bgCtx.strokeStyle = i % 3 === 0 ? accent2Hex : accentHex;
      bgCtx.globalAlpha = p.alpha * 0.65;
      bgCtx.beginPath();
      bgCtx.moveTo(px0, py0);
      bgCtx.lineTo(p.x, p.y);
      bgCtx.stroke();
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) resetParticle(p, true);
    }
    bgCtx.globalAlpha = 1;
    drawPanelWraps();
    panelsDirty = false;
  }

  function drawNodes(step) {
    bgCtx.clearRect(0, 0, width, height);
    const count = lowPower ? 20 : zenBoost ? MAX_COUNT : 36;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.x += (p.vx || 0.35) * step;
      p.y += (p.vy || 0.25) * step;
      if (p.x < 0 || p.x > width) p.vx = -(p.vx || 0.35);
      if (p.y < 0 || p.y > height) p.vy = -(p.vy || 0.25);
      bgCtx.fillStyle = i % 3 === 0 ? accent2Hex : accentHex;
      bgCtx.globalAlpha = p.alpha * 0.8;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.size + 0.5, 0, Math.PI * 2);
      bgCtx.fill();
      for (let j = i + 1; j < count; j++) {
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
    panelsDirty = false;
  }

  // Intervals include ~3-4ms tolerance so 60/120/144Hz monitors lock cleanly onto
  // an even VSync multiple without 3:2 frame-pacing judder.
  function frameInterval() {
    if (!windowFocused) return 62; // ~15fps while another app has focus
    if (lowPower || fpsMode === "low") return 46; // ~20fps on battery / low-power mode
    if (fpsMode === "balanced") return 29; // ~30fps balanced cap
    if (performance.now() - lastInput > 60000) return 29; // ~30fps when sitting still focusing
    return 13; // ~60fps on 60/120Hz, ~72fps on 144Hz — silky smooth active animation
  }

  function loop(now) {
    if (paused || mode === "off") { rafId = null; return; }
    rafId = requestAnimationFrame(loop);
    const interval = frameInterval();
    if (lastFrameTime && now - lastFrameTime < interval) return;
    const dt = lastFrameTime ? Math.min(100, Math.max(4, now - lastFrameTime)) : 16.7;
    lastFrameTime = now;
    const step = dt / 50; // steady 20 animation ticks/sec at any FPS
    tick += step;
    frameCount += 1;
    if (now - lastMeasureTime > 6000) measurePanels();
    if (mode === "pixel") drawPixelScene(step, interval);
    else if (mode === "flow") drawFlow(step);
    else drawNodes(step);
  }

  function start() {
    if (!bgCanvas || paused || mode === "off" || rafId) return;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function clearAll() {
    bgCtx?.clearRect(0, 0, width, height);
    if (fgCtx) { fgCtx.clearRect(0, 0, width, PILL_H); fgHasContent = false; }
    wrapLayers.forEach((L) => L.ctx.clearRect(0, 0, L.canvas.width, L.canvas.height));
  }

  function setMode(next) {
    if (!MODES.includes(next)) return mode;
    mode = next;
    localStorage.setItem(STORAGE_KEY, mode);
    resize();
    clearAll();
    panelsDirty = true;
    if (mode === "off") stop();
    else start();
    return mode;
  }

  const cycleMode = () => setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]);

  function setSceneTheme(accent, accent2, themeKey) {
    accentHex = accent || "#c9d858";
    accent2Hex = accent2 || "#69d1c5";
    pixelThemeKey = THEMES[themeKey] ? themeKey : "sakura";
    Object.keys(tintCache).forEach((k) => delete tintCache[k]);
    rebuildSprites();
    clearAll();
    for (let i = 0; i < MAX_COUNT; i++) resetParticle(particles[i], true);
    measurePanels();
  }

  function setZenBoost(on) {
    zenBoost = Boolean(on);
    if (zenBoost && mode === "off") setMode("pixel");
    requestAnimationFrame(() => setTimeout(measurePanels, 70));
  }

  function setPaused(val) {
    paused = Boolean(val);
    if (paused) stop();
    else start();
  }

  function setLowPower(on) {
    if (lowPower === Boolean(on)) return;
    lowPower = Boolean(on);
    resize();
  }

  function setFpsMode(next) {
    if (next === "smooth" || next === "balanced" || next === "low") fpsMode = next;
  }

  function setWrapsEnabled(on) {
    wrapsEnabled = Boolean(on);
    if (!wrapsEnabled) {
      if (fgCtx) { fgCtx.clearRect(0, 0, width, PILL_H); fgHasContent = false; }
      wrapLayers.forEach((L) => L.ctx.clearRect(0, 0, L.canvas.width, L.canvas.height));
    }
    panelsDirty = true;
  }

  function init(bgEl, fgEl) {
    bgCanvas = bgEl;
    fgCanvas = fgEl || null;
    if (!bgCanvas) return;
    bgCtx = bgCanvas.getContext("2d");
    fgCtx = fgCanvas ? fgCanvas.getContext("2d") : null;
    document.querySelectorAll(".view").forEach((view) => {
      const canvas = document.createElement("canvas");
      canvas.className = "wrap-canvas";
      canvas.width = 1;
      canvas.height = 1;
      canvas.setAttribute("aria-hidden", "true");
      view.appendChild(canvas);
      wrapLayers.set(view, { view, canvas, ctx: canvas.getContext("2d"), w: 0, h: 0, dpr: 0 });
    });
    rebuildSprites();
    resize();
    // Re-measure when any panel changes size (content loads, window resizes, tiling)
    let measureQueued = false;
    const ro = new ResizeObserver(() => {
      if (measureQueued) return;
      measureQueued = true;
      requestAnimationFrame(() => { measureQueued = false; measurePanels(); });
    });
    document.querySelectorAll(".shoji-panel").forEach((el) => ro.observe(el));

    window.addEventListener("resize", resize, { passive: true });
    const wake = () => { lastInput = performance.now(); };
    ["pointerdown", "keydown", "wheel"].forEach((ev) => window.addEventListener(ev, wake, { passive: true, capture: true }));
    window.addEventListener("pointermove", (e) => {
      lastInput = performance.now();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { pointer.active = false; }, { passive: true });
    window.addEventListener("focus", () => { windowFocused = true; });
    window.addEventListener("blur", () => { windowFocused = false; });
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
    setLowPower,
    setFpsMode,
    setWrapsEnabled,
    refreshPanels: measurePanels,
    getMode: () => mode,
  };
})();

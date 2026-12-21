// Shiori Garden — High-Render Pixel Art + Colored ASCII Living Bonsai Courtyard.
// Your bonsai grows peacefully with real accumulated focus hours (never withers, zero guilt).
// Harmonizes its sky, moonlit highlights, and fireflies with the active Shiori theme mode.
window.ShioriGarden = (() => {
  const { bus, state, $, toast } = window.Shiori;
  const storage = window.ShioriStorage;
  const scenes = window.SHIORI_SCENES;

  const SPECIES = [
    {
      id: "sakura",
      name: "Sakura",
      jp: "桜 · Cherry",
      unlockMins: 0,
      desc: "Soft spring cherry blossoms drifting over mossy stone",
      barkDark: "#24171e",
      barkMid: "#4d313c",
      barkLit: "#875a66",
      barkRim: "#edb8ca",
      canopyGlow: "#a84a6b",
      leafBack: "#692c46",
      leafMid: "#db7698",
      leafBright: "#f9bad0",
      leafSpark: "#fff2f7",
      petalColors: ["#f9bad0", "#ffe0eb", "#e682a4", "#fff6f9"],
      glyphsBack: ["@", "%", "#", "o"],
      glyphsMid: ["✿", "❀", "*", "%", "o"],
      glyphsFront: ["✿", "❀", "·", "*", "°"],
      potBody: "#2d2838",
      potRim: "#5c536e",
      potGlaze: "#9485ad",
      hanging: false,
    },
    {
      id: "pine",
      name: "Kuromatsu",
      jp: "黒松 · Black Pine",
      unlockMins: 120, // 2h
      desc: "Timeless Kyoto black pine with weathered bark & jade clouds",
      barkDark: "#211a15",
      barkMid: "#4e3d31",
      barkLit: "#856c57",
      barkRim: "#ccb497",
      canopyGlow: "#2a694c",
      leafBack: "#18382b",
      leafMid: "#347555",
      leafBright: "#6eb889",
      leafSpark: "#c0f0c8",
      petalColors: ["#6eb889", "#9cd9ab", "#4b8c66"],
      glyphsBack: ["#", "▲", "%", "="],
      glyphsMid: ["▲", "^", "*", "#", '"'],
      glyphsFront: ["^", "*", "·", "'", "▲"],
      potBody: "#222c2a",
      potRim: "#445c55",
      potGlaze: "#719c8f",
      hanging: false,
    },
    {
      id: "maple",
      name: "Momiji",
      jp: "紅葉 · Autumn Maple",
      unlockMins: 300, // 5h
      desc: "Glowing crimson & molten-gold Japanese maple in crisp twilight",
      barkDark: "#291914",
      barkMid: "#593628",
      barkLit: "#945f46",
      barkRim: "#e8b489",
      canopyGlow: "#b83525",
      leafBack: "#631919",
      leafMid: "#cf412b",
      leafBright: "#f58a38",
      leafSpark: "#ffd975",
      petalColors: ["#eb4d36", "#f7973e", "#ffd56b", "#c7322c"],
      glyphsBack: ["@", "%", "#", "*"],
      glyphsMid: ["❖", "*", "✦", "%", "+"],
      glyphsFront: ["✦", "❖", "*", "·", "°"],
      potBody: "#2c2020",
      potRim: "#61423e",
      potGlaze: "#9e685e",
      hanging: false,
    },
    {
      id: "wisteria",
      name: "Fuji",
      jp: "藤 · Wisteria",
      unlockMins: 600, // 10h
      desc: "Cascading moonlit lavender racemes swaying like silk ribbons",
      barkDark: "#201a29",
      barkMid: "#473b5c",
      barkLit: "#7c6c99",
      barkRim: "#d0c2f2",
      canopyGlow: "#654bb3",
      leafBack: "#36275c",
      leafMid: "#8066cc",
      leafBright: "#bfa8fa",
      leafSpark: "#f2ecff",
      petalColors: ["#bfa8fa", "#e2d6ff", "#9076db", "#f7f2ff"],
      glyphsBack: ["@", "%", "*", ":"],
      glyphsMid: ["✿", "o", ":", ";", "*"],
      glyphsFront: ["✿", "·", "°", "*", "o"],
      potBody: "#222036",
      potRim: "#4a4575",
      potGlaze: "#7e77ba",
      hanging: true,
    },
  ];

  const STAGES = [
    { idx: 0, name: "Seedling", jp: "芽生え", minMins: 0, growth: 0.24, desc: "A tender shoot awakening in quiet soil" },
    { idx: 1, name: "Sprout", jp: "若木", minMins: 30, growth: 0.44, desc: "First graceful curves reaching toward the eaves" },
    { idx: 2, name: "Sapling", jp: "成木", minMins: 120, growth: 0.65, desc: "Exposed nebari roots & layered foliage clouds" },
    { idx: 3, name: "Blossoming", jp: "満開", minMins: 300, growth: 0.84, desc: "Full cascading canopy as courtyard koi awaken" },
    { idx: 4, name: "Ancient Sanctuary", jp: "神木", minMins: 720, growth: 1.0, desc: "Centuries-old living sanctuary glowing with fireflies" },
  ];

  const TEND_WHISPERS = [
    "Cool spring water settles softly into the moss…",
    "The glass fūrin chimes as a gentle breeze passes…",
    "Golden fireflies drift upward through the canopy…",
    "Tiny ripples cross the koi pond beneath the moon…",
    "Quiet care, one unhurried breath at a time…",
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const h = String(hex || "#8ecae6").replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    if (Number.isNaN(n)) return [142, 202, 230];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  // ---- DOM & State ---------------------------------------------------------
  const canvas = $("garden-canvas");
  const speciesRow = $("garden-species-row");
  const stageBadge = $("garden-stage-badge");
  const stageTitle = $("garden-stage-title");
  const stageDesc = $("garden-stage-desc");
  const hoursLabel = $("garden-hours-label");
  const nextLabel = $("garden-next-label");
  const progressFill = $("garden-progress-fill");
  const previewSlider = $("garden-preview-slider");
  const previewToggle = $("garden-preview-toggle");
  const previewValue = $("garden-preview-value");
  const tendBtn = $("garden-tend-btn");
  const whisperEl = $("garden-whisper");

  if (!canvas) return { refresh: () => {}, pause: () => {} };
  const ctx = canvas.getContext("2d", { alpha: false });

  let selectedSpeciesId = storage.getPrefs().gardenSpecies || "sakura";
  let previewMode = false;
  let previewGrowth = 0.88;
  let totalMinutes = 0;
  let rafId = null;
  let lastFrame = 0;
  let simTime = 0;
  let tendPulse = 0;
  let tendWhisperIdx = 0;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let cachedTreeKey = "";
  let treeData = null;

  // Offscreen static courtyard cache (sky, moon, misty ASCII mountains, pond bank, eaves)
  let bgCache = null;
  let bgCacheKey = "";

  const petals = [];
  const fireflies = [];
  const droplets = [];
  const ripples = [];
  const stars = [];
  const koiList = [
    { phase: 0.2, speed: 0.34, rx: 0.32, ry: 0.28, body: "#f06843", spot: "#fff6ec", fin: "#ffd2a6", size: 1.08 },
    { phase: 2.8, speed: -0.27, rx: 0.26, ry: 0.22, body: "#f7c759", spot: "#fff7dc", fin: "#ffe39c", size: 0.92 },
    { phase: 4.9, speed: 0.22, rx: 0.21, ry: 0.31, body: "#f5f1eb", spot: "#de493c", fin: "#f0b4a8", size: 0.84 },
  ];

  (() => {
    const rnd = mulberry32(40991);
    for (let i = 0; i < 58; i++) {
      stars.push({
        x: rnd(),
        y: 0.04 + rnd() * 0.48,
        r: rnd() < 0.25 ? 2 : 1,
        tw: rnd() * Math.PI * 2,
        sp: 0.9 + rnd() * 2.1,
      });
    }
  })();

  function getSpecies(id = selectedSpeciesId) {
    return SPECIES.find((s) => s.id === id) || SPECIES[0];
  }

  function realStageFor(mins) {
    let st = STAGES[0];
    for (const s of STAGES) if (mins >= s.minMins) st = s;
    return st;
  }

  function realGrowthFor(mins) {
    if (mins <= 0) return 0.24;
    if (mins < 30) return 0.24 + (mins / 30) * 0.20;
    if (mins < 120) return 0.44 + ((mins - 30) / 90) * 0.21;
    if (mins < 300) return 0.65 + ((mins - 120) / 180) * 0.19;
    if (mins < 720) return 0.84 + ((mins - 300) / 420) * 0.16;
    return 1.0;
  }

  function stageForGrowth(g) {
    if (g < 0.35) return STAGES[0];
    if (g < 0.56) return STAGES[1];
    if (g < 0.76) return STAGES[2];
    if (g < 0.94) return STAGES[3];
    return STAGES[4];
  }

  function activeGrowth() {
    return previewMode ? previewGrowth : realGrowthFor(totalMinutes);
  }

  function formatHours(mins) {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  // Pre-render static courtyard backdrop + pot + gnarled ASCII trunk/branches
  // into bgCache so each animation frame only draws dynamic swaying foliage,
  // koi, lantern flame, petals, and fireflies (keeps CPU fan-silent!).
  function ensureBgCache() {
    ensureTree();
    const s = scenes[state.sceneIdx] || scenes[0];
    const sp = getSpecies();
    const g = activeGrowth();
    const key = `${s.id}:${cachedTreeKey}:${dpr}`;
    if (bgCache && bgCacheKey === key) return;
    bgCacheKey = key;

    if (!bgCache) bgCache = document.createElement("canvas");
    bgCache.width = Math.max(1, Math.round(W * dpr));
    bgCache.height = Math.max(1, Math.round(H * dpr));
    const bctx = bgCache.getContext("2d", { alpha: false });
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sc = Math.min(W * 0.00108, H * 0.00168);
    const px = Math.max(2, Math.round(Math.min(W, H) / 210));
    const potCx = W * 0.52;

    // 1. Deep Atmospheric Sky harmonized with active Shiori mode
    const skyGrad = bctx.createLinearGradient(0, 0, 0, H * 0.78);
    skyGrad.addColorStop(0, "#090b12");
    skyGrad.addColorStop(0.48, s.bgTint || "#131722");
    skyGrad.addColorStop(1, "#161924");
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, W, H);

    // Theme canopy aura behind center courtyard
    const aura = bctx.createRadialGradient(potCx, H * 0.45, 20, potCx, H * 0.45, Math.max(W, H) * 0.48);
    aura.addColorStop(0, rgba(s.accent, 0.16));
    aura.addColorStop(0.52, rgba(s.accent2 || s.accent, 0.06));
    aura.addColorStop(1, "rgba(0,0,0,0)");
    bctx.fillStyle = aura;
    bctx.fillRect(0, 0, W, H);

    // 2. Unobstructed Glowing Crescent Moon in upper-right-center sky!
    const moonX = W * 0.72;
    const moonY = H * 0.17;
    const moonR = Math.max(18, Math.min(34, W * 0.029));
    const moonHalo = bctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.5);
    moonHalo.addColorStop(0, rgba(s.accent2 || "#f7e8c8", 0.30));
    moonHalo.addColorStop(0.45, rgba(s.accent, 0.10));
    moonHalo.addColorStop(1, "rgba(0,0,0,0)");
    bctx.fillStyle = moonHalo;
    bctx.beginPath();
    bctx.arc(moonX, moonY, moonR * 4.5, 0, Math.PI * 2);
    bctx.fill();

    bctx.fillStyle = "#fff7e5";
    bctx.beginPath();
    bctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = s.bgTint || "#131722";
    bctx.beginPath();
    bctx.arc(moonX + moonR * 0.38, moonY - moonR * 0.14, moonR * 0.86, 0, Math.PI * 2);
    bctx.fill();

    // 3. Distant Misty Colored-ASCII Mountain Ridge (baked once per scene/resize!)
    bctx.save();
    bctx.font = `${Math.max(10, Math.round(11 * sc))}px "Cascadia Code", Consolas, monospace`;
    bctx.textAlign = "center";
    bctx.textBaseline = "middle";
    const ridgeBaseY = H * 0.68;
    const stepX = Math.max(12, Math.round(13.5 * sc));
    const mGlyphs = ["▲", "∧", "░", "▒", "~", "·"];
    for (let x = stepX * 0.5; x < W; x += stepX) {
      const nx = x / W;
      const h1 = (Math.sin(nx * 5.1 + 0.5) * 0.5 + 0.5) * H * 0.145 + (Math.cos(nx * 10.8) * 0.5 + 0.5) * H * 0.045;
      const topY = ridgeBaseY - h1;
      for (let y = topY; y < ridgeBaseY; y += stepX * 0.82) {
        const frac = (y - topY) / Math.max(1, ridgeBaseY - topY);
        const gi = Math.min(mGlyphs.length - 1, Math.floor(frac * 4 + (x % 3 === 0 ? 0 : 1)));
        const alpha = (1 - frac * 0.72) * 0.24;
        bctx.fillStyle = frac < 0.22 ? rgba(s.accent2 || "#a8cde4", alpha * 1.35) : rgba(s.accent, alpha);
        bctx.fillText(mGlyphs[gi], x, y);
      }
    }
    bctx.restore();

    // 4. Courtyard Ground & Koi Pond Basin
    const groundY = H * 0.69;
    const gGrad = bctx.createLinearGradient(0, groundY, 0, H);
    gGrad.addColorStop(0, "#101624");
    gGrad.addColorStop(0.55, "#0d1320");
    gGrad.addColorStop(1, "#080b13");
    bctx.fillStyle = gGrad;
    bctx.fillRect(0, groundY, W, H - groundY);

    // Subtle raked Zen sand lines across ground
    bctx.strokeStyle = "rgba(246, 232, 206, 0.035)";
    bctx.lineWidth = 1;
    for (let y = groundY + 8; y < H; y += 9) {
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(W, y);
      bctx.stroke();
    }

    const pondCx = W * 0.26;
    const pondCy = H * 0.84;
    const pondRx = W * 0.21;
    const pondRy = H * 0.105;

    bctx.fillStyle = "rgba(38, 42, 54, 0.86)";
    bctx.beginPath();
    bctx.ellipse(pondCx, pondCy, pondRx + px * 4, pondRy + px * 3, 0, 0, Math.PI * 2);
    bctx.fill();

    const waterGrad = bctx.createRadialGradient(pondCx, pondCy - pondRy * 0.2, 6, pondCx, pondCy, pondRx);
    waterGrad.addColorStop(0, rgba(s.accent, 0.24));
    waterGrad.addColorStop(0.55, "#0e1d30");
    waterGrad.addColorStop(1, "#08101c");
    bctx.fillStyle = waterGrad;
    bctx.beginPath();
    bctx.ellipse(pondCx, pondCy, pondRx, pondRy, 0, 0, Math.PI * 2);
    bctx.fill();

    // Stepping stones & moss accents around pond edge
    const stones = [
      [pondCx - pondRx * 0.85, pondCy + pondRy * 0.32, 16, 8],
      [pondCx + pondRx * 0.78, pondCy + pondRy * 0.54, 22, 9],
      [pondCx + pondRx * 0.96, pondCy - pondRy * 0.24, 15, 7],
    ];
    stones.forEach(([sx, sy, sw, sh]) => {
      bctx.fillStyle = "#343948";
      bctx.fillRect(Math.round(sx - sw * 0.5), Math.round(sy - sh * 0.5), Math.round(sw), Math.round(sh));
      bctx.fillStyle = "#4c5468";
      bctx.fillRect(Math.round(sx - sw * 0.4), Math.round(sy - sh * 0.5), Math.round(sw * 0.8), Math.round(sh * 0.35));
      bctx.fillStyle = "#4c7a56";
      bctx.fillRect(Math.round(sx - sw * 0.25), Math.round(sy - sh * 0.62), Math.round(sw * 0.45), Math.round(sh * 0.26));
    });

    // Architectural Cedar Eaves & subtle shoji side columns
    bctx.fillStyle = "#15121a";
    bctx.fillRect(0, 0, W, px * 4);
    bctx.fillStyle = "#282230";
    bctx.fillRect(0, px * 4, W, Math.round(px * 1.5));
    bctx.fillStyle = "rgba(18, 15, 23, 0.72)";
    bctx.fillRect(0, 0, px * 3, H);
    bctx.fillRect(W - px * 3, 0, px * 3, H);

    // 5. Bake Display Stand (Kadan), Glazed Tokonoma Ceramic Pot & Moss Mound
    const tPotCx = treeData.potCx;
    const tPotTopY = treeData.potTopY;
    const tSc = treeData.scale;
    const potW = (126 + g * 34) * tSc;
    const potH = (38 + g * 8) * tSc;
    const bRect = (x, y, w, h, c) => { bctx.fillStyle = c; bctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

    bctx.fillStyle = "rgba(4, 5, 10, 0.55)";
    bctx.beginPath();
    bctx.ellipse(tPotCx, tPotTopY + potH + px * 8, potW * 0.72, px * 5, 0, 0, Math.PI * 2);
    bctx.fill();

    const standW = potW * 1.18;
    const standY = tPotTopY + potH + px * 1.5;
    bRect(tPotCx - standW * 0.5, standY, standW, px * 3.5, "#261b18");
    bRect(tPotCx - standW * 0.48, standY, standW * 0.96, px * 1.2, "#4a352e");
    bRect(tPotCx - standW * 0.42, standY + px * 3.5, px * 4, px * 5, "#1c1311");
    bRect(tPotCx + standW * 0.42 - px * 4, standY + px * 3.5, px * 4, px * 5, "#1c1311");

    bctx.fillStyle = sp.potBody;
    bctx.beginPath();
    bctx.moveTo(tPotCx - potW * 0.5, tPotTopY);
    bctx.lineTo(tPotCx + potW * 0.5, tPotTopY);
    bctx.lineTo(tPotCx + potW * 0.41, tPotTopY + potH);
    bctx.lineTo(tPotCx - potW * 0.41, tPotTopY + potH);
    bctx.closePath();
    bctx.fill();

    bRect(tPotCx - potW * 0.54, tPotTopY - px * 2, potW * 1.08, px * 4, sp.potRim);
    bRect(tPotCx - potW * 0.52, tPotTopY - px * 2, potW * 0.65, px * 1.5, sp.potGlaze);
    bRect(tPotCx - potW * 0.36, tPotTopY + px * 4, px * 4, potH - px * 8, rgba(sp.potGlaze, 0.35));
    bRect(tPotCx - px * 2.5, tPotTopY + potH * 0.4, px * 5, px * 5, rgba(s.accent2 || "#e8c49a", 0.34));

    bctx.fillStyle = "#294732";
    bctx.beginPath();
    bctx.ellipse(tPotCx, tPotTopY - px * 1.2, potW * 0.47, px * 5.2, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = "#46754f";
    bctx.beginPath();
    bctx.ellipse(tPotCx - potW * 0.08, tPotTopY - px * 2.2, potW * 0.34, px * 3.4, 0, 0, Math.PI * 2);
    bctx.fill();
    for (let i = -3; i <= 3; i++) {
      bRect(
        tPotCx + i * (potW * 0.11),
        tPotTopY - px * (1.8 + Math.abs(i % 2)),
        px * 1.6,
        px * 1.2,
        sp.petalColors[Math.abs(i) % sp.petalColors.length]
      );
    }

    // 6. Bake volumetric canopy under-glow pads + back shadow ASCII + gnarled ASCII trunk!
    for (const c of treeData.canopyCenters) {
      const padGrad = bctx.createRadialGradient(c.x, c.y - c.ry * 0.15, c.rx * 0.1, c.x, c.y, c.rx * 1.12);
      padGrad.addColorStop(0, rgba(sp.canopyGlow, 0.42));
      padGrad.addColorStop(0.65, rgba(sp.leafBack, 0.22));
      padGrad.addColorStop(1, "rgba(0,0,0,0)");
      bctx.fillStyle = padGrad;
      bctx.beginPath();
      bctx.ellipse(c.x, c.y, c.rx * 1.1, c.ry * 1.05, 0, 0, Math.PI * 2);
      bctx.fill();
    }

    bctx.textAlign = "center";
    bctx.textBaseline = "middle";
    bctx.fillStyle = sp.leafBack;
    bctx.font = `${Math.max(9, Math.round(10 * tSc))}px "Cascadia Code", Consolas, monospace`;
    for (const f of treeData.foliageBack) {
      bctx.fillText(f.glyph, f.x, f.y);
    }

    bctx.save();
    bctx.lineCap = "round";
    bctx.strokeStyle = sp.barkDark;
    for (const b of treeData.branchStrokes) {
      bctx.lineWidth = Math.max(2, (b.rStart + b.rEnd) * 0.72);
      bctx.beginPath();
      bctx.moveTo(b.x0, b.y0);
      bctx.quadraticCurveTo(b.cx, b.cy, b.x1, b.y1);
      bctx.stroke();
    }
    bctx.restore();

    bctx.font = `600 ${Math.max(9, Math.round(10 * tSc))}px "Cascadia Code", Consolas, monospace`;
    for (const c of treeData.barkCells) {
      bctx.fillStyle =
        c.tone === "dark" ? sp.barkDark
        : c.tone === "lit" ? sp.barkLit
        : c.tone === "rim" ? sp.barkRim
        : sp.barkMid;
      bctx.fillText(c.glyph, c.x, c.y);
    }
  }

  // ---- High-Render Botanical Tree Builder ----------------------------------
  function buildBonsaiTree(species, growth, w, h) {
    const seedMap = { sakura: 1031, pine: 2087, maple: 3191, wisteria: 4423 };
    const rnd = mulberry32((seedMap[species.id] || 1031) + Math.round(growth * 50) * 17);

    const potCx = w * 0.52;
    const potTopY = h * 0.75;
    // Balanced scale so even 100% Ancient Sanctuary sits majestically with clear sky headroom!
    const scale = Math.min(w * 0.00095, h * 0.00148);
    const g = Math.max(0.22, Math.min(1.0, growth));

    const branchStrokes = [];
    const barkCells = [];
    const foliageBack = [];
    const foliageMid = [];
    const foliageFront = [];
    const hangingVines = [];
    const canopyCenters = [];

    const BARK_GLYPHS_DARK = ["@", "#", "M", "W"];
    const BARK_GLYPHS_MID = ["#", "%", "*", "=", "~"];
    const BARK_GLYPHS_LIT = ["%", "+", ":", "·", "~"];

    function sampleBranch(x0, y0, cx, cy, x1, y1, rStart, rEnd, depth) {
      branchStrokes.push({ x0, y0, cx, cy, x1, y1, rStart, rEnd, depth });
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const stepPx = Math.max(5, 6.8 * scale);
      const steps = Math.max(5, Math.ceil(dist / stepPx));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
        const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
        const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
        const dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const rad = rStart + (rEnd - rStart) * t;
        const across = Math.max(1, Math.round((rad * 1.75) / (5.8 * scale)));

        for (let k = -across; k <= across; k++) {
          const frac = across === 0 ? 0 : k / across;
          const px = x + nx * frac * rad * 0.85;
          const py = y + ny * frac * rad * 0.85;
          // Moonlit upper-right rim + warm lantern accent
          const litDot = frac * 0.72 - (ny < 0 ? 0.25 : 0);
          let tone = "mid";
          let glyph = BARK_GLYPHS_MID[Math.floor(rnd() * BARK_GLYPHS_MID.length)];
          if (litDot > 0.56) {
            tone = "rim";
            glyph = BARK_GLYPHS_LIT[Math.floor(rnd() * BARK_GLYPHS_LIT.length)];
          } else if (litDot > 0.12) {
            tone = "lit";
            glyph = BARK_GLYPHS_MID[Math.floor(rnd() * BARK_GLYPHS_MID.length)];
          } else if (litDot < -0.35) {
            tone = "dark";
            glyph = BARK_GLYPHS_DARK[Math.floor(rnd() * BARK_GLYPHS_DARK.length)];
          }
          barkCells.push({
            x: px,
            y: py,
            tone,
            glyph,
            sway: Math.max(0, (potTopY - py) / (h * 0.52)),
          });
        }
      }
    }

    function addFoliageCloud(cx, cy, rx, ry, density = 1) {
      canopyCenters.push({ x: cx, y: cy, rx, ry });
      const count = Math.round((rx * ry) / (44 * scale * scale) * density * (0.85 + g * 0.5));
      for (let i = 0; i < count; i++) {
        const ang = rnd() * Math.PI * 2;
        const rr = Math.pow(rnd(), 0.55);
        const lx = Math.cos(ang) * rx * rr;
        const ly = Math.sin(ang) * ry * rr * (Math.sin(ang) > 0 ? 0.72 : 1.04);
        const px = cx + lx;
        const py = cy + ly;
        const ny = ly / Math.max(1, ry);
        const nx = lx / Math.max(1, rx);
        const light = -ny * 0.62 + nx * 0.32 + (rnd() - 0.5) * 0.44;
        const phase = rnd() * Math.PI * 2;
        const swayAmp = (2.0 + rnd() * 3.4) * scale;
        const big = rnd() < 0.45;

        if (light < -0.14) {
          foliageBack.push({
            x: px, y: py,
            glyph: species.glyphsBack[Math.floor(rnd() * species.glyphsBack.length)],
            phase, swayAmp, big,
          });
        } else if (light < 0.36) {
          foliageMid.push({
            x: px, y: py,
            glyph: species.glyphsMid[Math.floor(rnd() * species.glyphsMid.length)],
            phase, swayAmp, big,
          });
        } else {
          foliageFront.push({
            x: px, y: py,
            glyph: species.glyphsFront[Math.floor(rnd() * species.glyphsFront.length)],
            spark: light > 0.7 && rnd() < 0.45,
            phase, swayAmp, big,
          });
        }
      }

      if (species.hanging && g >= 0.42) {
        const vineCount = Math.max(4, Math.round((rx / (13 * scale)) * (0.65 + g * 0.7)));
        for (let v = 0; v < vineCount; v++) {
          const vx = cx + (rnd() * 1.65 - 0.82) * rx;
          const vy = cy + ry * (0.18 + rnd() * 0.45);
          const vLen = (30 + rnd() * 58) * scale * g;
          const segs = Math.max(4, Math.floor(vLen / (8.5 * scale)));
          hangingVines.push({
            x: vx, y: vy, segs, step: vLen / segs,
            phase: rnd() * Math.PI * 2,
            sway: (3 + rnd() * 4.5) * scale,
          });
        }
      }
    }

    // 1. Exposed Nebari surface roots
    if (g >= 0.35) {
      const rootCount = g >= 0.75 ? 6 : 4;
      for (let i = 0; i < rootCount; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const spread = (26 + rnd() * 42) * scale * g;
        sampleBranch(
          potCx + dir * 4 * scale,
          potTopY - 8 * scale,
          potCx + dir * spread * 0.45,
          potTopY + 1 * scale,
          potCx + dir * spread,
          potTopY + (3 + rnd() * 6) * scale,
          (8 + g * 5.5) * scale,
          2.2 * scale,
          0
        );
      }
    }

    // 2. Classic Moyogi S-curved bonsai trunk (framed cleanly with sky headroom!)
    const trunkH = (108 + g * 150) * scale;
    const baseR = (8.5 + g * 15) * scale;
    const mid1X = potCx - (26 + g * 24) * scale;
    const mid1Y = potTopY - trunkH * 0.38;
    const mid2X = potCx + (18 + g * 26) * scale;
    const mid2Y = potTopY - trunkH * 0.72;
    const apexX = potCx - (6 + g * 12) * scale;
    const apexY = potTopY - trunkH;

    sampleBranch(potCx, potTopY, potCx - 38 * scale * g, potTopY - trunkH * 0.18, mid1X, mid1Y, baseR, baseR * 0.76, 0);
    sampleBranch(mid1X, mid1Y, potCx + 34 * scale * g, potTopY - trunkH * 0.55, mid2X, mid2Y, baseR * 0.76, baseR * 0.52, 0);
    sampleBranch(mid2X, mid2Y, potCx + 8 * scale * g, potTopY - trunkH * 0.88, apexX, apexY, baseR * 0.52, baseR * 0.26, 0);

    function growSubBranch(sx, sy, angle, length, radius, depth, maxDepth) {
      const ex = sx + Math.cos(angle) * length;
      const ey = sy + Math.sin(angle) * length;
      const bend = (rnd() - 0.5) * length * 0.3;
      const cx = (sx + ex) * 0.5 - Math.sin(angle) * bend;
      const cy = (sy + ey) * 0.5 + Math.cos(angle) * bend - length * 0.06;
      sampleBranch(sx, sy, cx, cy, ex, ey, radius, radius * 0.56, depth);

      if (depth < maxDepth) {
        const forks = depth === 1 && g >= 0.72 ? 2 : 1;
        for (let f = 0; f < forks; f++) {
          const da = (f === 0 ? -1 : 1) * (0.24 + rnd() * 0.3);
          growSubBranch(
            ex, ey, angle + da,
            length * (0.62 + rnd() * 0.14),
            radius * 0.58, depth + 1, maxDepth
          );
        }
      } else {
        const padRx = (46 + g * 44 + rnd() * 18) * scale;
        const padRy = (24 + g * 22 + rnd() * 10) * scale;
        addFoliageCloud(ex, ey - 6 * scale, padRx, padRy, species.id === "pine" ? 1.25 : 1.12);
      }
    }

    // Sweeping horizontal bonsai boughs (classic wide asymmetric triangle!)
    if (g >= 0.35) {
      growSubBranch(mid1X, mid1Y, Math.PI + 0.12, (74 + g * 88) * scale, baseR * 0.54, 1, g >= 0.6 ? 2 : 1);
    }
    if (g >= 0.42) {
      growSubBranch(mid2X, mid2Y, -0.18, (68 + g * 86) * scale, baseR * 0.46, 1, g >= 0.65 ? 2 : 1);
    }
    if (g >= 0.58) {
      growSubBranch(
        (mid2X + apexX) * 0.5, (mid2Y + apexY) * 0.5,
        Math.PI + 0.28, (54 + g * 64) * scale, baseR * 0.38, 1, g >= 0.8 ? 2 : 1
      );
    }
    if (g >= 0.82) {
      growSubBranch(potCx + 6 * scale, potTopY - trunkH * 0.45, 0.08, (76 + g * 58) * scale, baseR * 0.42, 1, 2);
      growSubBranch(apexX, apexY, -0.58, (42 + g * 38) * scale, baseR * 0.28, 1, 2);
    }

    // Rich inner & apex foliage clouds so the bonsai crown feels full, sculpted & plush
    addFoliageCloud(apexX, apexY - (8 + g * 12) * scale, (44 + g * 76) * scale, (26 + g * 36) * scale, 1.22);
    if (g >= 0.48) {
      addFoliageCloud(mid2X + 18 * scale * g, mid2Y - 14 * scale * g, (44 + g * 56) * scale, (22 + g * 28) * scale, 1.1);
    }
    if (g >= 0.72) {
      addFoliageCloud(mid1X - 42 * scale * g, mid1Y - 12 * scale * g, (48 + g * 44) * scale, (22 + g * 22) * scale, 1.05);
    }

    return {
      potCx,
      potTopY,
      scale,
      branchStrokes,
      barkCells,
      foliageBack,
      foliageMid,
      foliageFront,
      hangingVines,
      canopyCenters,
    };
  }

  function ensureTree() {
    const sp = getSpecies();
    const g = activeGrowth();
    const key = `${sp.id}:${Math.round(g * 100)}:${W}:${H}`;
    if (key !== cachedTreeKey || !treeData) {
      cachedTreeKey = key;
      treeData = buildBonsaiTree(sp, g, W, H);
    }
  }

  function spawnParticles(count = 20, burst = false) {
    if (!treeData || !W) return;
    const sp = getSpecies();
    const centers = treeData.canopyCenters;
    if (!centers.length) return;
    for (let i = 0; i < count; i++) {
      const c = centers[Math.floor(Math.random() * centers.length)];
      petals.push({
        x: c.x + (Math.random() * 2 - 1) * c.rx,
        y: c.y + (Math.random() * 2 - 1) * c.ry,
        vx: burst ? (Math.random() - 0.5) * 34 : 8 + Math.random() * 14,
        vy: burst ? -18 - Math.random() * 26 : 10 + Math.random() * 16,
        size: 2.6 + Math.random() * 2.8,
        color: sp.petalColors[Math.floor(Math.random() * sp.petalColors.length)],
        life: 1,
        decay: burst ? 0.15 + Math.random() * 0.14 : 0.06 + Math.random() * 0.05,
        glyph: sp.id === "pine" ? "─" : Math.random() < 0.5 ? "✿" : "•",
      });
    }
  }

  function spawnFireflies(count = 12) {
    if (!W || !H) return;
    for (let i = 0; i < count; i++) {
      fireflies.push({
        x: W * (0.14 + Math.random() * 0.72),
        y: H * (0.18 + Math.random() * 0.58),
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        life: 1,
        decay: 0.08 + Math.random() * 0.1,
        r: 1.8 + Math.random() * 2.2,
      });
    }
  }

  function drawPixelRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function renderFrame(dt) {
    if (!W || !H) return;
    ensureBgCache();
    ensureTree();
    const s = scenes[state.sceneIdx] || scenes[0];
    const sp = getSpecies();
    const g = activeGrowth();
    const px = Math.max(2, Math.round(Math.min(W, H) / 210));
    const sc = treeData.scale;

    simTime += dt;
    if (tendPulse > 0) tendPulse = Math.max(0, tendPulse - dt * 1.4);

    // 1. Instant cached courtyard sky + crescent moon + misty ASCII mountain backdrop!
    ctx.drawImage(bgCache, 0, 0, W, H);

    // Subtle pulsing tend aura when watered
    if (tendPulse > 0.01) {
      const glow = ctx.createRadialGradient(treeData.potCx, H * 0.45, 20, treeData.potCx, H * 0.45, Math.max(W, H) * 0.36);
      glow.addColorStop(0, rgba(s.accent2 || s.accent, tendPulse * 0.16));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Twinkling Pixel Stars
    for (const st of stars) {
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(simTime * st.sp + st.tw));
      ctx.fillStyle = `rgba(255, 248, 232, ${a.toFixed(2)})`;
      const sz = st.r * px * 0.65;
      ctx.fillRect(Math.round(st.x * W), Math.round(st.y * H), sz, sz);
    }

    // 3. Animated Koi Pond Ripples & Pixel Koi Fish
    const pondCx = W * 0.26;
    const pondCy = H * 0.84;
    const pondRx = W * 0.21;
    const pondRy = H * 0.105;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pondCx, pondCy, pondRx - px, pondRy - px, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.font = `${Math.max(10, Math.round(11 * sc))}px "Cascadia Code", Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let r = 0; r < 5; r++) {
      const ry = pondCy - pondRy * 0.68 + (r / 4) * pondRy * 1.36;
      for (let c = 0; c < 7; c++) {
        const rx = pondCx - pondRx * 0.76 + (c / 6) * pondRx * 1.52 + Math.sin(simTime * 0.9 + r * 1.7 + c) * 6;
        const a = 0.14 + 0.15 * Math.sin(simTime * 1.4 + c * 1.1 + r);
        ctx.fillStyle = rgba(s.accent2 || "#a8cde4", a);
        ctx.fillText((r + c) % 2 === 0 ? "~" : "≈", rx, ry);
      }
    }

    const visibleKoi = g >= 0.72 ? 3 : g >= 0.42 ? 2 : 1;
    for (let ki = 0; ki < visibleKoi; ki++) {
      const k = koiList[ki];
      const ang = simTime * k.speed + k.phase;
      const kx = pondCx + Math.cos(ang) * pondRx * k.rx * 1.85;
      const ky = pondCy + Math.sin(ang * 2) * pondRy * k.ry * 1.55;
      const vx = -Math.sin(ang) * k.speed * pondRx * k.rx * 1.85;
      const vy = Math.cos(ang * 2) * 2 * k.speed * pondRy * k.ry * 1.55;
      const heading = Math.atan2(vy, vx);
      const wag = Math.sin(simTime * 7.5 + k.phase) * 0.28;
      const ks = px * k.size;

      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(heading);
      ctx.fillStyle = "rgba(4, 8, 16, 0.35)";
      ctx.fillRect(-ks * 3, ks * 1.2, ks * 6, ks * 1.8);
      drawPixelRect(-ks * 0.4, -ks * 2.1, ks * 1.4, ks * 1.1, k.fin);
      drawPixelRect(-ks * 0.4, ks * 1.1, ks * 1.4, ks * 1.1, k.fin);
      drawPixelRect(-ks * 2.4, -ks * 1.1, ks * 4.8, ks * 2.2, k.body);
      drawPixelRect(ks * 1.6, -ks * 0.7, ks * 1.2, ks * 1.4, k.body);
      drawPixelRect(-ks * 1.1, -ks * 0.9, ks * 1.8, ks * 1.5, k.spot);
      drawPixelRect(ks * 0.8, -ks * 0.5, ks * 0.8, ks * 1.0, k.spot);
      ctx.save();
      ctx.translate(-ks * 2.4, 0);
      ctx.rotate(wag);
      drawPixelRect(-ks * 2.2, -ks * 1.2, ks * 2.2, ks * 0.9, k.fin);
      drawPixelRect(-ks * 2.2, ks * 0.3, ks * 2.2, ks * 0.9, k.fin);
      ctx.restore();
      ctx.restore();
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += dt * 26;
      rp.alpha -= dt * 0.48;
      if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = rgba(s.accent2 || "#d8ecff", rp.alpha * 0.7);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Flickering Pixel Stone Lantern (Tōrō · 石灯籠)
    const lanX = W * 0.80;
    const lanBaseY = H * 0.81;
    const flicker = 0.78 + 0.22 * Math.sin(simTime * 8.4) * Math.cos(simTime * 5.1);
    const lanGlow = ctx.createRadialGradient(lanX, lanBaseY - px * 21, px * 2, lanX, lanBaseY - px * 21, px * 42);
    lanGlow.addColorStop(0, `rgba(255, 206, 120, ${(0.38 * flicker).toFixed(2)})`);
    lanGlow.addColorStop(0.45, `rgba(255, 162, 82, ${(0.12 * flicker).toFixed(2)})`);
    lanGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lanGlow;
    ctx.beginPath();
    ctx.arc(lanX, lanBaseY - px * 21, px * 42, 0, Math.PI * 2);
    ctx.fill();

    drawPixelRect(lanX - px * 8, lanBaseY - px * 3, px * 16, px * 3, "#3b3e4a");
    drawPixelRect(lanX - px * 6, lanBaseY - px * 6, px * 12, px * 3, "#4c5160");
    drawPixelRect(lanX - px * 3, lanBaseY - px * 16, px * 6, px * 10, "#434754");
    drawPixelRect(lanX - px * 2, lanBaseY - px * 16, px * 2, px * 10, "#5c6273");
    drawPixelRect(lanX - px * 7, lanBaseY - px * 18, px * 14, px * 2, "#595f70");
    drawPixelRect(lanX - px * 6, lanBaseY - px * 25, px * 12, px * 7, "#282630");
    drawPixelRect(lanX - px * 4, lanBaseY - px * 24, px * 8, px * 5, `rgba(255, 178, 86, ${(0.75 * flicker).toFixed(2)})`);
    drawPixelRect(lanX - px * 2, lanBaseY - px * 23, px * 4, px * 3, "#fff4cc");
    drawPixelRect(lanX - px * 10, lanBaseY - px * 27, px * 20, px * 2.5, "#595f70");
    drawPixelRect(lanX - px * 7, lanBaseY - px * 30, px * 14, px * 3, "#494f5e");
    drawPixelRect(lanX - px * 3, lanBaseY - px * 33, px * 6, px * 3, "#62697d");
    drawPixelRect(lanX - px * 1, lanBaseY - px * 35, px * 2, px * 2, "#757d94");
    drawPixelRect(lanX - px * 8, lanBaseY - px * 28, px * 5, px * 1.6, "#4c7a56");

    // 5. Dynamic Swaying Colored-ASCII Foliage & Hanging Wisteria (trunk/pot/back-canopy cached!)
    const potTopY = treeData.potTopY;
    const windBase = Math.sin(simTime * 0.85) * 0.65 + Math.sin(simTime * 1.9) * 0.35;
    const bounce = Math.sin(tendPulse * Math.PI * 4) * tendPulse * 4.5;

    const fontSm = `${Math.max(9, Math.round(10 * sc))}px "Cascadia Code", Consolas, monospace`;
    const fontLg = `${Math.max(11, Math.round(12.5 * sc))}px "Cascadia Code", Consolas, monospace`;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 5a. Mid volumetric colored-ASCII foliage (2 batched font passes)
    ctx.fillStyle = sp.leafMid;
    ctx.font = fontSm;
    for (const f of treeData.foliageMid) {
      if (f.big) continue;
      const dx = (Math.sin(simTime * 1.3 + f.phase) + windBase * 1.1) * f.swayAmp + bounce;
      const dy = Math.cos(simTime * 1.05 + f.phase) * f.swayAmp * 0.36;
      ctx.fillText(f.glyph, f.x + dx, f.y + dy);
    }
    ctx.font = fontLg;
    for (const f of treeData.foliageMid) {
      if (!f.big) continue;
      const dx = (Math.sin(simTime * 1.3 + f.phase) + windBase * 1.1) * f.swayAmp + bounce;
      const dy = Math.cos(simTime * 1.05 + f.phase) * f.swayAmp * 0.36;
      ctx.fillText(f.glyph, f.x + dx, f.y + dy);
    }

    // 5b. Cascading Wisteria Racemes (if Fuji Wisteria)
    if (treeData.hangingVines.length) {
      const vGlyphs = ["✿", "o", ":", ";", "*", "·"];
      ctx.font = fontSm;
      for (const v of treeData.hangingVines) {
        for (let i = 0; i < v.segs; i++) {
          const frac = i / v.segs;
          const swayX = Math.sin(simTime * 1.55 + v.phase + frac * 2.2) * v.sway * (0.3 + frac * 1.4) + windBase * frac * 5 + bounce * frac;
          ctx.fillStyle = frac < 0.35 ? sp.leafMid : frac < 0.78 ? sp.leafBright : sp.leafSpark;
          ctx.fillText(vGlyphs[Math.min(vGlyphs.length - 1, Math.floor(frac * vGlyphs.length))], v.x + swayX, v.y + i * v.step);
        }
      }
    }

    // 5c. Moonlit Front Crown Foliage & Spark Highlights
    ctx.font = fontLg;
    for (const f of treeData.foliageFront) {
      const dx = (Math.sin(simTime * 1.45 + f.phase) + windBase * 1.2) * f.swayAmp + bounce;
      const dy = Math.cos(simTime * 1.15 + f.phase) * f.swayAmp * 0.4;
      ctx.fillStyle = f.spark ? sp.leafSpark : sp.leafBright;
      ctx.fillText(f.glyph, f.x + dx, f.y + dy);
    }

    // 7. Hanging Glass Fūrin Wind Chime (cleanly placed below top-right action bar!)
    if (g >= 0.42) {
      const fX = W * 0.90;
      const fTop = px * 5;
      const fSwing = Math.sin(simTime * 1.5) * 0.14 + windBase * 0.08 + tendPulse * 0.35 * Math.sin(simTime * 11);
      ctx.save();
      ctx.translate(fX, fTop);
      ctx.rotate(fSwing);
      drawPixelRect(-1, 0, 2, px * 22, "#8c7a6b");
      ctx.fillStyle = rgba(s.accent2 || "#a8cde4", 0.58);
      ctx.beginPath();
      ctx.arc(0, px * 25, px * 4.5, Math.PI, 0);
      ctx.lineTo(px * 4.5, px * 27);
      ctx.lineTo(-px * 4.5, px * 27);
      ctx.closePath();
      ctx.fill();
      drawPixelRect(-px * 2.5, px * 22.5, px * 1.6, px * 2.4, "rgba(255,255,255,0.75)");
      ctx.save();
      ctx.translate(0, px * 27);
      ctx.rotate(fSwing * 1.3);
      drawPixelRect(-1, 0, 2, px * 4, "#d9c3a3");
      drawPixelRect(-px * 2.2, px * 4, px * 4.4, px * 13, "#c44b55");
      drawPixelRect(-px * 2.2, px * 4, px * 4.4, px * 1.5, "#f0c987");
      ctx.fillStyle = "#fff4dc";
      ctx.font = `${Math.max(8, Math.round(px * 3.4))}px "Shippori Mincho", serif`;
      ctx.fillText("風", 0, px * 11);
      ctx.restore();
      ctx.restore();
    }

    // 8. Drifting Blossoms, Water Droplets & Spirit Fireflies
    if (petals.length < 18 + Math.round(g * 18) && Math.random() < dt * (2.6 + g * 2.8)) {
      spawnParticles(1, false);
    }
    ctx.font = fontLg;
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += (p.vx + windBase * 18) * dt;
      p.y += p.vy * dt;
      p.vy = Math.min(24, p.vy + 12 * dt);
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > H + 12) {
        const dxp = (p.x - pondCx) / pondRx;
        const dyp = (p.y - pondCy) / pondRy;
        if (dxp * dxp + dyp * dyp < 0.85 && ripples.length < 8) {
          ripples.push({ x: p.x, y: p.y, r: 3, alpha: 0.7 });
        }
        petals.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.fillStyle = p.color;
      ctx.fillText(p.glyph, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    for (let i = droplets.length - 1; i >= 0; i--) {
      const d = droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 190 * dt;
      d.life -= dt * 1.25;
      if (d.life <= 0 || d.y > potTopY + 8) { droplets.splice(i, 1); continue; }
      ctx.fillStyle = rgba(s.accent2 || "#a8e6ff", Math.max(0, d.life));
      ctx.fillRect(Math.round(d.x), Math.round(d.y), px * 1.2, px * 2.2);
    }

    const maxFlies = g >= 0.9 ? 20 : g >= 0.6 ? 12 : 6;
    if (fireflies.length < maxFlies && Math.random() < dt * 2.2) spawnFireflies(1);
    for (let i = fireflies.length - 1; i >= 0; i--) {
      const fl = fireflies[i];
      fl.x += (fl.vx + Math.sin(simTime * 1.4 + fl.phase) * 14) * dt;
      fl.y += (fl.vy + Math.cos(simTime * 1.2 + fl.phase) * 9) * dt;
      fl.life -= fl.decay * dt;
      if (fl.life <= 0) { fireflies.splice(i, 1); continue; }
      const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(simTime * 4.5 + fl.phase));
      const a = Math.min(1, fl.life * 1.6) * pulse;
      const col = i % 2 === 0 ? (s.accent2 || "#ffe39c") : s.accent;
      ctx.fillStyle = rgba(col, a * 0.25);
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba("#fff9e6", a);
      ctx.fillRect(Math.round(fl.x - 1), Math.round(fl.y - 1), 2.5, 2.5);
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    W = Math.round(r.width);
    H = Math.round(r.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cachedTreeKey = "";
    bgCacheKey = "";
  }

  function loop(now = performance.now()) {
    if (state.activeView !== "garden" || document.hidden) {
      rafId = null;
      lastFrame = 0;
      return;
    }
    // Calm 19 FPS garden cadence while focused (~9 FPS unfocused) keeps
    // swaying ASCII blossoms & pixel koi serene while keeping fans silent.
    const interval = document.hasFocus() ? 52 : 115;
    if (lastFrame && now - lastFrame < interval) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    const dt = lastFrame ? Math.min(0.08, Math.max(0.012, (now - lastFrame) / 1000)) : 0.04;
    lastFrame = now;
    renderFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    resize();
    if (!rafId && state.activeView === "garden" && !document.hidden) {
      lastFrame = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function pause() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
      lastFrame = 0;
    }
    if (state.activeView !== "garden") {
      canvas.width = 1;
      canvas.height = 1;
      if (bgCache) { bgCache.width = 1; bgCache.height = 1; bgCacheKey = ""; }
      W = 0;
      H = 0;
      cachedTreeKey = "";
    }
  }

  function tendGarden() {
    if (!treeData) ensureTree();
    tendPulse = 1;
    spawnParticles(22, true);
    spawnFireflies(10);
    if (treeData && W) {
      for (let i = 0; i < 24; i++) {
        droplets.push({
          x: treeData.potCx + (Math.random() - 0.5) * 95 * treeData.scale,
          y: treeData.potTopY - (75 + Math.random() * 90) * treeData.scale,
          vx: (Math.random() - 0.5) * 32,
          vy: -25 - Math.random() * 35,
          life: 0.9 + Math.random() * 0.4,
        });
      }
      ripples.push({ x: W * 0.26, y: H * 0.84, r: 6, alpha: 0.9 });
    }
    window.ShioriAudio?.playGardenChime?.();
    if (whisperEl) {
      whisperEl.textContent = TEND_WHISPERS[tendWhisperIdx % TEND_WHISPERS.length];
      tendWhisperIdx += 1;
    }
    window.ShioriMotion?.triggerSquash?.(tendBtn);
  }

  function syncHud() {
    const stats = storage.getStats ? storage.getStats() : { totalMinutes: 0 };
    totalMinutes = Number(stats.totalMinutes || 0);
    const sp = getSpecies();
    const g = activeGrowth();
    const stage = previewMode ? stageForGrowth(g) : realStageFor(totalMinutes);
    const unlocked = totalMinutes >= sp.unlockMins;

    if (stageBadge) {
      stageBadge.textContent = previewMode
        ? `Preview · Stage ${stage.idx + 1}/5`
        : !unlocked
          ? `Previewing · Unlocks at ${formatHours(sp.unlockMins)}`
          : `Stage ${stage.idx + 1}/5 · ${stage.jp}`;
    }
    if (stageTitle) stageTitle.textContent = `${sp.name} · ${stage.name}`;
    if (stageDesc) stageDesc.textContent = stage.desc;
    if (hoursLabel) hoursLabel.textContent = `${formatHours(totalMinutes)} total focus`;

    const nextStage = STAGES[stage.idx + 1];
    if (previewMode) {
      if (nextLabel) nextLabel.textContent = `Previewing ${Math.round(g * 100)}% growth`;
      if (progressFill) progressFill.style.width = `${Math.round(g * 100)}%`;
    } else if (nextStage) {
      const span = Math.max(1, nextStage.minMins - stage.minMins);
      const frac = Math.max(0, Math.min(1, (totalMinutes - stage.minMins) / span));
      if (nextLabel) nextLabel.textContent = `${formatHours(Math.max(0, nextStage.minMins - totalMinutes))} to ${nextStage.name}`;
      if (progressFill) progressFill.style.width = `${Math.max(4, Math.round(frac * 100))}%`;
    } else {
      if (nextLabel) nextLabel.textContent = "Ancient Sanctuary reached ✦";
      if (progressFill) progressFill.style.width = "100%";
    }

    if (previewValue) previewValue.textContent = `${Math.round(previewGrowth * 100)}%`;
    if (previewSlider) {
      previewSlider.disabled = !previewMode;
      previewSlider.value = String(Math.round(previewGrowth * 100));
    }
    if (previewToggle) {
      previewToggle.classList.toggle("active", previewMode);
      previewToggle.setAttribute("aria-pressed", String(previewMode));
    }

    if (speciesRow) {
      speciesRow.innerHTML = SPECIES.map((item) => {
        const isUnl = totalMinutes >= item.unlockMins;
        const active = item.id === selectedSpeciesId;
        const lockLabel = isUnl ? item.jp : `🔒 ${formatHours(item.unlockMins)}`;
        return `
          <button type="button" class="garden-species-btn${active ? " active" : ""}${isUnl ? "" : " is-locked"}" data-species="${item.id}" title="${item.desc}">
            <span class="species-swatch" style="background:linear-gradient(135deg,${item.leafBright},${item.leafMid})"></span>
            <span class="species-meta">
              <strong>${item.name}</strong>
              <small>${lockLabel}</small>
            </span>
          </button>`;
      }).join("");
    }
  }

  speciesRow?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-species]");
    if (!btn) return;
    selectedSpeciesId = btn.dataset.species;
    const sp = getSpecies();
    const isUnl = totalMinutes >= sp.unlockMins;
    if (isUnl) storage.setPref("gardenSpecies", selectedSpeciesId);
    else toast(`Previewing ${sp.name} — unlocks permanently at ${formatHours(sp.unlockMins)} focus`);
    cachedTreeKey = "";
    petals.length = 0;
    syncHud();
    if (state.activeView === "garden") spawnParticles(12, true);
  });

  previewToggle?.addEventListener("click", () => {
    previewMode = !previewMode;
    cachedTreeKey = "";
    syncHud();
    if (previewMode) toast("Preview mode on — drag the slider to watch your bonsai mature");
  });

  previewSlider?.addEventListener("input", () => {
    if (!previewMode) previewMode = true;
    previewGrowth = Math.max(0.22, Math.min(1.0, Number(previewSlider.value) / 100));
    cachedTreeKey = "";
    syncHud();
  });

  tendBtn?.addEventListener("click", tendGarden);
  canvas.addEventListener("click", tendGarden);

  window.addEventListener("resize", () => {
    if (state.activeView === "garden") resize();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (state.activeView === "garden") start();
  });

  bus.on("view:change", (view) => {
    if (view === "garden") {
      syncHud();
      requestAnimationFrame(start);
    } else {
      pause();
    }
  });
  bus.on("scene:change", () => {
    bgCacheKey = "";
    if (state.activeView === "garden") cachedTreeKey = "";
  });
  bus.on("session:saved", () => {
    syncHud();
    cachedTreeKey = "";
  });
  bus.on("sessions:change", () => {
    syncHud();
    cachedTreeKey = "";
  });

  syncHud();

  return {
    refresh: () => { syncHud(); if (state.activeView === "garden") start(); },
    pause,
    tend: tendGarden,
    setSpecies: (id) => {
      selectedSpeciesId = id;
      cachedTreeKey = "";
      syncHud();
    },
    setPreview: (on, growth = 0.9) => {
      previewMode = Boolean(on);
      previewGrowth = Math.max(0.22, Math.min(1, Number(growth) || 0.9));
      cachedTreeKey = "";
      syncHud();
    },
  };
})();

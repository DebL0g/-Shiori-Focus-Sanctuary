const {
  app, BrowserWindow, ipcMain, session, Tray, Menu, nativeImage, Notification, dialog, net, shell,
} = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const { spawn } = require("child_process");

// Shiori uses lightweight batched 2D pixel art & pre-blurred backdrops — disabling
// Chromium's hardware GPU process avoids ~430 MB of Windows GPU driver heap while
// keeping animations at 60-85 FPS and cutting total idle RAM by ~68%!
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("js-flags", "--max-old-space-size=192");
app.commandLine.appendSwitch("disable-features", "MediaRouter,OptimizationHints,Translate");

const ROOT = __dirname;
const PORT = 43921;
const GITHUB_REPO = "DebL0g/-Shiori-Focus-Sanctuary";
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;

function parseSemver(v) {
  const m = String(v || "").trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
}
function compareVersions(a, b) {
  const pa = parseSemver(a), pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

let win = null;
let miniWin = null;
let tray = null;
let localServer = null;
let serverUrl = "";
let isQuitting = false;
let lastState = null; // latest timer/music snapshot from the main renderer
let activePatchRoot = null;
let effectiveVersion = app.getVersion();
let pendingInstallerPath = null;
let updateInProgress = false;

const patchDir = () => path.join(app.getPath("userData"), "patches");
const patchCurrentDir = () => path.join(patchDir(), "current");
const patchMetaPath = () => path.join(patchDir(), "active.json");

function refreshActivePatch() {
  activePatchRoot = null;
  effectiveVersion = app.getVersion();
  try {
    const meta = JSON.parse(fs.readFileSync(patchMetaPath(), "utf8"));
    const cur = patchCurrentDir();
    if (
      meta?.version &&
      meta.shellVersion === app.getVersion() &&
      compareVersions(meta.version, app.getVersion()) > 0 &&
      fs.existsSync(path.join(cur, "index.html"))
    ) {
      activePatchRoot = cur;
      effectiveVersion = meta.version;
    }
  } catch {}
}

// Pure-Node POSIX ustar .tar.gz extractor (zero external dependencies, path-traversal safe)
function extractTarGz(gzBuf, destDir) {
  const tar = zlib.gunzipSync(gzBuf);
  const absDest = path.resolve(destDir);
  fs.mkdirSync(absDest, { recursive: true });
  let off = 0;
  let paxPath = null;
  while (off + 512 <= tar.length) {
    const hdr = tar.subarray(off, off + 512);
    off += 512;
    let allZero = true;
    for (let i = 0; i < 512; i++) { if (hdr[i] !== 0) { allZero = false; break; } }
    if (allZero) break;

    const readStr = (s, n) => {
      let end = s;
      while (end < s + n && hdr[end] !== 0) end++;
      return hdr.subarray(s, end).toString("utf8");
    };
    const nameRaw = readStr(0, 100);
    const sizeStr = readStr(124, 12).trim();
    const size = parseInt(sizeStr, 8) || 0;
    const typeFlag = readStr(156, 1) || "0";
    const prefix = readStr(345, 155);
    const data = tar.subarray(off, off + size);
    off += Math.ceil(size / 512) * 512;

    if (typeFlag === "x") {
      // Parse PAX extended path if filename > 100 chars
      const txt = data.toString("utf8");
      const m = /\d+\s+path=([^\n]+)\n/.exec(txt);
      if (m) paxPath = m[1];
      continue;
    }
    if (typeFlag === "g") continue;

    const relName = (paxPath || (prefix ? `${prefix}/${nameRaw}` : nameRaw)).replace(/^\.?\//, "");
    paxPath = null;
    if (!relName) continue;

    const target = path.resolve(absDest, relName);
    if (!isInside(absDest, target)) throw new Error(`Unsafe archive entry: ${relName}`);

    if (typeFlag === "5") {
      fs.mkdirSync(target, { recursive: true });
    } else if (typeFlag === "0" || typeFlag === "\0" || typeFlag === "") {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data);
    }
  }
}

// --------------------------------------------------------------------------
// Settings stored in userData (local music folder etc.)
// --------------------------------------------------------------------------
const settingsPath = () => path.join(app.getPath("userData"), "shiori-settings.json");
function readSettings() {
  try { return JSON.parse(fs.readFileSync(settingsPath(), "utf8")); } catch { return {}; }
}
function writeSettings(next) {
  try { fs.writeFileSync(settingsPath(), JSON.stringify(next, null, 2)); } catch {}
}

// --------------------------------------------------------------------------
// Local HTTP server — YouTube embeds refuse file:// origins, so the app is
// served from 127.0.0.1. Only the app's own public files are exposed.
// --------------------------------------------------------------------------
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
};
const PUBLIC_FILES = new Set(["index.html", "mini.html", "style.css", "mini.css"]);
const PUBLIC_DIRS = new Set(["js", "assets", "fonts"]);
const AUDIO_EXTS = new Set([".mp3", ".m4a", ".aac", ".ogg", ".opus", ".wav", ".flac"]);
const DECK_EXTS = new Set([".json", ".csv", ".tsv", ".txt"]);

const LIBRARY_README = `Shiori — Your Personal Library Folder
=====================================

Everything you add or create lives right here inside My Shiori:

1. Music/
   Your downloaded 1-click Offline Study Packs and any personal audio files
   (.mp3, .m4a, .flac, .wav, .ogg, .opus). Subfolders automatically appear as packs.

2. Ambience/
   Optional 1-click real field recordings (Rain, Fireplace, Forest, Café) downloaded
   from Sound → Ambience to layer alongside Shiori's built-in 8-channel soundscapes.

3. Flashcards/
   Put .txt ("Front :: Back" with "# Deck Name" headers), .csv, .tsv (Anki/Quizlet),
   or .json deck files here. Click "Sync" in Recall to import new cards cleanly.

4. Data/
   Auto-synced copy of your focus stats, streaks, journal, flashcards & preferences
   (shiori-profile.json) so your whole Shiori folder stays portable across PCs.

5. Backups/
   Default save folder when you export a manual backup or shareable deck file.
`;

function canUseInstallLibrary(dir) {
  if (!dir) return false;
  const norm = path.resolve(dir);
  // Avoid read-only system locations and mounted AppImage images
  if (/[/\\](Program Files( \(x86\))?|Windows|System32)([/\\]|$)/i.test(norm)) return false;
  if (/^(\/usr|\/opt|\/Applications|\/tmp\/\.mount_)/.test(norm)) return false;
  try {
    fs.accessSync(norm, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveLibraryRoot() {
  const s = readSettings();
  if (s.libraryDir) return s.libraryDir;
  const baseDir = app.isPackaged ? path.dirname(app.getPath("exe")) : ROOT;
  if (canUseInstallLibrary(baseDir)) return path.join(baseDir, "My Shiori");
  return path.join(app.getPath("documents"), "My Shiori");
}

function ensureLibrary() {
  const root = resolveLibraryRoot();
  const music = path.join(root, "Music");
  const ambience = path.join(root, "Ambience");
  const flashcards = path.join(root, "Flashcards");
  const data = path.join(root, "Data");
  const backups = path.join(root, "Backups");
  try {
    fs.mkdirSync(music, { recursive: true });
    fs.mkdirSync(ambience, { recursive: true });
    fs.mkdirSync(flashcards, { recursive: true });
    fs.mkdirSync(data, { recursive: true });
    fs.mkdirSync(backups, { recursive: true });
    const guide = path.join(root, "HOW-TO-USE.txt");
    if (!fs.existsSync(guide)) fs.writeFileSync(guide, LIBRARY_README, "utf8");
  } catch {}
  return { root, music, ambience, flashcards, data, backups };
}

function listDeckFiles(folder) {
  try {
    return fs.readdirSync(folder, { withFileTypes: true })
      .filter((d) => d.isFile() && DECK_EXTS.has(path.extname(d.name).toLowerCase()) && !/^how-to-use\.txt$/i.test(d.name))
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } catch {
    return [];
  }
}

function getActiveMusicFolder() {
  const s = readSettings();
  if (s.musicFolder) return s.musicFolder;
  if (s.musicFolderCleared) return null;
  return ensureLibrary().music;
}

function isInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function resolveRequest(urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath.split("?")[0]).replace(/^\/+/, ""); } catch { return null; }
  if (rel === "") rel = "index.html";

  // Local music: /local-music/<file name inside the active or My Shiori/Music folder>
  if (rel.startsWith("local-music/")) {
    const folder = getActiveMusicFolder() || ensureLibrary().music;
    if (!folder) return null;
    const file = path.resolve(folder, rel.slice("local-music/".length));
    if (!isInside(path.resolve(folder), file)) return null;
    if (!AUDIO_EXTS.has(path.extname(file).toLowerCase())) return null;
    return file;
  }

  // Real field-recording ambience packs: /local-ambience/<file inside My Shiori/Ambience>
  if (rel.startsWith("local-ambience/")) {
    const folder = ensureLibrary().ambience;
    if (!folder) return null;
    const file = path.resolve(folder, rel.slice("local-ambience/".length));
    if (!isInside(path.resolve(folder), file)) return null;
    if (!AUDIO_EXTS.has(path.extname(file).toLowerCase())) return null;
    return file;
  }

  // Serve hot-patched web assets first when an active patch is installed,
  // falling back seamlessly to built-in app files.
  if (activePatchRoot) {
    const patched = path.resolve(activePatchRoot, rel);
    if (isInside(activePatchRoot, patched)) {
      const top = path.relative(activePatchRoot, patched).split(path.sep)[0];
      if ((PUBLIC_FILES.has(top) || PUBLIC_DIRS.has(top)) && fs.existsSync(patched)) {
        return patched;
      }
    }
  }

  const file = path.resolve(ROOT, rel);
  if (!isInside(ROOT, file)) return null;
  const top = path.relative(ROOT, file).split(path.sep)[0];
  if (PUBLIC_FILES.has(top) || PUBLIC_DIRS.has(top)) return file;
  return null;
}

function serveFile(req, res, file) {
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); res.end("Not found"); return; }
    const type = MIME_TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    const range = req.headers.range;
    // Audio seeking needs byte ranges
    if (range && AUDIO_EXTS.has(path.extname(file).toLowerCase())) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const start = m && m[1] ? Number(m[1]) : 0;
      const end = m && m[2] ? Math.min(Number(m[2]), stat.size - 1) : stat.size - 1;
      if (start >= stat.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        "Content-Type": type,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
      });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Accept-Ranges": "bytes" });
    fs.createReadStream(file).pipe(res);
  });
}

function startLocalServer(port = PORT) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const file = resolveRequest(req.url || "/");
      if (!file) { res.writeHead(404); res.end("Not found"); return; }
      serveFile(req, res, file);
    });
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE" && port !== 0) startLocalServer(0).then(resolve, reject);
      else reject(err);
    });
    server.listen(port, "127.0.0.1", () => {
      localServer = server;
      serverUrl = `http://127.0.0.1:${server.address().port}`;
      resolve(serverUrl);
    });
  });
}

// --------------------------------------------------------------------------
// Windows
// --------------------------------------------------------------------------
const iconPath = path.join(ROOT, "assets", process.platform === "win32" ? "icon.ico" : "icon.png");

function lockDownNavigation(w) {
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\/(www\.)?youtube\.com\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  w.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(serverUrl)) e.preventDefault();
  });
}

async function createWindow() {
  const url = await startLocalServer(PORT);

  // Send a clean Referer so YouTube embeds accept playback
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*", "*://*.googlevideo.com/*", "*://*.ytimg.com/*"] },
    (details, callback) => {
      details.requestHeaders["Referer"] = `${url}/`;
      callback({ requestHeaders: details.requestHeaders });
    }
  );

  win = new BrowserWindow({
    width: 1180,
    height: 770,
    minWidth: 820,
    minHeight: 580,
    frame: false,
    backgroundColor: "#0b0d12",
    title: "Shiori — Focus Sanctuary",
    icon: iconPath,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false, // keep the timer and audio accurate while minimized
      preload: path.join(ROOT, "Preload.js"),
    },
  });
  lockDownNavigation(win);
  win.once("ready-to-show", () => win.show());
  win.loadURL(url);

  win.on("maximize", () => win.webContents.send("win:maximized-changed", true));
  win.on("unmaximize", () => win.webContents.send("win:maximized-changed", false));
  win.on("close", (e) => {
    if (!isQuitting && readSettings().closeToTray) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on("closed", () => {
    win = null;
    if (miniWin) miniWin.close();
  });

  createTray();
}

function createMiniWindow() {
  if (miniWin) { miniWin.show(); miniWin.focus(); return; }
  miniWin = new BrowserWindow({
    width: 320,
    height: 150,
    resizable: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    backgroundColor: "#00000000",
    title: "Shiori Mini",
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(ROOT, "Preload.js"),
    },
  });
  miniWin.setAlwaysOnTop(true, "floating");
  lockDownNavigation(miniWin);
  miniWin.loadURL(`${serverUrl}/mini.html`);
  miniWin.webContents.on("did-finish-load", () => {
    if (lastState) miniWin?.webContents.send("state:update", lastState);
  });
  miniWin.on("closed", () => { miniWin = null; });
}

function showMain() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

// --------------------------------------------------------------------------
// Tray
// --------------------------------------------------------------------------
function sendCommand(cmd) {
  win?.webContents.send("cmd", cmd);
}

function buildTrayMenu() {
  const s = lastState || {};
  return Menu.buildFromTemplate([
    { label: "Show Shiori", click: showMain },
    { label: "Mini Player", click: createMiniWindow },
    { type: "separator" },
    { label: s.timerRunning ? "Pause Timer" : "Start Timer", click: () => sendCommand("toggle-timer") },
    { label: s.musicPlaying ? "Pause Music" : "Play Music", click: () => sendCommand("toggle-music") },
    { label: "Next Track", click: () => sendCommand("next-track") },
    { type: "separator" },
    { label: "Hide to Tray", click: () => win?.hide() },
    { label: "Settings…", click: () => { showMain(); sendCommand("open-settings"); } },
    { label: "Quit Shiori", click: () => { isQuitting = true; app.quit(); } },
  ]);
}

function createTray() {
  if (tray) return;
  const img = nativeImage.createFromPath(path.join(ROOT, "assets", "icon.png")).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip("Shiori — Focus Sanctuary");
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", () => {
    if (!win) return;
    if (win.isVisible() && !win.isMinimized()) win.hide();
    else showMain();
  });
}

function updateTray() {
  if (!tray || !lastState) return;
  const s = lastState;
  const timerText = s.timerRunning ? `${s.timerReadout} · ${s.modeLabel}` : "Timer paused";
  const music = s.musicPlaying && s.trackTitle ? `\n♫ ${s.trackTitle}` : "";
  tray.setToolTip(`Shiori — ${timerText}${music}`.slice(0, 127));
  tray.setContextMenu(buildTrayMenu());
}

// --------------------------------------------------------------------------
// IPC
// --------------------------------------------------------------------------
ipcMain.on("win:minimize", () => win?.minimize());
ipcMain.on("win:close", () => win?.close());
ipcMain.on("win:hide", () => win?.hide());

ipcMain.handle("win:toggle-maximize", () => {
  if (!win) return false;
  if (win.isMaximized()) { win.unmaximize(); return false; }
  win.maximize();
  return true;
});

ipcMain.handle("win:toggle-pin", () => {
  if (!win) return false;
  const next = !win.isAlwaysOnTop();
  win.setAlwaysOnTop(next);
  return next;
});

ipcMain.on("mini:open", () => createMiniWindow());
ipcMain.on("mini:close", () => miniWin?.close());
ipcMain.on("mini:show-main", () => showMain());
// Commands from the mini player are forwarded to the main window
ipcMain.on("mini:cmd", (_, cmd) => sendCommand(cmd));

// Snapshot pushed by the main window (timer tick, track change...)
let lastTrayKey = "";
ipcMain.on("state:update", (_, state) => {
  lastState = state;
  miniWin?.webContents.send("state:update", state);
  const key = `${state.timerRunning}|${state.musicPlaying}|${state.trackTitle}|${state.timerReadout}`;
  if (key !== lastTrayKey) { lastTrayKey = key; updateTray(); }
});

ipcMain.on("notify", (_, { title, body }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: path.join(ROOT, "assets", "icon.png"), silent: true });
  n.on("click", showMain);
  n.show();
});

// YouTube oEmbed lookup (title + embeddability) for videos and playlists
ipcMain.handle("yt:lookup", async (_, { kind, id }) => {
  const target = kind === "playlist"
    ? `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`
    : `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  try {
    const res = await net.fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(target)}`);
    if (res.status === 401 || res.status === 403) return { ok: false, reason: "embedding-disabled" };
    if (!res.ok) return { ok: false, reason: res.status === 404 ? "not-found" : "error" };
    const data = await res.json();
    return { ok: true, title: data.title || "", author: data.author_name || "", thumbnail: data.thumbnail_url || "" };
  } catch {
    return { ok: false, reason: "offline" };
  }
});

// In-app YouTube search (no API key needed; parses public ytInitialData)
ipcMain.handle("yt:search", async (_, rawQuery) => {
  const query = String(rawQuery || "").trim();
  if (!query) return { ok: true, items: [] };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en&gl=US`;
    const res = await net.fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return { ok: false, reason: `http-${res.status}`, items: [] };
    const html = await res.text();
    const m = /var ytInitialData = (\{.+?\});<\/script>/s.exec(html) || /ytInitialData"\s*:\s*(\{.+?\})\s*;/s.exec(html);
    if (!m) return { ok: false, reason: "parse-error", items: [] };
    const data = JSON.parse(m[1]);
    const items = [];
    const seen = new Set();
    const walk = (node) => {
      if (!node || typeof node !== "object" || items.length >= 14) return;
      if (node.videoRenderer?.videoId) {
        const v = node.videoRenderer;
        const id = v.videoId;
        if (!seen.has(id)) {
          seen.add(id);
          const title = v.title?.runs?.map((r) => r.text).join("") || v.title?.simpleText || "";
          const author = v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "YouTube";
          const isLive = Boolean(v.badges?.some((b) => b.metadataBadgeRenderer?.style === "BADGE_STYLE_TYPE_LIVE_NOW"));
          const duration = v.lengthText?.simpleText || (isLive ? "LIVE" : "");
          if (title) {
            items.push({
              id,
              title,
              author,
              duration,
              thumbnail: `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`,
            });
          }
        }
        return;
      }
      if (Array.isArray(node)) { for (const x of node) walk(x); }
      else { for (const k of Object.keys(node)) walk(node[k]); }
    };
    walk(data);
    return { ok: true, items };
  } catch {
    return { ok: false, reason: "offline", items: [] };
  } finally {
    clearTimeout(timer);
  }
});

// 1-Click Free Offline Study Packs (Public Domain / Creative Commons audio on archive.org)
const OFFLINE_PACKS = [
  {
    id: "nocturne-piano",
    name: "Nocturne Solo Piano",
    jp: "夜想ピアノ",
    desc: "Debussy Clair de Lune, La fille aux cheveux de lin, Beethoven Moonlight Sonata & Piano Sonata",
    folder: "Nocturne Solo Piano",
    sizeLabel: "~22 MB",
    license: "Public Domain / CC",
    tracks: [
      { file: "Debussy - Clair de Lune.mp3", url: "https://archive.org/download/ClairDeLunedebussy/2009-03-30-clairdelune.mp3" },
      { file: "Debussy - La fille aux cheveux de lin.mp3", url: "https://archive.org/download/ClaudeDebussyLaFilleAuxCheveuxDeLinPreludeForPianoL.1178/Claude%20Debussy%2C%20La%20fille%20aux%20cheveux%20de%20lin%2C%20prelude%20for%20piano%2C%20L.%201178.mp3" },
      { file: "Beethoven - Moonlight Sonata.mp3", url: "https://archive.org/download/MoonlightSonata_755/Beethoven-MoonlightSonata.mp3" },
      { file: "Marcos Oliva - Lili Piano Sonata.mp3", url: "https://archive.org/download/lili_piano_sonate_1st_mvt/Lili__Piano_Sonata_1st_Mvt_Langsam_Schleppend__Marcos_Oliva_128Kbps.mp3" },
    ],
  },
  {
    id: "voxel-piano",
    name: "Voxel Minimalist Piano",
    jp: "静謐ピアノ",
    desc: "Calm, spacious minimalist solo piano inspired by quiet block-world nights (Torley · CC)",
    folder: "Voxel Minimalist Piano",
    sizeLabel: "~9 MB",
    license: "Creative Commons",
    tracks: [
      { file: "Torley - Openings.mp3", url: "https://archive.org/download/solo-piano-7/Torley-001-Openings.mp3" },
      { file: "Torley - Remember Melody.mp3", url: "https://archive.org/download/solo-piano-7/Torley-002-Remember-melody.mp3" },
      { file: "Torley - Deep Chording.mp3", url: "https://archive.org/download/solo-piano-7/Torley-003-Deep-chording.mp3" },
    ],
  },
  {
    id: "forest-ambient",
    name: "Forest Sanctuary Ambient",
    jp: "森の静寂",
    desc: "Organic piano & mossy nature soundscapes for deep study (East Forest · CC)",
    folder: "Forest Sanctuary Ambient",
    sizeLabel: "~15 MB",
    license: "Creative Commons",
    tracks: [
      { file: "East Forest - 10 Laws.mp3", url: "https://archive.org/download/EastForest-TheEducationOfTheIndividualSoul/0110Laws.mp3" },
      { file: "East Forest - Run.mp3", url: "https://archive.org/download/EastForest-TheEducationOfTheIndividualSoul/02Run.mp3" },
      { file: "East Forest - Chopping The Woods.mp3", url: "https://archive.org/download/EastForest-TheEducationOfTheIndividualSoul/03ChoppingTheWoods.mp3" },
    ],
  },
  {
    id: "cozy-chillhop",
    name: "Cozy Chillhop & Lo-Fi",
    jp: "暖炉チル",
    desc: "Warm dusty jazz-hop & mellow lo-fi study beats (ProleteR · CC)",
    folder: "Cozy Chillhop",
    sizeLabel: "~24 MB",
    license: "Creative Commons",
    tracks: [
      { file: "ProleteR - A Million Dollar.mp3", url: "https://archive.org/download/DWK123/ProleteR_-_04_-_A_Million_Dollar.mp3" },
      { file: "ProleteR - Muhammad Ali.mp3", url: "https://archive.org/download/DWK123/ProleteR_-_07_-_Muhammad_Ali.mp3" },
      { file: "ProleteR - May Flowers.mp3", url: "https://archive.org/download/DWK123/ProleteR_-_09_-_May_Flowers_feat._Taskrok.mp3" },
    ],
  },
  {
    id: "indie-study-beats",
    name: "Summer Indie & Beats",
    jp: "夏休みビート",
    desc: "Nostalgic indie lo-fi & dreamy instrumental beats (3x!13, Astat, Wrexsoul · CC)",
    folder: "Summer Indie Beats",
    sizeLabel: "~24 MB",
    license: "Creative Commons",
    tracks: [
      { file: "3x13 - Previous Episode.mp3", url: "https://archive.org/download/3x13_-_a_summer_spent_inside/3x.13_-_a_summer_spent_inside_-_cd1_01_-_previous_episode.mp3" },
      { file: "3x13 - Gusto.mp3", url: "https://archive.org/download/3x13_-_a_summer_spent_inside/3x.13_-_a_summer_spent_inside_-_cd1_02_-_gusto.mp3" },
      { file: "Astat - Daily Dozen.mp3", url: "https://archive.org/download/MIXG032/03_Astat_-_Daily_Dozen.mp3" },
      { file: "Wrexsoul - Indigo.mp3", url: "https://archive.org/download/exp037/wrexsoul_-_alchemy_sound_-_01_-_indigo.mp3" },
    ],
  },
  {
    id: "midnight-cafe-jazz",
    name: "Midnight Café Jazz",
    jp: "深夜ジャズ",
    desc: "Warm nocturnal jazz keys & mellow lounge atmosphere for late study (CC)",
    folder: "Midnight Cafe Jazz",
    sizeLabel: "~17 MB",
    license: "Creative Commons",
    tracks: [
      { file: "Mademoi Selle - Anima Delusions.mp3", url: "https://archive.org/download/mz001_Mademoi_Selle/01_Anima_Delusions.mp3" },
      { file: "Mademoi Selle - Psyche's Key.mp3", url: "https://archive.org/download/mz001_Mademoi_Selle/03_Psyche_s_Key.mp3" },
      { file: "Gostembil Project - Bahar Uykusu.mp3", url: "https://archive.org/download/camix05/03-BaristikMiGostembilProject-BaharUykusu.mp3" },
      { file: "Leandro Casas - El Den Casa.mp3", url: "https://archive.org/download/camix05/05-LeandroCasas-ElDenCasa.mp3" },
    ],
  },
  {
    id: "twilight-acoustic",
    name: "Twilight Acoustic Guitar",
    jp: "夕暮れギター",
    desc: "Gentle fingerstyle acoustic guitar & calm folk instrumentals (CC)",
    folder: "Twilight Acoustic Guitar",
    sizeLabel: "~21 MB",
    license: "Creative Commons",
    tracks: [
      { file: "Old Splendifolia - Hazel.mp3", url: "https://archive.org/download/lbn017OldSplendifolia-utterlyHeartbreaking/LaBelNetlabel-UtterlyHeartbreaking-01Hazel.mp3" },
      { file: "Old Splendifolia - Heaven Emerald.mp3", url: "https://archive.org/download/lbn017OldSplendifolia-utterlyHeartbreaking/LaBelNetlabel-UtterlyHeartbreaking-03HeavenEmerald.mp3" },
      { file: "pEACEFANg - Country Tune.mp3", url: "https://archive.org/download/NS019/01-NS019-Country_Tune.mp3" },
      { file: "pEACEFANg - Of or Like Twilight.mp3", url: "https://archive.org/download/NS019/04-NS019-Of_or_Like_Twilight_V2.mp3" },
    ],
  },
];

// Local music folder (supports top-level audio files AND 1-level subfolders as Offline Packs!)
function listMusic(folder) {
  try {
    const out = [];
    const entries = fs.readdirSync(folder, { withFileTypes: true });
    for (const d of entries) {
      if (d.isFile() && AUDIO_EXTS.has(path.extname(d.name).toLowerCase())) {
        out.push(d.name);
      } else if (d.isDirectory() && !d.name.startsWith(".")) {
        try {
          const sub = fs.readdirSync(path.join(folder, d.name), { withFileTypes: true });
          for (const f of sub) {
            if (f.isFile() && AUDIO_EXTS.has(path.extname(f.name).toLowerCase())) {
              out.push(`${d.name}/${f.name}`);
            }
          }
        } catch {}
      }
    }
    return out.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } catch {
    return [];
  }
}

ipcMain.handle("music:list-offline-packs", () => {
  const folder = getActiveMusicFolder() || ensureLibrary().music;
  return OFFLINE_PACKS.map((p) => {
    const dir = path.join(folder, p.folder);
    const present = p.tracks.filter((t) => fs.existsSync(path.join(dir, t.file))).length;
    return {
      id: p.id,
      name: p.name,
      jp: p.jp,
      desc: p.desc,
      folder: p.folder,
      sizeLabel: p.sizeLabel,
      license: p.license,
      trackCount: p.tracks.length,
      installedCount: present,
      installed: present === p.tracks.length,
    };
  });
});

ipcMain.handle("music:download-offline-pack", async (_, packId) => {
  const pack = OFFLINE_PACKS.find((p) => p.id === packId);
  if (!pack) return { ok: false, error: "Pack not found" };
  // Ensure My Shiori/Music is active even if the user previously unlinked an external folder
  const s = readSettings();
  if (s.musicFolderCleared) {
    delete s.musicFolderCleared;
    writeSettings(s);
  }
  const baseFolder = getActiveMusicFolder() || ensureLibrary().music;
  const packDir = path.join(baseFolder, pack.folder);
  fs.mkdirSync(packDir, { recursive: true });

  const looksLikeMp3 = (buf) =>
    buf.length > 4096 &&
    (buf.subarray(0, 3).toString("ascii") === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));

  let downloaded = 0;
  const total = pack.tracks.length;
  for (let i = 0; i < total; i++) {
    const t = pack.tracks[i];
    const dest = path.join(packDir, t.file);
    try {
      win?.webContents.send("music:pack-progress", { packId, index: i, total, file: t.file });
    } catch {}
    if (fs.existsSync(dest)) {
      try {
        const fd = fs.openSync(dest, "r");
        const head = Buffer.alloc(16);
        fs.readSync(fd, head, 0, 16, 0);
        fs.closeSync(fd);
        const st = fs.statSync(dest);
        if (st.size > 4096 && (head.subarray(0, 3).toString("ascii") === "ID3" || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0))) {
          downloaded += 1;
          continue;
        }
      } catch {}
    }
    try {
      const u = new URL(t.url);
      if (u.protocol !== "https:" || !u.hostname.endsWith("archive.org")) continue;
      const res = await net.fetch(t.url, { headers: { "User-Agent": `Shiori/${effectiveVersion}` } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (looksLikeMp3(buf)) {
        fs.writeFileSync(dest, buf);
        downloaded += 1;
      }
    } catch {}
  }
  const files = listMusic(baseFolder);
  return { ok: downloaded > 0, downloaded, total, folder: baseFolder, packFolder: pack.folder, files };
});

// 1-Click CC0 / Public-Domain Real Field-Recording Ambience Packs (stored in My Shiori/Ambience/)
const AMBIENCE_PACKS = [
  {
    id: "real-rain",
    name: "Real Soft Rain",
    jp: "本物の雨音",
    icon: "☂",
    desc: "Authentic steady rainfall field recording · loops smoothly offline",
    file: "Real Soft Rain.mp3",
    sizeLabel: "6.0 MB",
    url: "https://archive.org/download/relaxingrainsounds/Rain%20Sounds.mp3",
  },
  {
    id: "real-fire",
    name: "Real Crackling Fire",
    jp: "本物の焚火",
    icon: "♨",
    desc: "Genuine crackling flames & snapping hearth wood · warm analog texture",
    file: "Real Crackling Fire.mp3",
    sizeLabel: "6.2 MB",
    url: "https://archive.org/download/78_forest-fire-flames-crackling-and-trees-snapping_gbia0426560b/FOREST%20FIRE%20(Flames%20crackling%20and%20tree's%20snapping).mp3",
  },
  {
    id: "real-forest",
    name: "Forest Birdsong",
    jp: "森のさえずり",
    icon: "❀",
    desc: "Peaceful morning woodland birdsong & gentle breeze field recording",
    file: "Forest Birdsong.mp3",
    sizeLabel: "7.4 MB",
    url: "https://archive.org/download/naturesounds-soundtheraphy/Relaxing%20Nature%20Sounds%20-%20Birdsong%20Sound.mp3",
  },
  {
    id: "real-cafe",
    name: "Berlin Study Café",
    jp: "街角カフェ",
    icon: "☕",
    desc: "Real street-side coffee shop murmur & ambient room warmth (Aporee CC)",
    file: "Berlin Study Cafe.mp3",
    sizeLabel: "9.2 MB",
    url: "https://archive.org/download/aporee_72_30074/berlinSanderstrRingo141122.mp3",
  },
];

ipcMain.handle("ambience:list-packs", () => {
  const folder = ensureLibrary().ambience;
  return AMBIENCE_PACKS.map((p) => {
    const dest = path.join(folder, p.file);
    let installed = false;
    try {
      if (fs.existsSync(dest) && fs.statSync(dest).size > 4096) installed = true;
    } catch {}
    return {
      id: p.id,
      name: p.name,
      jp: p.jp,
      icon: p.icon,
      desc: p.desc,
      file: p.file,
      sizeLabel: p.sizeLabel,
      installed,
      url: `/local-ambience/${encodeURIComponent(p.file)}`,
    };
  });
});

ipcMain.handle("ambience:download-pack", async (_, packId) => {
  const pack = AMBIENCE_PACKS.find((p) => p.id === packId);
  if (!pack) return { ok: false, error: "Ambience pack not found" };
  const folder = ensureLibrary().ambience;
  fs.mkdirSync(folder, { recursive: true });
  const dest = path.join(folder, pack.file);
  const looksLikeMp3 = (buf) =>
    buf.length > 4096 &&
    (buf.subarray(0, 3).toString("ascii") === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));

  try {
    win?.webContents.send("ambience:pack-progress", { packId, percent: 15 });
    const u = new URL(pack.url);
    if (u.protocol !== "https:" || !u.hostname.endsWith("archive.org")) {
      return { ok: false, error: "Blocked host" };
    }
    const res = await net.fetch(pack.url, { headers: { "User-Agent": `Shiori/${effectiveVersion}` } });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    if (!looksLikeMp3(buf)) return { ok: false, error: "Invalid MP3 payload" };
    fs.writeFileSync(dest, buf);
    win?.webContents.send("ambience:pack-progress", { packId, percent: 100 });
    return { ok: true, id: pack.id, file: pack.file, url: `/local-ambience/${encodeURIComponent(pack.file)}` };
  } catch (err) {
    return { ok: false, error: err?.message || "Download failed" };
  }
});

// Portable profile mirror inside My Shiori/Data/shiori-profile.json
ipcMain.handle("data:sync-profile", (_, json) => {
  try {
    const lib = ensureLibrary();
    fs.writeFileSync(path.join(lib.data, "shiori-profile.json"), String(json || ""), "utf8");
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle("data:read-profile", () => {
  try {
    const lib = ensureLibrary();
    const p = path.join(lib.data, "shiori-profile.json");
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p, "utf8");
  } catch {
    return null;
  }
});

ipcMain.handle("music:get-folder", () => {
  const folder = getActiveMusicFolder() || ensureLibrary().music;
  return { folder, files: folder ? listMusic(folder) : [] };
});

ipcMain.handle("music:choose-folder", async () => {
  const lib = ensureLibrary();
  const result = await dialog.showOpenDialog(win, {
    title: "Choose a music folder",
    defaultPath: getActiveMusicFolder() || lib.music,
    properties: ["openDirectory"],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const folder = result.filePaths[0];
  const s = readSettings();
  delete s.musicFolderCleared;
  writeSettings({ ...s, musicFolder: folder });
  return { folder, files: listMusic(folder) };
});

ipcMain.handle("music:clear-folder", () => {
  const s = readSettings();
  delete s.musicFolder;
  s.musicFolderCleared = true;
  writeSettings(s);
  return true;
});

// Export / import of all app data (full backup)
ipcMain.handle("data:export", async (_, json) => {
  const lib = ensureLibrary();
  const stamp = new Date().toISOString().slice(0, 10);
  const result = await dialog.showSaveDialog(win, {
    title: "Export full Shiori backup",
    defaultPath: path.join(lib.backups, `shiori-backup-${stamp}.json`),
    filters: [{ name: "Shiori Backup (JSON)", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePath) return null;
  fs.writeFileSync(result.filePath, json, "utf8");
  return result.filePath;
});

ipcMain.handle("data:import", async () => {
  const lib = ensureLibrary();
  const result = await dialog.showOpenDialog(win, {
    title: "Import full Shiori backup",
    defaultPath: lib.backups,
    properties: ["openFile"],
    filters: [{ name: "Shiori Backup (JSON)", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return fs.readFileSync(result.filePaths[0], "utf8");
});

// Export / import of Recall flashcard decks only (non-destructive merge)
ipcMain.handle("decks:export", async (_, json) => {
  const lib = ensureLibrary();
  const stamp = new Date().toISOString().slice(0, 10);
  const result = await dialog.showSaveDialog(win, {
    title: "Export Recall flashcard decks",
    defaultPath: path.join(lib.flashcards, `shiori-decks-${stamp}.json`),
    filters: [{ name: "Shiori Decks (JSON)", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePath) return null;
  fs.writeFileSync(result.filePath, json, "utf8");
  return result.filePath;
});

ipcMain.handle("decks:import", async () => {
  const lib = ensureLibrary();
  const result = await dialog.showOpenDialog(win, {
    title: "Import flashcard decks (.json, .csv, .tsv, .txt)",
    defaultPath: lib.flashcards,
    properties: ["openFile"],
    filters: [
      { name: "Flashcard Decks (JSON, CSV, TSV, TXT)", extensions: ["json", "csv", "tsv", "txt"] },
      { name: "All Files", extensions: ["*"] },
    ],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  return { name: path.basename(filePath), content: fs.readFileSync(filePath, "utf8") };
});

// App info, hybrid in-app updater (hot-patch + silent installer), and desktop settings
ipcMain.handle("app:get-info", () => ({
  version: effectiveVersion,
  shellVersion: app.getVersion(),
  patched: Boolean(activePatchRoot),
  platform: process.platform,
  repoUrl: GITHUB_URL,
  releasesUrl: `${GITHUB_URL}/releases`,
}));

function isAllowedGithubUrl(url) {
  try {
    const u = new URL(String(url || ""));
    return u.protocol === "https:" && (u.hostname === "github.com" || u.hostname.endsWith(".githubusercontent.com"));
  } catch {
    return false;
  }
}

ipcMain.handle("app:check-update", async () => {
  const current = effectiveVersion;
  const shellVersion = app.getVersion();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await net.fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      signal: ctrl.signal,
      headers: {
        "Accept": "application/vnd.github+json",
        "User-Agent": `Shiori/${current}`,
      },
    });
    if (!res.ok) return { ok: false, current, reason: res.status === 403 ? "rate-limited" : `http-${res.status}` };
    const rel = await res.json();
    const latest = String(rel.tag_name || rel.name || "").replace(/^v/i, "").trim();
    const assets = Array.isArray(rel.assets) ? rel.assets : [];

    // Check for lightweight hot-patch bundle (shiori-patch.json + shiori-patch.tar.gz)
    const patchMetaAsset = assets.find((a) => a.name === "shiori-patch.json");
    const patchArchiveAsset = assets.find((a) => a.name === "shiori-patch.tar.gz");
    let updateMode = "installer";
    let patchUrl = null;
    let patchSha256 = null;
    let patchSize = 0;

    if (patchMetaAsset && patchArchiveAsset && latest && compareVersions(latest, current) > 0) {
      try {
        const mRes = await net.fetch(patchMetaAsset.browser_download_url, {
          signal: ctrl.signal,
          headers: { "User-Agent": `Shiori/${current}` },
        });
        if (mRes.ok) {
          const manifest = await mRes.json();
          const minShell = String(manifest.minShellVersion || "0.0.0");
          if (compareVersions(shellVersion, minShell) >= 0 && manifest.sha256) {
            updateMode = "patch";
            patchUrl = patchArchiveAsset.browser_download_url;
            patchSha256 = String(manifest.sha256).toLowerCase();
            patchSize = Number(manifest.size || patchArchiveAsset.size || 0);
          }
        }
      } catch {}
    }

    let picked = null;
    if (process.platform === "win32") {
      picked = assets.find((a) => /\.exe$/i.test(a.name || ""));
    } else if (process.platform === "linux") {
      picked = assets.find((a) => /\.AppImage$/i.test(a.name || "")) || assets.find((a) => /\.tar\.gz$/i.test(a.name || "") && a.name !== "shiori-patch.tar.gz");
    }
    const releaseUrl = rel.html_url || `${GITHUB_URL}/releases/latest`;
    return {
      ok: true,
      current,
      shellVersion,
      latest,
      updateAvailable: Boolean(latest && compareVersions(latest, current) > 0),
      updateMode,
      patchUrl,
      patchSha256,
      patchSize,
      releaseUrl,
      downloadUrl: picked?.browser_download_url || releaseUrl,
      downloadName: picked?.name || "",
      downloadSize: Number(picked?.size || 0),
      notes: String(rel.body || "").trim(),
      publishedAt: rel.published_at || "",
    };
  } catch {
    return { ok: false, current, reason: "offline" };
  } finally {
    clearTimeout(timer);
  }
});

function emitUpdateProgress(payload) {
  try { win?.webContents.send("update:progress", payload); } catch {}
}

ipcMain.handle("app:install-update", async (_, info) => {
  if (updateInProgress) return { ok: false, error: "Update already in progress" };
  const mode = info?.updateMode === "patch" && info?.patchUrl ? "patch" : "installer";
  const url = mode === "patch" ? info.patchUrl : info?.downloadUrl;
  if (!isAllowedGithubUrl(url)) return { ok: false, error: "Invalid update URL" };

  updateInProgress = true;
  pendingInstallerPath = null;
  try {
    emitUpdateProgress({ stage: "connecting", mode, percent: 4, receivedBytes: 0, totalBytes: mode === "patch" ? (info.patchSize || 0) : (info.downloadSize || 0), speedBps: 0 });
    const res = await net.fetch(url, { headers: { "User-Agent": `Shiori/${effectiveVersion}` } });
    if (!res.ok || !res.body) throw new Error(`Download failed (HTTP ${res.status})`);

    const totalBytes = Number(res.headers.get("content-length")) || (mode === "patch" ? info.patchSize : info.downloadSize) || 0;
    const reader = res.body.getReader();
    const chunks = [];
    let receivedBytes = 0;
    const t0 = Date.now();
    let lastEmit = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(Buffer.from(value));
      receivedBytes += value.byteLength;
      const now = Date.now();
      if (now - lastEmit >= 55) {
        lastEmit = now;
        const elapsedSec = Math.max(0.15, (now - t0) / 1000);
        const speedBps = Math.round(receivedBytes / elapsedSec);
        const dlFrac = totalBytes > 0 ? Math.min(1, receivedBytes / totalBytes) : 0.5;
        const percent = Math.round(8 + dlFrac * 74); // 8% -> 82%
        emitUpdateProgress({ stage: "downloading", mode, percent, receivedBytes, totalBytes, speedBps });
      }
    }

    const fullBuf = Buffer.concat(chunks);
    emitUpdateProgress({ stage: "verifying", mode, percent: 86, receivedBytes: fullBuf.length, totalBytes: fullBuf.length, speedBps: 0 });

    if (mode === "patch") {
      const actualHash = crypto.createHash("sha256").update(fullBuf).digest("hex").toLowerCase();
      if (info.patchSha256 && actualHash !== String(info.patchSha256).toLowerCase()) {
        throw new Error("Checksum verification failed — download may be corrupted.");
      }
      emitUpdateProgress({ stage: "installing", mode, percent: 93, receivedBytes: fullBuf.length, totalBytes: fullBuf.length, speedBps: 0 });

      const rootDir = patchDir();
      const staging = path.join(rootDir, `staging-${Date.now()}`);
      const currentDir = patchCurrentDir();
      const backupDir = path.join(rootDir, `prev-${Date.now()}`);

      extractTarGz(fullBuf, staging);
      if (!fs.existsSync(path.join(staging, "index.html"))) {
        fs.rmSync(staging, { recursive: true, force: true });
        throw new Error("Patch archive is missing index.html");
      }
      if (fs.existsSync(currentDir)) fs.renameSync(currentDir, backupDir);
      fs.renameSync(staging, currentDir);
      fs.writeFileSync(patchMetaPath(), JSON.stringify({
        version: String(info.latest || ""),
        shellVersion: app.getVersion(),
        appliedAt: new Date().toISOString(),
      }, null, 2), "utf8");
      if (fs.existsSync(backupDir)) {
        try { fs.rmSync(backupDir, { recursive: true, force: true }); } catch {}
      }
      refreshActivePatch();
      emitUpdateProgress({ stage: "ready", mode: "patch", percent: 100, receivedBytes: fullBuf.length, totalBytes: fullBuf.length, version: info.latest });
      return { ok: true, mode: "patch", version: info.latest };
    }

    // Installer mode: save to temp for silent upgrade
    const safeName = path.basename(info.downloadName || (process.platform === "win32" ? `Shiori-Setup-${info.latest}.exe` : `Shiori-${info.latest}.AppImage`));
    const outPath = path.join(app.getPath("temp"), safeName);
    emitUpdateProgress({ stage: "installing", mode: "installer", percent: 93, receivedBytes: fullBuf.length, totalBytes: fullBuf.length, speedBps: 0 });
    fs.writeFileSync(outPath, fullBuf);
    if (process.platform === "linux") {
      try { fs.chmodSync(outPath, 0o755); } catch {}
    }
    pendingInstallerPath = outPath;
    emitUpdateProgress({ stage: "ready", mode: "installer", percent: 100, receivedBytes: fullBuf.length, totalBytes: fullBuf.length, version: info.latest });
    return { ok: true, mode: "installer", version: info.latest };
  } catch (err) {
    emitUpdateProgress({ stage: "error", mode, error: err.message || "Update failed" });
    return { ok: false, error: err.message || "Update failed" };
  } finally {
    updateInProgress = false;
  }
});

ipcMain.handle("app:finish-update", (_, mode) => {
  if (mode === "patch") {
    refreshActivePatch();
    if (win) win.loadURL(serverUrl);
    if (miniWin) miniWin.loadURL(`${serverUrl}/mini.html`);
    return { ok: true, action: "reloaded" };
  }
  if (pendingInstallerPath && fs.existsSync(pendingInstallerPath)) {
    const file = pendingInstallerPath;
    pendingInstallerPath = null;
    if (process.platform === "win32") {
      // Launch NSIS installer silently; it updates in place and restarts Shiori
      const child = spawn(file, ["/S"], { detached: true, stdio: "ignore" });
      child.unref();
      isQuitting = true;
      app.quit();
      return { ok: true, action: "installer-launched" };
    }
    if (process.platform === "linux" && process.env.APPIMAGE && fs.existsSync(process.env.APPIMAGE)) {
      try {
        fs.copyFileSync(file, process.env.APPIMAGE);
        fs.chmodSync(process.env.APPIMAGE, 0o755);
        app.relaunch();
        isQuitting = true;
        app.quit();
        return { ok: true, action: "appimage-replaced" };
      } catch {}
    }
    shell.showItemInFolder(file);
    return { ok: true, action: "revealed" };
  }
  return { ok: false };
});

ipcMain.handle("app:open-external", (_, url) => {
  if (isAllowedGithubUrl(url)) {
    shell.openExternal(String(url));
    return true;
  }
  return false;
});

ipcMain.handle("app:get-desktop-settings", () => {
  const s = readSettings();
  let launchAtLogin = Boolean(s.launchAtLogin);
  try {
    if (app.isPackaged) launchAtLogin = Boolean(app.getLoginItemSettings().openAtLogin);
  } catch {}
  return {
    closeToTray: Boolean(s.closeToTray),
    launchAtLogin,
  };
});

ipcMain.handle("app:set-desktop-settings", (_, patch) => {
  const next = { ...readSettings() };
  if (typeof patch?.closeToTray === "boolean") next.closeToTray = patch.closeToTray;
  if (typeof patch?.launchAtLogin === "boolean") {
    next.launchAtLogin = patch.launchAtLogin;
    try {
      if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: patch.launchAtLogin });
    } catch {}
  }
  writeSettings(next);
  return { closeToTray: Boolean(next.closeToTray), launchAtLogin: Boolean(next.launchAtLogin) };
});

ipcMain.handle("app:open-data-folder", () => {
  shell.openPath(app.getPath("userData"));
  return true;
});

ipcMain.handle("app:get-paths", () => {
  const lib = ensureLibrary();
  const activeMusic = getActiveMusicFolder();
  return {
    appPath: app.isPackaged ? path.dirname(app.getPath("exe")) : ROOT,
    userData: app.getPath("userData"),
    settingsFile: settingsPath(),
    documents: app.getPath("documents"),
    libraryRoot: lib.root,
    libraryMusic: lib.music,
    libraryFlashcards: lib.flashcards,
    libraryBackups: lib.backups,
    musicFolder: activeMusic,
    musicFilesCount: activeMusic ? listMusic(activeMusic).length : 0,
    deckFiles: listDeckFiles(lib.flashcards),
    isCustomLibrary: Boolean(readSettings().libraryDir),
  };
});

ipcMain.handle("library:choose-root", async () => {
  const cur = ensureLibrary().root;
  const result = await dialog.showOpenDialog(win, {
    title: "Choose your My Shiori library folder",
    defaultPath: cur,
    properties: ["openDirectory", "createDirectory"],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const chosen = result.filePaths[0];
  const s = readSettings();
  writeSettings({ ...s, libraryDir: chosen });
  return ensureLibrary();
});

ipcMain.handle("library:read-decks", () => {
  const lib = ensureLibrary();
  const files = listDeckFiles(lib.flashcards);
  return {
    folder: lib.flashcards,
    files: files.map((name) => {
      try {
        return { name, content: fs.readFileSync(path.join(lib.flashcards, name), "utf8") };
      } catch {
        return null;
      }
    }).filter(Boolean),
  };
});

ipcMain.handle("app:open-folder", (_, which) => {
  const lib = ensureLibrary();
  const map = {
    library: lib.root,
    music: getActiveMusicFolder() || lib.music,
    ambience: lib.ambience,
    flashcards: lib.flashcards,
    backups: lib.backups,
    app: app.isPackaged ? path.dirname(app.getPath("exe")) : ROOT,
    data: lib.data,
    documents: app.getPath("documents"),
  };
  const target = map[which];
  if (!target) return false;
  shell.openPath(target);
  return true;
});

// --------------------------------------------------------------------------
// Lifecycle
// --------------------------------------------------------------------------
if (process.platform === "win32") app.setAppUserModelId("com.shiori.focus");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", showMain);
  app.whenReady().then(() => {
    refreshActivePatch();
    ensureLibrary();
    createWindow();
  });
}

app.on("before-quit", () => { isQuitting = true; });

app.on("window-all-closed", () => {
  if (localServer) localServer.close();
  tray?.destroy();
  tray = null;
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

const {
  app, BrowserWindow, ipcMain, session, Tray, Menu, nativeImage, Notification, dialog, net, shell,
} = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const { spawn } = require("child_process");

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

Drop your own files into these subfolders — Shiori picks them up directly:

1. Music/
   Put .mp3, .m4a, .flac, .wav, .ogg, or .opus files here.
   They appear automatically in Sound -> Local (offline playback).

2. Flashcards/
   Put .txt ("Front :: Back" with "# Deck Name" headers), .csv, .tsv (Anki/Quizlet),
   or .json deck files here. Click "Sync Folder" in Recall (or Settings -> Library)
   to import new cards without overwriting your existing decks.

3. Backups/
   Default save folder when you export a full Shiori backup or flashcard decks.

Your internal app database stays safely stored in AppData so app updates never wipe it.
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
  if (app.isPackaged) {
    const exeDir = path.dirname(app.getPath("exe"));
    if (canUseInstallLibrary(exeDir)) return path.join(exeDir, "My Shiori");
  }
  return path.join(app.getPath("documents"), "Shiori");
}

function ensureLibrary() {
  const root = resolveLibraryRoot();
  const music = path.join(root, "Music");
  const flashcards = path.join(root, "Flashcards");
  const backups = path.join(root, "Backups");
  try {
    fs.mkdirSync(music, { recursive: true });
    fs.mkdirSync(flashcards, { recursive: true });
    fs.mkdirSync(backups, { recursive: true });
    const guide = path.join(root, "HOW-TO-USE.txt");
    if (!fs.existsSync(guide)) fs.writeFileSync(guide, LIBRARY_README, "utf8");
  } catch {}
  return { root, music, flashcards, backups };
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

  // Local music: /local-music/<file name inside the chosen or library music folder>
  if (rel.startsWith("local-music/")) {
    const folder = getActiveMusicFolder();
    if (!folder) return null;
    const file = path.resolve(folder, rel.slice("local-music/".length));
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

// Local music folder
function listMusic(folder) {
  try {
    return fs.readdirSync(folder, { withFileTypes: true })
      .filter((d) => d.isFile() && AUDIO_EXTS.has(path.extname(d.name).toLowerCase()))
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } catch {
    return [];
  }
}

ipcMain.handle("music:get-folder", () => {
  const folder = getActiveMusicFolder();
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
    flashcards: lib.flashcards,
    backups: lib.backups,
    app: app.isPackaged ? path.dirname(app.getPath("exe")) : ROOT,
    data: app.getPath("userData"),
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

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("winControls", {
  minimize: () => ipcRenderer.send("win:minimize"),
  close: () => ipcRenderer.send("win:close"),
  hide: () => ipcRenderer.send("win:hide"),
  toggleMaximize: () => ipcRenderer.invoke("win:toggle-maximize"),
  togglePin: () => ipcRenderer.invoke("win:toggle-pin"),
  onMaximizedChanged: (cb) => ipcRenderer.on("win:maximized-changed", (_, val) => cb(val)),
});

contextBridge.exposeInMainWorld("shioriNative", {
  // Mini player + tray bridge
  openMini: () => ipcRenderer.send("mini:open"),
  closeMini: () => ipcRenderer.send("mini:close"),
  showMain: () => ipcRenderer.send("mini:show-main"),
  miniCommand: (cmd) => ipcRenderer.send("mini:cmd", cmd),
  pushState: (state) => ipcRenderer.send("state:update", state),
  onState: (cb) => ipcRenderer.on("state:update", (_, s) => cb(s)),
  onCommand: (cb) => ipcRenderer.on("cmd", (_, c) => cb(c)),

  notify: (title, body) => ipcRenderer.send("notify", { title, body }),

  // YouTube metadata + in-app search
  ytLookup: (kind, id) => ipcRenderer.invoke("yt:lookup", { kind, id }),
  ytSearch: (query) => ipcRenderer.invoke("yt:search", query),

  // Local music folder & 1-click free offline study packs
  getMusicFolder: () => ipcRenderer.invoke("music:get-folder"),
  chooseMusicFolder: () => ipcRenderer.invoke("music:choose-folder"),
  clearMusicFolder: () => ipcRenderer.invoke("music:clear-folder"),
  listOfflinePacks: () => ipcRenderer.invoke("music:list-offline-packs"),
  downloadOfflinePack: (packId) => ipcRenderer.invoke("music:download-offline-pack", packId),
  onPackProgress: (cb) => ipcRenderer.on("music:pack-progress", (_, p) => cb(p)),

  // 1-click CC0 real field-recording ambience packs (My Shiori/Ambience)
  listAmbiencePacks: () => ipcRenderer.invoke("ambience:list-packs"),
  downloadAmbiencePack: (packId) => ipcRenderer.invoke("ambience:download-pack", packId),
  onAmbienceProgress: (cb) => ipcRenderer.on("ambience:pack-progress", (_, p) => cb(p)),

  // Full backup (Rhythm), portable My Shiori/Data profile mirror & Recall deck import/export
  exportData: (json) => ipcRenderer.invoke("data:export", json),
  importData: () => ipcRenderer.invoke("data:import"),
  syncProfile: (json) => ipcRenderer.invoke("data:sync-profile", json),
  readProfile: () => ipcRenderer.invoke("data:read-profile"),
  exportDecks: (json) => ipcRenderer.invoke("decks:export", json),
  importDecks: () => ipcRenderer.invoke("decks:import"),

  // App info, hybrid in-app updater & desktop settings
  getAppInfo: () => ipcRenderer.invoke("app:get-info"),
  checkUpdate: () => ipcRenderer.invoke("app:check-update"),
  installUpdate: (info) => ipcRenderer.invoke("app:install-update", info),
  finishUpdate: (mode) => ipcRenderer.invoke("app:finish-update", mode),
  onUpdateProgress: (cb) => ipcRenderer.on("update:progress", (_, p) => cb(p)),
  openExternal: (url) => ipcRenderer.invoke("app:open-external", url),
  getDesktopSettings: () => ipcRenderer.invoke("app:get-desktop-settings"),
  setDesktopSettings: (patch) => ipcRenderer.invoke("app:set-desktop-settings", patch),
  openDataFolder: () => ipcRenderer.invoke("app:open-data-folder"),
  getPaths: () => ipcRenderer.invoke("app:get-paths"),
  openFolder: (which) => ipcRenderer.invoke("app:open-folder", which),
  chooseLibraryRoot: () => ipcRenderer.invoke("library:choose-root"),
  readLibraryDecks: () => ipcRenderer.invoke("library:read-decks"),
});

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

  // YouTube metadata (title, embeddable?)
  ytLookup: (kind, id) => ipcRenderer.invoke("yt:lookup", { kind, id }),

  // Local music folder
  getMusicFolder: () => ipcRenderer.invoke("music:get-folder"),
  chooseMusicFolder: () => ipcRenderer.invoke("music:choose-folder"),
  clearMusicFolder: () => ipcRenderer.invoke("music:clear-folder"),

  // Full backup (Rhythm) & Recall deck import/export
  exportData: (json) => ipcRenderer.invoke("data:export", json),
  importData: () => ipcRenderer.invoke("data:import"),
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

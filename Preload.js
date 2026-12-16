const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("winControls", {
  minimize: () => ipcRenderer.send("win:minimize"),
  close: () => ipcRenderer.send("win:close"),
  toggleMaximize: () => ipcRenderer.invoke("win:toggle-maximize"),
  togglePin: () => ipcRenderer.invoke("win:toggle-pin"),
  toggleCompact: () => ipcRenderer.invoke("win:toggle-compact"),
  onMaximizedChanged: (cb) => ipcRenderer.on("win:maximized-changed", (_, val) => cb(val)),
});

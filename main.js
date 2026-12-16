const { app, BrowserWindow, ipcMain, session } = require("electron");
const path = require("path");

let win;
let isCompact = false;
let savedBounds = null;

function createWindow() {
  // Ensure YouTube embeds work cleanly when loaded from local file:// in Electron
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*", "*://*.ytimg.com/*"] },
    (details, callback) => {
      details.requestHeaders["Referer"] = "https://www.youtube.com/";
      callback({ requestHeaders: details.requestHeaders });
    }
  );

  const iconPath = path.join(
    __dirname,
    "assets",
    process.platform === "win32" ? "icon.ico" : "icon.png"
  );

  win = new BrowserWindow({
    width: 1140,
    height: 750,
    minWidth: 780,
    minHeight: 560,
    frame: false,
    backgroundColor: "#0b0d12",
    title: "Shiori — Focus Sanctuary",
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "Preload.js"),
    },
  });

  win.loadFile("index.html");

  win.on("maximize", () => win.webContents.send("win:maximized-changed", true));
  win.on("unmaximize", () => win.webContents.send("win:maximized-changed", false));
}

ipcMain.on("win:minimize", () => win?.minimize());
ipcMain.on("win:close", () => win?.close());

ipcMain.handle("win:toggle-maximize", () => {
  if (!win) return false;
  if (win.isMaximized()) {
    win.unmaximize();
    return false;
  }
  win.maximize();
  return true;
});

ipcMain.handle("win:toggle-pin", () => {
  if (!win) return false;
  const next = !win.isAlwaysOnTop();
  win.setAlwaysOnTop(next);
  return next;
});

ipcMain.handle("win:toggle-compact", () => {
  if (!win) return false;
  if (!isCompact) {
    if (win.isMaximized()) win.unmaximize();
    savedBounds = win.getBounds();
    win.setMinimumSize(380, 500);
    win.setSize(420, 580, true);
    isCompact = true;
  } else {
    win.setMinimumSize(780, 560);
    if (savedBounds) {
      win.setBounds(savedBounds, true);
    } else {
      win.setSize(1140, 750, true);
    }
    isCompact = false;
  }
  return isCompact;
});

if (process.platform === "win32") {
  app.setAppUserModelId("com.shiori.focus");
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

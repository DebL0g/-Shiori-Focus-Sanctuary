const { app, BrowserWindow, ipcMain, session } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

let win;
let localServer;
let serverUrl = "";
let isCompact = false;
let savedBounds = null;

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
};

function startLocalServer(port = 43921) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      const relPath = cleanUrl === "/" ? "index.html" : decodeURIComponent(cleanUrl).replace(/^\/+/, "");
      const filePath = path.resolve(__dirname, relPath);

      // Keep requests strictly inside the project directory
      if (!filePath.startsWith(path.resolve(__dirname))) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        res.end(data);
      });
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE" && port !== 0) {
        startLocalServer(0).then(resolve, reject);
      } else {
        reject(err);
      }
    });

    server.listen(port, "127.0.0.1", () => {
      const addr = server.address();
      localServer = server;
      serverUrl = `http://127.0.0.1:${addr.port}`;
      resolve(serverUrl);
    });
  });
}

const EXTRA_GALLERY_SYNC = [
  ["585749495326594806.jpg", "bamboo-wanderer.jpg"],
  ["1019502434417989899.jpg", "pressed-bloom.jpg"],
  ["田浦🌻有償依頼受付中 (@ta_u_la) on X.jpg", "sakura-gaze.jpg"],
  ["rn_image_picker_lib_temp_f7f17fdb-4be0-4025-adba-1f6e8c93fd5a.jpg", "camellia-shade.jpg"],
  ["rn_image_picker_lib_temp_ff842466-d253-47b0-be36-c52ca9132dfc.jpg", "crimson-ribbon.jpg"],
  ["72479875251643845.jpg", "phantom-dragon.jpg"],
  ["720083427904126657.jpg", "kasa-spirit.jpg"],
];

function syncExtraGallery() {
  const pfpDir = "D:\\Pictures\\pfp";
  const destDir = path.join(__dirname, "assets", "gallery");
  try {
    fs.mkdirSync(destDir, { recursive: true });
    for (const [srcName, dstName] of EXTRA_GALLERY_SYNC) {
      const src = path.join(pfpDir, srcName);
      const dst = path.join(destDir, dstName);
      if (!fs.existsSync(dst) && fs.existsSync(src)) {
        fs.copyFileSync(src, dst);
      }
    }
  } catch {}
}

async function createWindow() {
  syncExtraGallery();
  const url = await startLocalServer(43921);

  // Send a clean HTTP Referer so YouTube embeds never reject playback
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*", "*://*.googlevideo.com/*", "*://*.ytimg.com/*"] },
    (details, callback) => {
      details.requestHeaders["Referer"] = `${url}/`;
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

  win.loadURL(url);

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
  if (localServer) localServer.close();
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

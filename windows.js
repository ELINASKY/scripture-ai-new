// Output windows (projector and program) open on the display the operator chose; also the keep-on-top switch.
const { BrowserWindow, session } = require("electron");
const outputs = require("./outputs");
function register({ ipcMain, screen, win }) {
  const outs = {}; let pending = null; const kindOf = (u) => (/#program/.test(u) ? "program" : /#output/.test(u) ? "presentation" : null);
  const disp = () => outputs.describe(screen.getAllDisplays(), screen.getPrimaryDisplay().id);
  win.webContents.setWindowOpenHandler(({ url }) => {
    const base = { autoHideMenuBar: true, backgroundColor: "#000000", title: "Scripture AI Output", webPreferences: { backgroundThrottling: false } }, kind = kindOf(url);
    if (kind && pending && pending.kind === kind) { const b = outputs.boundsFor(screen.getAllDisplays(), screen.getPrimaryDisplay().id, pending.target, pending.custom); pending = null; return { action: "allow", overrideBrowserWindowOptions: { ...base, x: b.x, y: b.y, width: b.width, height: b.height, frame: b.frame, fullscreen: b.full, resizable: !b.full, thickFrame: b.frame } }; }
    return { action: "allow", overrideBrowserWindowOptions: base };
  });
  win.webContents.on("did-create-window", (child, { url }) => {
    const kind = kindOf(url); if (!kind) return; outs[kind] = child; child.on("closed", () => { if (outs[kind] === child) delete outs[kind]; if (win && !win.isDestroyed()) win.webContents.send("sai:outputClosed", kind); });
  });
  ipcMain.handle("sai:displays", () => disp());
  ipcMain.handle("sai:placeOutput", (e, cfg) => { pending = cfg; return outputs.boundsFor(screen.getAllDisplays(), screen.getPrimaryDisplay().id, cfg.target, cfg.custom); });
  ipcMain.handle("sai:closeOutput", (e, kind) => { const w = outs[kind]; if (w && !w.isDestroyed()) w.close(); return true; });
  ipcMain.handle("sai:outputs", () => Object.fromEntries(Object.entries(outs).filter(([, w]) => w && !w.isDestroyed()).map(([k, w]) => [k, { bounds: w.getBounds(), full: w.isFullScreen() }])));
  const tell = () => { if (win && !win.isDestroyed()) win.webContents.send("sai:displaysChanged", disp()); };
  for (const ev of ["display-added", "display-removed", "display-metrics-changed"]) screen.on(ev, tell);

  // Zoom: its web client runs in its own window (it stays signed in), and the mixer captures that window as an input
  let zoomWin = null;
  ipcMain.handle("sai:zoomOpen", (e, cfg) => {
    const ses = session.fromPartition("persist:zoom"), ua = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;
    ses.setPermissionRequestHandler((wc, perm, cb) => cb(["media", "audioCapture", "videoCapture", "fullscreen", "notifications", "clipboard-sanitized-write", "display-capture", "speaker-selection"].includes(perm)));
    ses.setPermissionCheckHandler(() => true);
    const url = cfg && /^https:\/\/([\w-]+\.)*(zoom\.us|zoom\.com|zoomgov\.com)\//.test(cfg.url || "") ? cfg.url : "";
    if (zoomWin && !zoomWin.isDestroyed()) { if (url) zoomWin.loadURL(url); if (cfg && cfg.show !== false) zoomWin.show(); }
    else {
      zoomWin = new BrowserWindow({ width: 1280, height: 760, useContentSize: true, title: "Zoom", autoHideMenuBar: true, backgroundColor: "#1c1c1e", webPreferences: { partition: "persist:zoom", backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, sandbox: true } });
      zoomWin.webContents.setUserAgent(ua); const z = zoomWin; zoomWin.on("closed", () => { if (zoomWin === z) zoomWin = null; if (win && !win.isDestroyed()) win.webContents.send("sai:zoomClosed"); });
      zoomWin.loadURL(url || (process.env.SAI_E2E === "1" && cfg && cfg.test) || "https://zoom.us/signin"); // the test page is only possible in the automatic tests
    }
    return { id: zoomWin.getMediaSourceId(), title: zoomWin.getTitle() };
  });
  ipcMain.handle("sai:zoomSize", (e, w2, h2) => { if (!zoomWin || zoomWin.isDestroyed()) return null; zoomWin.setContentSize(Math.max(320, +w2 || 1280), Math.max(180, +h2 || 720)); return zoomWin.getContentSize(); });
  ipcMain.handle("sai:zoomClose", () => { if (zoomWin && !zoomWin.isDestroyed()) zoomWin.close(); return true; });
  ipcMain.handle("sai:alwaysOnTop", (e, on) => { if (typeof on === "boolean") win.setAlwaysOnTop(on, "floating"); return win.isAlwaysOnTop(); });
}
module.exports = { register };

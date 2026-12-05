const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("sai", {
  sources: () => ipcRenderer.invoke("sai:sources"), pickFolder: () => ipcRenderer.invoke("sai:pickFolder"),
  saveProject: (name) => ipcRenderer.invoke("sai:saveProject", name), openProject: () => ipcRenderer.invoke("sai:openProject"),
  displays: () => ipcRenderer.invoke("sai:displays"), placeOutput: (cfg) => ipcRenderer.invoke("sai:placeOutput", cfg), closeOutput: (k) => ipcRenderer.invoke("sai:closeOutput", k), outputs: () => ipcRenderer.invoke("sai:outputs"),
  onDisplays: (cb) => ipcRenderer.on("sai:displaysChanged", (e, d) => cb(d)), onOutputClosed: (cb) => ipcRenderer.on("sai:outputClosed", (e, k) => cb(k)),
  zoomOpen: (cfg) => ipcRenderer.invoke("sai:zoomOpen", cfg), zoomSize: (w, h) => ipcRenderer.invoke("sai:zoomSize", w, h), zoomClose: () => ipcRenderer.invoke("sai:zoomClose"), onZoomClosed: (cb) => ipcRenderer.on("sai:zoomClosed", () => cb()),
  alwaysOnTop: (on) => ipcRenderer.invoke("sai:alwaysOnTop", on),
  pathOf: (file) => { try { return webUtils.getPathForFile(file) || ""; } catch (e) { return ""; } },
});

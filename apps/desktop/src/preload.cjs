const { contextBridge, ipcRenderer } = require("electron");
// This preload is used only by the bundled connection screen, never by the remote website.
contextBridge.exposeInMainWorld(
  "aynikConnection",
  Object.freeze({
    settings: () => ipcRenderer.invoke("connection:settings"),
    connect: (url) => ipcRenderer.invoke("connection:connect", url),
  }),
);

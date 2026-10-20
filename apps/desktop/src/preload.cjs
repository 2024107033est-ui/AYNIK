const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "aynikConnection",
  Object.freeze({
    settings: () => ipcRenderer.invoke("connection:settings"),
    connect: (url) => ipcRenderer.invoke("connection:connect", url),
  }),
);

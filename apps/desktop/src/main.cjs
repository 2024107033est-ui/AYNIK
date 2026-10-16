const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  dialog,
  shell,
  session,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const { pathToFileURL } = require("node:url");
const {
  serverUrl,
  sameServer,
  externalHttps,
  partitionFor,
  csvDownload,
  remotePreferences,
} = require("./policy.cjs");
const setupFile = path.join(__dirname, "connection.html");
const setupUrl = pathToFileURL(setupFile).href;
const icon = path.join(__dirname, "../assets/icon.png");
let setupWindow,
  mainWindow,
  selectedUrl = "",
  lastMessage = "",
  connecting = false;
const configuredSessions = new Set();
const settingsPath = () =>
  path.join(app.getPath("userData"), "connection.json");

function trustedSetup(event) {
  return (
    setupWindow &&
    !setupWindow.isDestroyed() &&
    event.sender === setupWindow.webContents &&
    event.senderFrame === setupWindow.webContents.mainFrame &&
    event.senderFrame.url === setupUrl
  );
}
function configureSession(origin) {
  const partition = partitionFor(origin);
  const ses = session.fromPartition(partition);
  if (configuredSessions.has(partition)) return partition;
  configuredSessions.add(partition);
  ses.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  );
  ses.setPermissionCheckHandler(() => false);
  ses.on("will-download", (event, item) => {
    if (
      !csvDownload(
        item.getURLChain(),
        origin,
        item.getFilename(),
        item.getMimeType(),
      )
    ) {
      event.preventDefault();
      return;
    }
    item.setSaveDialogOptions({
      title: "Guardar resumen de AYNIK",
      defaultPath: path.join(
        app.getPath("downloads"),
        path.basename(item.getFilename()),
      ),
      filters: [{ name: "Resumen CSV", extensions: ["csv"] }],
    });
    item.once("done", (_event, state) => {
      if (state === "interrupted")
        dialog.showErrorBox(
          "Descarga interrumpida",
          "No se pudo guardar el CSV. Revisa la conexión e intenta nuevamente.",
        );
    });
  });
  return partition;
}
async function externalLink(target, win) {
  if (!externalHttps(target) || win.isDestroyed()) return;
  const answer = await dialog.showMessageBox(win, {
    type: "question",
    title: "Abrir enlace externo",
    buttons: ["Cancelar", "Abrir en navegador"],
    defaultId: 0,
    cancelId: 0,
    message: "Este enlace se abrirá fuera de AYNIK.",
    detail: new URL(target).origin,
  });
  if (answer.response === 1) await shell.openExternal(target).catch(() => {});
}
function protectWindow(win, origin) {
  win.webContents.on("will-attach-webview", (event) => event.preventDefault());
  win.webContents.on("will-navigate", (event) => {
    const target = event.url;
    if (!sameServer(target, origin)) {
      event.preventDefault();
      void externalLink(target, win);
    }
  });
  win.webContents.on("will-redirect", (event) => {
    const target = event.url;
    if (!sameServer(target, origin)) event.preventDefault();
  });
  win.webContents.on("will-frame-navigate", (event) => {
    if (!event.isMainFrame && !sameServer(event.url, origin))
      event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (sameServer(url, origin)) void win.loadURL(url).catch(() => {});
    else void externalLink(url, win);
    return { action: "deny" };
  });
  win.on("page-title-updated", (event) => {
    event.preventDefault();
    win.setTitle(`AYNIK · ${new URL(origin).host}`);
  });
  win.webContents.on("render-process-gone", () => {
    lastMessage = "La ventana se cerró inesperadamente. Vuelve a conectar.";
    showSetup();
  });
}
function showSetup() {
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.show();
    setupWindow.focus();
    return;
  }
  setupWindow = new BrowserWindow({
    width: 740,
    height: 850,
    minWidth: 460,
    minHeight: 660,
    show: false,
    title: "Conectar · AYNIK",
    icon,
    backgroundColor: "#f2f8f6",
    webPreferences: {
      ...remotePreferences,
      preload: path.join(__dirname, "preload.cjs"),
      partition: "aynik-setup",
    },
  });
  const win = setupWindow;
  win.webContents.session.setPermissionRequestHandler((_w, _p, cb) =>
    cb(false),
  );
  win.webContents.session.setPermissionCheckHandler(() => false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.on("will-attach-webview", (event) => event.preventDefault());
  win.once("ready-to-show", () => win.show());
  win.on("closed", () => {
    if (setupWindow === win) setupWindow = null;
  });
  void win.loadFile(setupFile);
}
async function connect(value) {
  if (connecting)
    return { ok: false, message: "Ya hay una conexión en curso." };
  let origin;
  try {
    origin = serverUrl(value);
  } catch (error) {
    return { ok: false, message: error.message };
  }
  connecting = true;
  let candidate, timeout;
  try {
    candidate = new BrowserWindow({
      width: 1280,
      height: 850,
      minWidth: 480,
      minHeight: 600,
      show: false,
      title: `AYNIK · ${new URL(origin).host}`,
      icon,
      backgroundColor: "#f2f8f6",
      webPreferences: {
        ...remotePreferences,
        partition: configureSession(origin),
      },
    });
    protectWindow(candidate, origin);
    await Promise.race([
      candidate.loadURL(origin + "/"),
      new Promise((_resolve, reject) => {
        timeout = setTimeout(() => reject(new Error("timeout")), 20000);
      }),
    ]);
    clearTimeout(timeout);
    selectedUrl = origin;
    lastMessage = "";
    try {
      await fs.writeFile(settingsPath(), JSON.stringify({ url: origin }), {
        encoding: "utf8",
        mode: 0o600,
      });
    } catch {
      dialog.showErrorBox(
        "Configuración no guardada",
        "La conexión está disponible, pero tendrás que introducir la dirección al volver a abrir AYNIK.",
      );
    }
    const previous = mainWindow;
    mainWindow = candidate;
    candidate.on("closed", () => {
      if (mainWindow === candidate) mainWindow = null;
    });
    candidate.show();
    if (previous && !previous.isDestroyed()) previous.close();
    if (setupWindow && !setupWindow.isDestroyed()) setupWindow.close();
    candidate.webContents.on(
      "did-fail-load",
      (_event, code, _description, _url, isMainFrame) => {
        if (isMainFrame && code !== -3) {
          lastMessage =
            "No se pudo cargar el servidor. Revisa tu conexión o vuelve a conectar.";
          showSetup();
        }
      },
    );
    return { ok: true };
  } catch {
    clearTimeout(timeout);
    if (candidate && !candidate.isDestroyed()) candidate.destroy();
    lastMessage =
      "No pudimos conectar. Comprueba la dirección, la conexión y que el servidor esté iniciado. No se aceptan certificados inválidos.";
    return { ok: false, message: lastMessage };
  } finally {
    connecting = false;
  }
}
function menus() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "AYNIK",
        submenu: [
          {
            label: "Cambiar servidor…",
            click: () => {
              lastMessage = "";
              showSetup();
            },
          },
          {
            label: "Abrir en navegador",
            click: () => {
              if (selectedUrl)
                void shell.openExternal(selectedUrl).catch(() => {});
            },
          },
          { type: "separator" },
          { role: "quit", label: "Salir" },
        ],
      },
      {
        label: "Navegación",
        submenu: [
          {
            label: "Inicio",
            click: () => {
              if (mainWindow && selectedUrl)
                void mainWindow.loadURL(selectedUrl).catch(() => {});
            },
          },
          {
            label: "Atrás",
            accelerator: "Alt+Left",
            click: () => {
              const nav = mainWindow?.webContents.navigationHistory;
              if (nav?.canGoBack()) nav.goBack();
            },
          },
          { role: "reload", label: "Recargar" },
          { type: "separator" },
          { role: "resetZoom", label: "Tamaño original" },
          { role: "zoomIn", label: "Acercar" },
          { role: "zoomOut", label: "Alejar" },
        ],
      },
      {
        label: "Edición",
        submenu: [
          { role: "undo", label: "Deshacer" },
          { role: "redo", label: "Rehacer" },
          { type: "separator" },
          { role: "cut", label: "Cortar" },
          { role: "copy", label: "Copiar" },
          { role: "paste", label: "Pegar" },
          { role: "selectAll", label: "Seleccionar todo" },
        ],
      },
    ]),
  );
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const win = setupWindow || mainWindow;
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });
  app.whenReady().then(async () => {
    app.setAppUserModelId("app.aynik.desktop");
    menus();
    ipcMain.handle("connection:settings", (event) => {
      if (!trustedSetup(event)) throw new Error("Solicitud no permitida.");
      return { url: selectedUrl, message: lastMessage };
    });
    ipcMain.handle("connection:connect", (event, url) => {
      if (!trustedSetup(event)) throw new Error("Solicitud no permitida.");
      return connect(url);
    });
    try {
      const config = JSON.parse(await fs.readFile(settingsPath(), "utf8"));
      selectedUrl = serverUrl(config.url);
    } catch {}
    // Keep the connection screen available during automatic reconnection and on failure.
    showSetup();
    if (selectedUrl) {
      const result = await connect(selectedUrl);
      if (!result.ok && setupWindow && !setupWindow.isDestroyed())
        await setupWindow.reload();
    }
  });
  app.on("window-all-closed", () => app.quit());
}

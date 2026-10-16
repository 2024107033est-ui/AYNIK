const { createHash } = require("node:crypto");
function serverUrl(value) {
  if (typeof value !== "string" || value.length > 2048)
    throw new Error("Introduce la dirección del servidor de AYNIK.");
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(
      "Introduce una dirección completa, por ejemplo https://encuestas.example.org.",
    );
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local))
    throw new Error(
      "Usa HTTPS. HTTP solo está permitido para pruebas en localhost.",
    );
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw new Error(
      "Usa solo la dirección base, sin usuario, contraseña, rutas ni parámetros.",
    );
  return url.origin;
}
function sameServer(target, origin) {
  try {
    const url = new URL(target);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      url.origin === origin
    );
  } catch {
    return false;
  }
}
function externalHttps(target) {
  try {
    const url = new URL(target);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
function partitionFor(origin) {
  return (
    "persist:aynik-" +
    createHash("sha256").update(serverUrl(origin)).digest("hex").slice(0, 24)
  );
}
function csvDownload(urls, origin, filename, mime) {
  return (
    urls.length > 0 &&
    urls.every((url) => sameServer(url, origin)) &&
    /^aynik-[a-f0-9-]+\.csv$/i.test(filename) &&
    mime.split(";")[0].toLowerCase() === "text/csv"
  );
}
const remotePreferences = Object.freeze({
  nodeIntegration: false,
  nodeIntegrationInSubFrames: false,
  nodeIntegrationInWorker: false,
  contextIsolation: true,
  sandbox: true,
  webSecurity: true,
  allowRunningInsecureContent: false,
  webviewTag: false,
  navigateOnDragDrop: false,
});
module.exports = {
  serverUrl,
  sameServer,
  externalHttps,
  partitionFor,
  csvDownload,
  remotePreferences,
};

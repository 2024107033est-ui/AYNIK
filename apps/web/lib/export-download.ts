export async function fetchExportBlob(
  endpoint: string,
  format: string,
  signal: AbortSignal,
): Promise<Blob> {
  const response = await fetch(`${endpoint}?format=${format}`, {
    signal: signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? "Tu sesión ha caducado. Ingresa de nuevo para descargar."
        : response.status === 403
          ? "No tienes permiso para descargar estos resultados."
          : "No se pudo preparar el archivo. Inténtalo de nuevo.",
    );
  }
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("json") || contentType.includes("text/html")) {
    throw new Error(
      "La respuesta no contiene un archivo. Actualiza la página e inténtalo de nuevo.",
    );
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error("El archivo está vacío. Inténtalo de nuevo.");
  return blob;
}

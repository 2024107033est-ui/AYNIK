"use client";

import { useEffect, useRef, useState } from "react";
import { fetchExportBlob } from "../lib/export-download";

const formats = [
  {
    key: "csv",
    title: "CSV",
    detail: "Datos para analizar en otras herramientas",
  },
  {
    key: "xlsx",
    title: "Excel",
    detail: "Hoja de cálculo lista para trabajar",
  },
  { key: "pdf", title: "PDF", detail: "Informe para leer y compartir" },
] as const;

export function ExportPanel({
  endpoint,
  sample = false,
}: {
  endpoint: string;
  sample?: boolean;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    setPending(null);
    setMessage("");
    setError("");
    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, [endpoint]);

  async function download(format: string, title: string) {
    if (activeRequest.current) return;
    setPending(format);
    setError("");
    setMessage(`Preparando ${title}…`);
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const blob = await fetchExportBlob(endpoint, format, controller.signal);
      if (activeRequest.current !== controller) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `aynik-${sample ? "muestra" : "resultados"}-${endpoint.split("/").at(-2)}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setMessage(`${title} listo. Revisa las descargas de tu navegador.`);
    } catch (cause) {
      if (activeRequest.current !== controller) return;
      setMessage("");
      setError(
        controller.signal.aborted
          ? "La descarga tardó demasiado. Vuelve a intentarlo."
          : cause instanceof Error && cause.name !== "TypeError"
            ? cause.message
            : "No se pudo conectar. Comprueba tu conexión y vuelve a intentarlo.",
      );
    } finally {
      clearTimeout(timeout);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setPending(null);
      }
    }
  }

  return (
    <section className="export-panel" aria-label="Descargar resultados">
      <div className="export-heading">
        <div>
          <span className="question-caption">Lleva tus resultados contigo</span>
          <h2>Descargar resumen{sample ? " de muestra" : ""}</h2>
        </div>
        <span className="badge">3 formatos</span>
      </div>
      <p>
        Frecuencias, porcentajes y estadísticas numéricas, sin textos ni datos
        personales.
      </p>
      <div className="export-grid">
        {formats.map((format) => (
          <button
            key={format.key}
            type="button"
            className="export-format"
            disabled={pending !== null}
            aria-busy={pending === format.key}
            onClick={() => download(format.key, format.title)}
          >
            <span
              className={`file-format file-${format.key}`}
              aria-hidden="true"
            >
              {format.key.toUpperCase()}
            </span>
            <span className="export-format-copy">
              <strong>
                {pending === format.key
                  ? "Preparando…"
                  : `Descargar ${format.title}`}
              </strong>
              <small>{format.detail}</small>
            </span>
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
            </svg>
          </button>
        ))}
      </div>
      {pending && (
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            activeRequest.current?.abort();
            activeRequest.current = null;
            setPending(null);
            setMessage("Descarga cancelada. Puedes elegir otro formato.");
            setError("");
          }}
        >
          Cancelar descarga
        </button>
      )}
      <p className="export-status" role="status">
        {message}
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

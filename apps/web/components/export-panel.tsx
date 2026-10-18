"use client";

import { useRef, useState } from "react";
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
  const lock = useRef(false);

  async function download(format: string, title: string) {
    if (lock.current) return;
    lock.current = true;
    setPending(format);
    setError("");
    setMessage(`Preparando ${title}…`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const blob = await fetchExportBlob(endpoint, format, controller.signal);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `aynik-${sample ? "muestra" : "resultados"}-${format}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setMessage(`${title} listo. Revisa las descargas de tu navegador.`);
    } catch (cause) {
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
      lock.current = false;
      setPending(null);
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
      <p>Recuentos y porcentajes, sin textos ni datos personales.</p>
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

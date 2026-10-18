"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
export function ShareSurvey({ id }: { id: string }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const link = `${window.location.origin}/encuestas/${id}`;
    setUrl(link);
    QRCode.toDataURL(link, { width: 256, margin: 4, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() =>
        setMessage("No se pudo generar el código QR. Puedes copiar el enlace."),
      );
  }, [id]);
  return (
    <section className="card share-panel">
      <div>
        <h2>Comparte tu encuesta</h2>
        <p>Envía este enlace a quienes quieras invitar.</p>
        <label>
          Enlace de participación
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
        </label>
        <div className="actions">
          <button
            className="button"
            type="button"
            disabled={!url}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setMessage("Enlace copiado.");
              } catch {
                setMessage("Selecciona el enlace y cópialo manualmente.");
              }
            }}
          >
            {message === "Enlace copiado."
              ? "✓ Enlace copiado"
              : "Copiar enlace"}
          </button>
          {qr && (
            <a
              className="button secondary"
              href={qr}
              download={`encuesta-${id}-qr.png`}
            >
              Descargar QR
            </a>
          )}
        </div>
        <p role="status">{message}</p>
        {url.includes("localhost") && (
          <p className="field-help">
            Este enlace es local: funcionará en este equipo. El acceso desde
            otros equipos se configurará en la etapa de publicación.
          </p>
        )}
      </div>
      {qr && (
        <img
          src={qr}
          alt="Código QR del enlace de participación"
          width={192}
          height={192}
        />
      )}
    </section>
  );
}

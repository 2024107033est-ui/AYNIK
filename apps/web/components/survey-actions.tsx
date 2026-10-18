"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Survey } from "../lib/survey-types";

export function SurveyActions({ survey }: { survey: Survey }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (survey.status === "CLOSED") return null;
  const publish = survey.status === "DRAFT";
  async function apply() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/surveys/${survey.id}/${publish ? "publish" : "close"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ version: survey.version }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message);
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError("No pudimos conectar. Intenta nuevamente.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="survey-actions">
      {confirming ? (
        <div
          className="confirmation"
          role="group"
          aria-label={publish ? "Confirmar publicación" : "Confirmar cierre"}
        >
          <p>
            {publish
              ? survey.reward
                ? "Al publicar, tu encuesta aparecerá en Explorar. Las preguntas y las condiciones de recompensa quedarán bloqueadas desde ese momento."
                : "Al publicar, tu encuesta aparecerá en Explorar. Las preguntas quedarán bloqueadas al recibir la primera respuesta."
              : "Al cerrar, la encuesta dejará de aparecer en Explorar. No podrás volver a publicarla."}
          </p>
          <div className="actions">
            <button
              className="button"
              onClick={apply}
              disabled={pending}
              aria-busy={pending}
            >
              {pending
                ? "Un momento…"
                : publish
                  ? "Confirmar publicación"
                  : "Confirmar cierre"}
            </button>
            <button
              className="button secondary"
              onClick={() => setConfirming(false)}
              disabled={pending}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          className="button"
          onClick={() => setConfirming(true)}
          disabled={publish && !survey.questions.length}
        >
          {publish ? "Publicar encuesta" : "Cerrar encuesta"}
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

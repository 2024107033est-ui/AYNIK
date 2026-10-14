"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
export function DuplicateSurvey({
  id,
  version,
}: {
  id: string;
  version: number;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function duplicate() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/surveys/${id}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "No pudimos duplicar la encuesta.");
        return;
      }
      router.push(`/panel/encuestas/${data.survey.id}/editar`);
      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar la copia. Revisa Mi espacio antes de volver a intentar.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="card editor-section" aria-busy={pending}>
      <h2>Reutiliza tus preguntas</h2>
      <p>
        Crea un borrador privado con estas preguntas. La copia empieza sin
        respuestas y sin equipo asignado.
      </p>
      <button
        type="button"
        className="button secondary"
        disabled={pending}
        onClick={duplicate}
      >
        {pending ? "Creando copia…" : "Duplicar como borrador"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

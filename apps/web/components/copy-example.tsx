"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function CopyExample({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function copy() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/surveys/${id}/example-copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (r.status === 401) {
        router.push("/ingresar");
        return;
      }
      const data = await r.json();
      if (!r.ok) throw new Error(data.message);
      router.push(`/panel/encuestas/${data.survey.id}/editar`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos crear la copia.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="button" disabled={busy} onClick={() => void copy()}>
        {busy ? "Creando…" : "Usar preguntas en mi encuesta"}
      </button>
      <p className="field-help">
        Crea un borrador en tu cuenta, sin respuestas, recompensas ni datos de
        muestra.
      </p>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

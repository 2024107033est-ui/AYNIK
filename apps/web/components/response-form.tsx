"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Survey } from "../lib/survey-types";
export function ResponseForm({ survey }: { survey: Survey }) {
  const router = useRouter();
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const missing = survey.questions.findIndex(
      (q) =>
        q.required &&
        (q.type === "TEXT" ? !texts[q.id!]?.trim() : !choices[q.id!]?.length),
    );
    if (missing >= 0) {
      setError(`Completa la pregunta ${missing + 1} antes de enviar.`);
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/surveys/${survey.id}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: survey.questions.map((q) => ({
            questionId: q.id,
            text: q.type === "TEXT" ? (texts[q.id!] ?? "") : "",
            choices: q.type === "TEXT" ? [] : (choices[q.id!] ?? []),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "No pudimos enviar tus respuestas.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar el envío. Tus respuestas siguen aquí; puedes volver a intentar.",
      );
    } finally {
      setPending(false);
    }
  }
  if (done)
    return (
      <section className="card response-success" role="status">
        <h2>Gracias por compartir tu voz</h2>
        <p>
          Tu respuesta quedó registrada. Solo se admite una participación por
          cuenta.
        </p>
      </section>
    );
  return (
    <form
      className="response-form survey-editor"
      onSubmit={submit}
      aria-busy={pending}
    >
      <p className="response-privacy">
        Una participación por cuenta. El creador y su equipo verán tus
        respuestas sin tu nombre ni tu correo. Después del envío no podrás
        modificarlas.
      </p>
      <fieldset disabled={pending}>
        {survey.questions.map((q, index) => (
          <section className="card response-question" key={q.id}>
            <fieldset aria-labelledby={`question-${q.id}`}>
              <legend id={`question-${q.id}`}>
                <span className="question-caption">
                  Pregunta {index + 1} ·{" "}
                  {q.required ? "Obligatoria" : "Opcional"}
                </span>
                <span className="response-question-title">{q.title}</span>
              </legend>
              {q.type !== "TEXT" && (
                <p className="field-help">
                  {q.type === "MULTIPLE_CHOICE"
                    ? "Puedes marcar varias opciones."
                    : "Elige una sola opción."}
                </p>
              )}
              {q.type === "TEXT" ? (
                <textarea
                  aria-label={q.title}
                  required={q.required}
                  maxLength={2000}
                  rows={4}
                  value={texts[q.id!] ?? ""}
                  onChange={(event) =>
                    setTexts((current) => ({
                      ...current,
                      [q.id!]: event.target.value,
                    }))
                  }
                />
              ) : (
                <div className="response-options">
                  {q.options.map((option) => (
                    <label className="response-option" key={option}>
                      <input
                        type={q.type === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                        name={`question-${q.id}`}
                        value={option}
                        checked={(choices[q.id!] ?? []).includes(option)}
                        onChange={(event) =>
                          setChoices((current) => ({
                            ...current,
                            [q.id!]:
                              q.type === "SINGLE_CHOICE"
                                ? [option]
                                : event.target.checked
                                  ? [...(current[q.id!] ?? []), option]
                                  : (current[q.id!] ?? []).filter(
                                      (value) => value !== option,
                                    ),
                          }))
                        }
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                  {!q.required && q.type === "SINGLE_CHOICE" && (
                    <button
                      className="clear-choice"
                      type="button"
                      onClick={() =>
                        setChoices((current) => ({ ...current, [q.id!]: [] }))
                      }
                    >
                      Quitar selección
                    </button>
                  )}
                </div>
              )}
            </fieldset>
          </section>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button" disabled={pending} type="submit">
        {pending ? "Enviando…" : "Enviar mis respuestas"}
      </button>
    </form>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { matchingTemplate } from "../lib/question-templates";
import {
  isTextQuestion,
  questionLabels,
  scaleOptions,
} from "../lib/survey-types";
import type { Survey } from "../lib/survey-types";
export function ResponseForm({
  survey,
  preview = false,
}: {
  survey: Survey;
  preview?: boolean;
}) {
  const router = useRouter();
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [rewardConsent, setRewardConsent] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const missing = survey.questions.findIndex(
      (q) =>
        q.required &&
        (isTextQuestion(q.type)
          ? !texts[q.id!]?.trim()
          : !choices[q.id!]?.length),
    );
    if (missing >= 0) {
      setError(`Completa la pregunta ${missing + 1} antes de enviar.`);
      return;
    }
    const invalid = survey.questions.findIndex(
      (q) =>
        q.type === "MULTIPLE_CHOICE" &&
        (choices[q.id!]?.length ?? 0) > 0 &&
        ((choices[q.id!]?.length ?? 0) < (q.minSelections ?? 1) ||
          (choices[q.id!]?.length ?? 0) >
            (q.maxSelections ?? q.options.length)),
    );
    if (invalid >= 0) {
      setError(
        `Revisa los límites de selección de la pregunta ${invalid + 1}.`,
      );
      return;
    }
    if (preview) {
      setDone(true);
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/surveys/${survey.id}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(rewardConsent ? { rewardConsent: true } : {}),
          answers: survey.questions.map((q) => ({
            questionId: q.id,
            text: isTextQuestion(q.type) ? (texts[q.id!] ?? "") : "",
            choices: isTextQuestion(q.type) ? [] : (choices[q.id!] ?? []),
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
          {preview
            ? "Vista previa completada. No se guardó ninguna respuesta."
            : "Tu respuesta quedó registrada. Gracias por participar."}
        </p>
        {preview && (
          <button
            className="button secondary"
            type="button"
            onClick={() => setDone(false)}
          >
            Volver a probar
          </button>
        )}
      </section>
    );
  return (
    <form
      className="response-form survey-editor"
      onSubmit={submit}
      aria-busy={pending}
    >
      <p className="response-privacy">
        {preview
          ? "Modo de prueba: tus respuestas no se enviarán."
          : survey.participationMode === "PUBLIC"
            ? "Puedes responder sin cuenta. Usamos una cookie para limitar repeticiones en este navegador; otro navegador podría permitir otra participación."
            : "Una participación por cuenta."}{" "}
        El creador y su equipo verán las respuestas sin tu nombre ni correo.
        Evita incluir datos personales en los textos.
      </p>
      <p className="field-help" aria-live="polite">
        {
          survey.questions.filter((q) =>
            isTextQuestion(q.type)
              ? texts[q.id!]?.trim()
              : choices[q.id!]?.length,
          ).length
        }{" "}
        de {survey.questions.length} preguntas respondidas
      </p>
      <fieldset disabled={pending}>
        {survey.questions.map((q, index) => (
          <section className="card response-question" key={q.id}>
            <fieldset aria-labelledby={`question-${q.id}`}>
              <legend id={`question-${q.id}`}>
                <span className="question-caption">
                  Pregunta {index + 1} ·{" "}
                  {matchingTemplate(q)?.label ?? questionLabels[q.type]} ·{" "}
                  {q.required ? "Obligatoria" : "Opcional"}
                </span>
                <span className="response-question-title">{q.title}</span>
              </legend>
              {!isTextQuestion(q.type) && (
                <p className="field-help">
                  {q.type === "MULTIPLE_CHOICE"
                    ? `Elige entre ${q.minSelections ?? 1} y ${q.maxSelections ?? q.options.length} opciones${q.required ? "." : ", o deja la pregunta sin responder."}`
                    : "Elige una sola opción."}
                </p>
              )}
              {["NPS", "SATISFACTION", "RATING"].includes(q.type) && (
                <p className="field-help">
                  {q.type === "NPS"
                    ? "0: nada probable · 10: muy probable"
                    : q.type === "SATISFACTION"
                      ? "1: muy insatisfecho · 5: muy satisfecho"
                      : "1: mínima valoración · 5: máxima valoración"}
                </p>
              )}
              {isTextQuestion(q.type) && q.type !== "TEXT" ? (
                <input
                  aria-label={q.title}
                  type={
                    q.type === "NUMBER"
                      ? "number"
                      : q.type === "DATE"
                        ? "date"
                        : "text"
                  }
                  step={q.type === "NUMBER" ? "any" : undefined}
                  min={
                    q.type === "NUMBER"
                      ? -1e12
                      : q.type === "DATE"
                        ? "0001-01-01"
                        : undefined
                  }
                  max={
                    q.type === "NUMBER"
                      ? 1e12
                      : q.type === "DATE"
                        ? "9999-12-31"
                        : undefined
                  }
                  maxLength={300}
                  required={q.required}
                  value={texts[q.id!] ?? ""}
                  onChange={(e) =>
                    setTexts((current) => ({
                      ...current,
                      [q.id!]: e.target.value,
                    }))
                  }
                />
              ) : q.type === "TEXT" ? (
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
                <div
                  className={
                    scaleOptions(q.type).length
                      ? "response-options scale-options"
                      : "response-options"
                  }
                >
                  {q.options.map((option) => (
                    <label className="response-option" key={option}>
                      <input
                        type={
                          q.type !== "MULTIPLE_CHOICE" ? "radio" : "checkbox"
                        }
                        name={`question-${q.id}`}
                        value={option}
                        checked={(choices[q.id!] ?? []).includes(option)}
                        onChange={(event) =>
                          setChoices((current) => ({
                            ...current,
                            [q.id!]:
                              q.type !== "MULTIPLE_CHOICE"
                                ? [option]
                                : event.target.checked
                                  ? [...(current[q.id!] ?? []), option]
                                  : (current[q.id!] ?? []).filter(
                                      (value) => value !== option,
                                    ),
                          }))
                        }
                      />
                      <span>
                        {q.type === "RATING"
                          ? `${"★".repeat(Number(option))} (${option})`
                          : option}
                      </span>
                    </label>
                  ))}
                  {!q.required && q.type !== "MULTIPLE_CHOICE" && (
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
      {survey.reward && (
        <label className="response-option">
          <input
            type="checkbox"
            checked={rewardConsent}
            onChange={(e) => setRewardConsent(e.target.checked)}
            disabled={pending}
          />
          <span>
            Quiero inscribirme voluntariamente al incentivo y acepto sus
            condiciones y plazo. Mi cuenta debe tener el correo verificado.
            Puedo responder sin inscribirme; después del envío no se puede
            añadir una inscripción.
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button" disabled={pending} type="submit">
        {pending
          ? "Enviando…"
          : preview
            ? "Probar respuestas"
            : "Enviar mis respuestas"}
      </button>
    </form>
  );
}

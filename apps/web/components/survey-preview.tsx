"use client";
import { useState } from "react";
import type { Survey } from "../lib/survey-types";
import { ResponseForm } from "./response-form";
export function SurveyPreview({ survey }: { survey: Survey }) {
  const [mobile, setMobile] = useState(false);
  const demo = {
    ...survey,
    questions: survey.questions.map((q, i) => ({
      ...q,
      id: q.id ?? `preview-${i}`,
    })),
  };
  return (
    <section className="preview-workspace">
      <div className="preview-toolbar">
        <div>
          <strong>Vista previa interactiva</strong>
          <p className="field-help">
            Prueba las preguntas sin registrar respuestas.
          </p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="button secondary"
            aria-pressed={!mobile}
            onClick={() => setMobile(false)}
          >
            Computadora
          </button>
          <button
            type="button"
            className="button secondary"
            aria-pressed={mobile}
            onClick={() => setMobile(true)}
          >
            Celular
          </button>
        </div>
      </div>
      <div className={mobile ? "preview-device mobile" : "preview-device"}>
        {survey.questions.length ? (
          <ResponseForm
            key={JSON.stringify(survey.questions)}
            survey={demo}
            preview
          />
        ) : (
          <p className="card empty-state">
            Añade preguntas para probar tu encuesta.
          </p>
        )}
      </div>
    </section>
  );
}

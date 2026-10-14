"use client";
import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Question, QuestionType, Survey } from "../lib/survey-types";
import { questionLabels } from "../lib/survey-types";
import {
  questionTemplates,
  questionGuidance,
  matchingTemplate,
  type QuestionTemplate,
} from "../lib/question-templates";

interface EditorQuestion extends Question {
  key: string;
  optionText: string;
}
export function SurveyEditor({ survey }: { survey?: Survey }) {
  const router = useRouter();
  const [title, setTitle] = useState(survey?.title ?? "");
  const [description, setDescription] = useState(survey?.description ?? "");
  const [questions, setQuestions] = useState<EditorQuestion[]>(() =>
    (survey?.questions ?? []).map((question, index) => ({
      ...question,
      key: `initial-${index}`,
      optionText: question.options.join("\n"),
    })),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [focusKey, setFocusKey] = useState<string | null>(null);
  useEffect(() => {
    if (focusKey) document.getElementById(`title-${focusKey}`)?.focus();
  }, [focusKey]);
  function addQuestion(template: QuestionTemplate) {
    if (questions.length >= 20) return;
    const key = crypto.randomUUID();
    setFocusKey(key);
    setQuestions((current) =>
      current.length >= 20
        ? current
        : [
            ...current,
            {
              key,
              title: template.example,
              type: template.type,
              required: true,
              options: [...template.options],
              optionText: template.options.join("\n"),
            },
          ],
    );
  }
  function change(key: string, patch: Partial<EditorQuestion>) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key ? { ...question, ...patch } : question,
      ),
    );
  }
  function move(index: number, direction: -1 | 1) {
    setQuestions((current) => {
      const next = [...current];
      [next[index], next[index + direction]] = [
        next[index + direction],
        next[index],
      ];
      return next;
    });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const body = {
      title,
      description,
      questions: questions.map((question) => ({
        title: question.title,
        type: question.type,
        required: question.required,
        options:
          question.type === "TEXT"
            ? []
            : question.optionText
                .split("\n")
                .map((option) => option.trim())
                .filter(Boolean),
      })),
      ...(survey ? { version: survey.version } : {}),
    };
    try {
      const response = await fetch(
        survey ? `/api/surveys/${survey.id}` : "/api/surveys",
        {
          method: survey ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "No pudimos guardar tu encuesta.");
        return;
      }
      router.replace(`/panel/encuestas/${data.survey.id}`);
      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar el guardado. Tus cambios siguen aquí; revisa el estado antes de volver a intentar.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="survey-editor" onSubmit={save} aria-busy={pending}>
      <fieldset disabled={pending}>
        <section className="card editor-section">
          <h2>Empieza con una idea</h2>
          <label htmlFor="survey-title">
            Título de la encuesta
            <input
              id="survey-title"
              required
              minLength={3}
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="¿Qué quieres conocer de tu comunidad?"
            />
          </label>
          <label htmlFor="survey-description">
            Descripción <span className="optional">(opcional)</span>
            <textarea
              id="survey-description"
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Comparte el propósito de tu encuesta."
            />
          </label>
        </section>
        <section className="question-section">
          <div className="section-heading">
            <div>
              <h2>Tus preguntas</h2>
              <p>
                Hasta 20 preguntas. Puedes guardar el borrador antes de
                terminarlas.
              </p>
            </div>
          </div>
          <section
            className="question-library"
            aria-labelledby="question-library-title"
          >
            <h3 id="question-library-title">
              Elige cómo quieres que te respondan
            </h3>
            <p>
              Cada opción añade una pregunta de ejemplo. Puedes cambiar el texto
              y las alternativas antes de guardar.
            </p>
            <div className="question-template-grid">
              {questionTemplates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className="question-template"
                  disabled={questions.length >= 20}
                  onClick={() => addQuestion(template)}
                  aria-label={`Añadir: ${template.label}`}
                >
                  <span className="template-icon" aria-hidden="true">
                    {template.icon}
                  </span>
                  <strong>{template.label}</strong>
                  <span>{template.description}</span>
                  <small>Ejemplo: {template.example}</small>
                  <span className="template-add" aria-hidden="true">
                    + Añadir pregunta
                  </span>
                </button>
              ))}
            </div>
            <p className="field-help" role="status">
              {questions.length} de 20 preguntas añadidas
              {questions.length >= 20
                ? ". Alcanzaste el límite; elimina una para añadir otra."
                : "."}
            </p>
          </section>
          {!questions.length && (
            <div className="card empty-state">
              <h3>La conversación empieza aquí</h3>
              <p>Añade tu primera pregunta o guarda la idea como borrador.</p>
            </div>
          )}
          {questions.map((question, index) => (
            <section key={question.key} className="card question-editor">
              <div className="question-toolbar">
                <h3>Pregunta {index + 1}</h3>
                <div>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Subir pregunta ${index + 1}`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === questions.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Bajar pregunta ${index + 1}`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions((current) =>
                        current.filter((item) => item.key !== question.key),
                      )
                    }
                    aria-label={`Quitar pregunta ${index + 1}`}
                  >
                    Quitar
                  </button>
                </div>
              </div>
              {matchingTemplate({
                type: question.type,
                options: question.optionText
                  .split("\n")
                  .map((option) => option.trim())
                  .filter(Boolean),
              }) && (
                <span className="badge">
                  {
                    matchingTemplate({
                      type: question.type,
                      options: question.optionText
                        .split("\n")
                        .map((option) => option.trim())
                        .filter(Boolean),
                    })?.label
                  }
                </span>
              )}
              <label htmlFor={`title-${question.key}`}>
                ¿Qué quieres preguntar?
                <input
                  id={`title-${question.key}`}
                  required
                  minLength={3}
                  maxLength={300}
                  placeholder={questionGuidance[question.type].example}
                  value={question.title}
                  onChange={(event) =>
                    change(question.key, { title: event.target.value })
                  }
                />
              </label>
              <div className="question-settings">
                <label htmlFor={`type-${question.key}`}>
                  Tipo de respuesta
                  <select
                    id={`type-${question.key}`}
                    value={question.type}
                    onChange={(event) =>
                      change(question.key, {
                        type: event.target.value as QuestionType,
                      })
                    }
                  >
                    {Object.entries(questionLabels).map(([type, label]) => (
                      <option key={type} value={type}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={question.required}
                    onChange={(event) =>
                      change(question.key, { required: event.target.checked })
                    }
                  />
                  Respuesta obligatoria
                </label>
              </div>
              <p className="question-guidance">
                {questionGuidance[question.type].description}
              </p>
              {question.type !== "TEXT" && (
                <label htmlFor={`options-${question.key}`}>
                  Opciones de respuesta
                  <textarea
                    id={`options-${question.key}`}
                    required
                    rows={4}
                    maxLength={1300}
                    value={question.optionText}
                    onChange={(event) =>
                      change(question.key, { optionText: event.target.value })
                    }
                    placeholder={"Primera opción\nSegunda opción"}
                  />
                  <span className="field-help">
                    Una opción por línea. Entre 2 y 10 opciones diferentes, de
                    hasta 120 caracteres. En una escala, conserva el orden de
                    menor a mayor. Si no todas las personas pueden evaluar la
                    pregunta, puedes añadir «No aplica» o marcarla como
                    opcional.
                  </span>
                </label>
              )}
            </section>
          ))}
        </section>
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="editor-actions">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Guardando…" : "Guardar borrador"}
        </button>
        <Link
          className="button secondary"
          href={survey ? `/panel/encuestas/${survey.id}` : "/panel"}
        >
          Volver sin guardar
        </Link>
      </div>
      <p className="field-help">
        Los borradores son privados. Para publicar necesitarás al menos una
        pregunta completa.
      </p>
    </form>
  );
}

"use client";
import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { QuestionType, Survey } from "../lib/survey-types";
import { SurveyPreview } from "./survey-preview";
import { Modal } from "./modal";
import {
  questionLabels,
  isTextQuestion,
  scaleOptions,
} from "../lib/survey-types";
import {
  questionTemplates,
  questionGuidance,
  matchingTemplate,
  type QuestionTemplate,
} from "../lib/question-templates";

import {
  duplicateQuestion,
  moveQuestion,
  surveyObjectives,
  type SurveyObjective,
  type EditorQuestion,
} from "../lib/editor-questions";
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
  const [participationMode, setParticipationMode] = useState<
    "ACCOUNT" | "PUBLIC"
  >(survey?.participationMode ?? "PUBLIC");
  const [closesAt, setClosesAt] = useState(
    survey?.closesAt
      ? new Date(
          new Date(survey.closesAt).getTime() -
            new Date(survey.closesAt).getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16)
      : "",
  );
  const [maxResponses, setMaxResponses] = useState(
    survey?.maxResponses?.toString() ?? "",
  );
  const [preview, setPreview] = useState(false);
  const [objective, setObjective] = useState<SurveyObjective>("general");
  const [announcement, setAnnouncement] = useState("");
  const [removed, setRemoved] = useState<{
    question: EditorQuestion;
    index: number;
  } | null>(null);
  const normalizedQuestions = questions.map((q) => ({
    title: q.title,
    type: q.type,
    required: q.required,
    options: isTextQuestion(q.type)
      ? []
      : scaleOptions(q.type).length
        ? scaleOptions(q.type)
        : q.optionText
            .split("\n")
            .map((v) => v.trim())
            .filter(Boolean),
    minSelections:
      q.type === "MULTIPLE_CHOICE" ? (q.minSelections ?? null) : null,
    maxSelections:
      q.type === "MULTIPLE_CHOICE" ? (q.maxSelections ?? null) : null,
  }));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [focusTarget, setFocusTarget] = useState<{ id: string } | null>(null);
  function setFocusKey(key: string) {
    setFocusTarget({ id: `title-${key}` });
  }
  useEffect(() => {
    if (focusTarget) document.getElementById(focusTarget.id)?.focus();
  }, [focusTarget]);
  function starter(category: string) {
    const presets: Record<
      string,
      { title: string; description: string; ids: string[] }
    > = {
      education: {
        title: "Evaluación del aprendizaje",
        description: "Ayúdanos a mejorar la experiencia de aprendizaje.",
        ids: ["satisfaction-numeric", "agreement", "text"],
      },
      service: {
        title: "Experiencia de atención",
        description: "Queremos conocer tu experiencia y cómo mejorarla.",
        ids: ["rating", "nps", "text"],
      },
      community: {
        title: "Preferencias de la comunidad",
        description:
          "Comparte tus intereses para organizar nuestras próximas actividades.",
        ids: ["multiple", "single", "text"],
      },
    };
    const preset = presets[category];
    setTitle(preset.title);
    setDescription(preset.description);
    setQuestions(
      preset.ids.map((id) => {
        const template = questionTemplates.find((t) => t.id === id)!;
        return {
          key: crypto.randomUUID(),
          title: template.example,
          type: template.type,
          required: true,
          options: [...template.options],
          optionText: template.options.join("\n"),
        };
      }),
    );
  }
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
    const question = questions[index];
    setQuestions((current) => moveQuestion(current, question.key, direction));
    setAnnouncement(`Pregunta movida a la posición ${index + direction + 1}.`);
    setFocusKey(question.key);
  }
  function duplicate(key: string) {
    if (questions.length >= 20) return;
    const newKey = crypto.randomUUID();
    setQuestions((current) => duplicateQuestion(current, key, newKey));
    setFocusKey(newKey);
    setAnnouncement(
      "Pregunta duplicada. Puedes editar la copia a continuación.",
    );
  }
  function remove(question: EditorQuestion, index: number) {
    setRemoved({ question, index });
    setFocusTarget({ id: "undo-question" });
    setQuestions((current) =>
      current.filter((item) => item.key !== question.key),
    );
    setAnnouncement(
      `Pregunta ${index + 1} eliminada. Puedes deshacer esta eliminación.`,
    );
  }
  function undoRemove() {
    if (!removed || questions.length >= 20) return;
    const { question, index } = removed;
    setQuestions((current) => {
      if (current.length >= 20 || current.some((q) => q.key === question.key))
        return current;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, question);
      return next;
    });
    setRemoved(null);
    setFocusKey(question.key);
    setAnnouncement("Pregunta restaurada con sus opciones y configuración.");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const closingValue = String(
      new FormData(event.currentTarget).get("closesAt") ?? "",
    );
    const body = {
      title,
      description,
      participationMode,
      closesAt: closingValue ? new Date(closingValue).toISOString() : null,
      maxResponses: maxResponses ? Number(maxResponses) : null,
      questions: normalizedQuestions,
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
    <>
      <form className="survey-editor" onSubmit={save} aria-busy={pending}>
        <fieldset disabled={pending}>
          <section className="card editor-section">
            <h2>Empieza con una idea</h2>
            {!title && !questions.length && (
              <div className="starter-presets">
                <p>Empieza desde cero o usa una plantilla editable.</p>
                <div className="actions">
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => starter("education")}
                  >
                    Educación
                  </button>
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => starter("service")}
                  >
                    Atención y servicios
                  </button>
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => starter("community")}
                  >
                    Comunidad
                  </button>
                </div>
              </div>
            )}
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
          <section className="card editor-section">
            <h2>Participación y cierre</h2>
            <p className="field-help">
              Define quién puede responder y hasta cuándo. Los resultados son
              privados para ti y tu equipo.
            </p>
            <label>
              Acceso a la encuesta
              <select
                value={participationMode}
                onChange={(e) =>
                  setParticipationMode(e.target.value as "ACCOUNT" | "PUBLIC")
                }
              >
                <option value="PUBLIC">Pública: responder sin cuenta</option>
                <option value="ACCOUNT">Requiere iniciar sesión</option>
              </select>
            </label>
            <p className="field-help">
              {participationMode === "PUBLIC"
                ? "Limitamos repeticiones mediante una cookie. No garantiza una única respuesta por persona."
                : "Una respuesta por cuenta. No mostramos nombres ni correos en los resultados."}
            </p>
            <div className="question-settings">
              <label>
                Fecha y hora de cierre (opcional)
                <input
                  type="datetime-local"
                  name="closesAt"
                  defaultValue={closesAt}
                  onInput={(e) => setClosesAt(e.currentTarget.value)}
                  onChange={(e) => setClosesAt(e.target.value)}
                />
                <span className="field-help">
                  Hora local de tu dispositivo.
                </span>
              </label>
              <label>
                Máximo de respuestas (opcional)
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={maxResponses}
                  onChange={(e) => setMaxResponses(e.target.value)}
                  placeholder="Sin límite"
                />
              </label>
            </div>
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
                Cada opción añade una pregunta de ejemplo. Puedes cambiar el
                texto y las alternativas antes de guardar.
              </p>
              <label htmlFor="survey-objective">
                ¿Qué quieres conocer?
                <select
                  id="survey-objective"
                  value={objective}
                  onChange={(event) =>
                    setObjective(event.target.value as SurveyObjective)
                  }
                >
                  {Object.entries(surveyObjectives).map(([key, item]) => (
                    <option key={key} value={key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <p className="question-guidance">
                {surveyObjectives[objective].hint} Las recomendaciones no
                cambian tus preguntas.
              </p>
              <div className="question-template-grid">
                {[...questionTemplates]
                  .sort(
                    (a, b) =>
                      Number(
                        surveyObjectives[objective].templates.includes(b.id),
                      ) -
                      Number(
                        surveyObjectives[objective].templates.includes(a.id),
                      ),
                  )
                  .map((template) => (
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
                      {surveyObjectives[objective].templates.includes(
                        template.id,
                      ) && (
                        <span className="template-recommended">
                          Recomendado para tu objetivo
                        </span>
                      )}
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
            <div className="editor-feedback">
              <p role="status" aria-live="polite">
                {announcement}
              </p>
              {removed && (
                <button
                  type="button"
                  className="button secondary"
                  disabled={questions.length >= 20}
                  id="undo-question"
                  onClick={undoRemove}
                >
                  Deshacer última eliminación
                </button>
              )}
              {removed && questions.length >= 20 && (
                <p className="field-help">
                  Libera un espacio para restaurar la pregunta eliminada.
                </p>
              )}
            </div>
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
                      disabled={questions.length >= 20}
                      onClick={() => duplicate(question.key)}
                      aria-label={`Duplicar pregunta ${index + 1}`}
                    >
                      Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(question, index)}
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
                          optionText: scaleOptions(
                            event.target.value as QuestionType,
                          ).length
                            ? scaleOptions(
                                event.target.value as QuestionType,
                              ).join("\n")
                            : question.optionText,
                          minSelections: null,
                          maxSelections: null,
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
                {["SINGLE_CHOICE", "MULTIPLE_CHOICE"].includes(
                  question.type,
                ) && (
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
                {question.type === "MULTIPLE_CHOICE" && (
                  <div className="question-settings">
                    <label>
                      Mínimo al responder
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={question.minSelections ?? ""}
                        placeholder="1"
                        onChange={(e) =>
                          change(question.key, {
                            minSelections: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                      />
                    </label>
                    <label>
                      Máximo de selecciones
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={question.maxSelections ?? ""}
                        placeholder="Todas"
                        onChange={(e) =>
                          change(question.key, {
                            maxSelections: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                      />
                    </label>
                  </div>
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
          <button
            className="button secondary"
            type="button"
            onClick={() => setPreview(true)}
          >
            Vista previa
          </button>
          <button type="submit" className="button" disabled={pending}>
            {pending
              ? "Guardando…"
              : survey?.status === "PUBLISHED"
                ? "Guardar cambios"
                : "Guardar borrador"}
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
          pregunta completa. Para ofrecer un incentivo, guarda el borrador y
          abre Incentivos y compromiso de entrega en su página de gestión.
        </p>
      </form>
      {preview && (
        <Modal
          title="Vista previa de la encuesta"
          onClose={() => setPreview(false)}
        >
          <h2>{title || "Tu encuesta"}</h2>
          <p>{description}</p>
          <SurveyPreview
            survey={{
              id: "preview",
              title,
              description,
              status: "DRAFT",
              version: 1,
              createdAt: "",
              updatedAt: "",
              questions: normalizedQuestions,
              participationMode,
            }}
          />
        </Modal>
      )}
    </>
  );
}

import { matchingTemplate } from "../lib/question-templates";
import type { Survey } from "../lib/survey-types";
import { questionLabels } from "../lib/survey-types";

export function SurveyPreview({ survey }: { survey: Survey }) {
  return (
    <div className="survey-preview">
      {survey.questions.map((question, index) => (
        <section className="card preview-question" key={question.id ?? index}>
          <div className="question-caption">
            <span>Pregunta {index + 1}</span>
            <span>
              {matchingTemplate(question)?.label ??
                questionLabels[question.type]}
              {question.required ? " · Obligatoria" : " · Opcional"}
            </span>
          </div>
          <h2>{question.title}</h2>
          {question.type === "TEXT" ? (
            <div className="preview-placeholder">
              Espacio para una respuesta de texto
            </div>
          ) : (
            <ul className="preview-options">
              {question.options.map((option) => (
                <li key={option}>
                  <span
                    className={
                      question.type === "MULTIPLE_CHOICE"
                        ? "option-square"
                        : "option-circle"
                    }
                    aria-hidden="true"
                  />
                  {option}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {!survey.questions.length && (
        <div className="card empty-state">
          <p>
            Este borrador todavía no tiene preguntas. Edita la encuesta para
            añadirlas.
          </p>
        </div>
      )}
    </div>
  );
}

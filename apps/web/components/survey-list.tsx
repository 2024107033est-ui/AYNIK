import Link from "next/link";
import type { SurveyList } from "../lib/survey-types";
import { statusLabels } from "../lib/survey-types";

export function SurveyCards({
  data,
  privateList = false,
  q = "",
  status = "",
}: {
  data: SurveyList;
  privateList?: boolean;
  q?: string;
  status?: string;
}) {
  return (
    <>
      <div className="survey-grid">
        {data.surveys.map((survey) => (
          <article className="card survey-card" key={survey.id}>
            <span className={`badge status-${survey.status.toLowerCase()}`}>
              {statusLabels[survey.status]}
            </span>
            <h2>
              <Link
                href={
                  privateList
                    ? `/panel/encuestas/${survey.id}`
                    : `/encuestas/${survey.id}`
                }
              >
                {survey.title}
              </Link>
            </h2>
            <p>
              {survey.description ||
                "Una pregunta puede abrir una conversación."}
            </p>
            <div className="survey-card-footer">
              <span>
                {survey._count.questions}{" "}
                {survey._count.questions === 1 ? "pregunta" : "preguntas"}
              </span>
              <Link
                href={
                  privateList
                    ? `/panel/encuestas/${survey.id}`
                    : `/encuestas/${survey.id}`
                }
              >
                {privateList ? "Gestionar →" : "Ver encuesta →"}
              </Link>
            </div>
          </article>
        ))}
      </div>
      <nav className="pagination" aria-label="Paginación de encuestas">
        {data.page > 1 && (
          <Link
            className="button secondary"
            href={`${privateList ? "/panel" : "/encuestas"}?${new URLSearchParams({ page: String(data.page - 1), ...(q ? { q } : {}), ...(status ? { status } : {}) })}`}
          >
            Anterior
          </Link>
        )}
        <span>
          Página {data.page} de {data.pages}
        </span>
        {data.page < data.pages && (
          <Link
            className="button secondary"
            href={`${privateList ? "/panel" : "/encuestas"}?${new URLSearchParams({ page: String(data.page + 1), ...(q ? { q } : {}), ...(status ? { status } : {}) })}`}
          >
            Siguiente
          </Link>
        )}
      </nav>
    </>
  );
}

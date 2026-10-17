import Link from "next/link";
import { surveyRequest } from "../../../../../lib/surveys";
import {
  readPage,
  isTextQuestion,
  type QuestionType,
} from "../../../../../lib/survey-types";
interface Results {
  survey: { id: string; title: string; status: string };
  total: number;
  page: number;
  pages: number;
  questions: Array<{
    id: string;
    title: string;
    type: QuestionType;
    average: number | null;
    nps: number | null;
    answered: number;
    skipped: number;
    texts: string[];
    options: Array<{ label: string; count: number; percentage: number }>;
  }>;
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const id = (await params).id;
  const page = readPage((await searchParams).page);
  const data: Results = await surveyRequest(
    `/surveys/${encodeURIComponent(id)}/results?page=${page}`,
    true,
  );
  return (
    <>
      <Link className="back-link" href={`/panel/encuestas/${id}`}>
        ← Gestionar encuesta
      </Link>
      <section className="survey-heading">
        <span className="badge">Resultados privados</span>
        <h1>{data.survey.title}</h1>
        <p className="result-total">
          <strong>{data.total}</strong>{" "}
          {data.total === 1
            ? "participación registrada"
            : "participaciones registradas"}
        </p>
        <p>
          Los resultados están disponibles para el creador y el equipo asignado.
          Los nombres y correos de participantes no se muestran.
        </p>
      </section>
      <div className="actions">
        <a className="button secondary" href={`/api/surveys/${id}/export`}>
          Descargar resumen CSV
        </a>
        <a
          className="button secondary"
          href={`/api/surveys/${id}/export?format=xlsx`}
        >
          Descargar Excel
        </a>
        <a
          className="button secondary"
          href={`/api/surveys/${id}/export?format=pdf`}
        >
          Descargar informe PDF
        </a>
        <span className="export-note">
          Incluye recuentos y porcentajes. No incluye textos ni datos
          personales.
        </span>
      </div>
      {!data.total && (
        <section className="card empty-state">
          <h2>La conversación está por comenzar</h2>
          <p>Cuando otras personas respondan, sus aportes aparecerán aquí.</p>
        </section>
      )}
      <div className="survey-preview">
        {data.questions.map((q, index) => (
          <section key={q.id} className="card result-question">
            <span className="question-caption">
              Pregunta {index + 1} · {q.answered} respuestas · {q.skipped}{" "}
              omisiones
            </span>
            <h2>{q.title}</h2>
            {q.average !== null && (
              <div className="result-metrics">
                <div>
                  <span>Promedio</span>
                  <strong>
                    {q.average} / {q.type === "NPS" ? 10 : 5}
                  </strong>
                </div>
                {q.nps !== null && (
                  <div>
                    <span>Índice de recomendación (NPS)</span>
                    <strong>{q.nps}</strong>
                    <small>
                      De −100 a 100 · Promotores (9–10) menos detractores (0–6)
                    </small>
                  </div>
                )}
              </div>
            )}
            {isTextQuestion(q.type) ? (
              <>
                {q.texts.length ? (
                  <ul className="text-results">
                    {q.texts.map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {q.answered
                      ? "No hay textos en esta página."
                      : "Todavía no hay respuestas de texto."}
                  </p>
                )}
              </>
            ) : (
              <>
                {q.options.map((option) => (
                  <div className="result-option" key={option.label}>
                    <div>
                      <span>{option.label}</span>
                      <strong>
                        {option.count} · {option.percentage}%
                      </strong>
                    </div>
                    <meter
                      min={0}
                      max={100}
                      value={option.percentage}
                      aria-label={`${option.label}: ${option.percentage}%`}
                    />
                  </div>
                ))}
                <p className="field-help">
                  Porcentaje de quienes respondieron esta pregunta.
                  {q.type === "MULTIPLE_CHOICE"
                    ? " Cada persona puede elegir varias opciones."
                    : ""}
                </p>
              </>
            )}
          </section>
        ))}
      </div>
      {data.pages > 1 && (
        <nav className="pagination" aria-label="Páginas de respuestas de texto">
          {page > 1 && (
            <Link className="button secondary" href={`?page=${page - 1}`}>
              Anterior
            </Link>
          )}
          <span>
            Textos: página {page} de {data.pages}
          </span>
          {page < data.pages && (
            <Link className="button secondary" href={`?page=${page + 1}`}>
              Siguiente
            </Link>
          )}
        </nav>
      )}
      <p className="field-help">
        Los textos se muestran de 10 en 10 por pregunta, del más reciente al más
        antiguo. Los totales y porcentajes incluyen todas las respuestas.
      </p>
    </>
  );
}

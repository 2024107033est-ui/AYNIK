import Link from "next/link";
import { surveyRequest } from "../../lib/surveys";
import type { SurveyList } from "../../lib/survey-types";
export default async function Page() {
  const data: SurveyList = await surveyRequest("/surveys/examples");
  return (
    <>
      <section className="examples-heading">
        <span className="badge">Aprende con casos completos</span>
        <h1>De una buena pregunta a una mejor decisión</h1>
        <h2>Ejemplos completos de AYNIK</h2>
        <p>
          Cinco situaciones académicas y empresariales para conocer el recorrido
          desde las preguntas hasta los resultados.
        </p>
      </section>
      <p className="notice examples-notice">
        Todas las respuestas son simuladas. Estas encuestas están cerradas y sus
        incentivos son ficticios. Los resultados de tus encuestas reales siguen
        siendo privados.
      </p>
      <div className="survey-grid examples-grid">
        {data.surveys.map((s) => (
          <article className="card example-card" key={s.id}>
            <span className="badge">
              Muestra pública · 5 respuestas simuladas
            </span>
            <h2>{s.title.replace("[MUESTRA] ", "")}</h2>
            <p>{s.description}</p>
            <Link className="button secondary" href={`/ejemplos/${s.id}`}>
              Ver proceso y resultados <span aria-hidden="true">→</span>
            </Link>
          </article>
        ))}
      </div>
      {!data.surveys.length && <p>Las muestras todavía no se han cargado.</p>}
    </>
  );
}

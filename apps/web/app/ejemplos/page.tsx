import Link from "next/link";
import { surveyRequest } from "../../lib/surveys";
import type { SurveyList } from "../../lib/survey-types";
export default async function Page() {
  const data: SurveyList = await surveyRequest("/surveys/examples");
  return (
    <>
      <h1>Ejemplos completos de AYNIK</h1>
      <p>
        Cinco situaciones académicas y empresariales para conocer el recorrido
        desde las preguntas hasta los resultados.
      </p>
      <p className="notice">
        Todas las respuestas son simuladas. Estas encuestas están cerradas y sus
        incentivos son ficticios. Los resultados de tus encuestas reales siguen
        siendo privados.
      </p>
      <div className="survey-grid">
        {data.surveys.map((s) => (
          <article className="card" key={s.id}>
            <span className="badge">
              Muestra pública · 5 respuestas simuladas
            </span>
            <h2>{s.title.replace("[MUESTRA] ", "")}</h2>
            <p>{s.description}</p>
            <Link className="button secondary" href={`/ejemplos/${s.id}`}>
              Ver proceso y resultados
            </Link>
          </article>
        ))}
      </div>
      {!data.surveys.length && <p>Las muestras todavía no se han cargado.</p>}
    </>
  );
}

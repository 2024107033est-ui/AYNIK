import { SurveyFilters, readSearch } from "../../components/survey-filters";
import { Badge } from "@aynik/ui";
import Link from "next/link";
import { publicSurveys } from "../../lib/surveys";
import { readPage } from "../../lib/survey-types";
import { SurveyCards } from "../../components/survey-list";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; q?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = readSearch(params.q);
  const data = await publicSurveys(readPage(params.page), q);
  return (
    <>
      <Badge>Encuestas de la comunidad</Badge>
      <h1>Explora las voces de tu comunidad</h1>
      <p>
        Descubre las preguntas que nos conectan. {data.total} encuestas
        publicadas.
      </p>
      <p className="notice">
        ¿Quieres conocer AYNIK?{" "}
        <Link href="/ejemplos">
          Explora cinco encuestas de muestra con resultados simulados.
        </Link>
      </p>
      <SurveyFilters q={q} />
      {data.surveys.length ? (
        <SurveyCards data={data} q={q} />
      ) : (
        <section className="card empty-state">
          <span aria-hidden="true">✦</span>
          <h2>
            {q
              ? "No encontramos encuestas con esa búsqueda"
              : data.total
                ? "No hay encuestas en esta página"
                : "La próxima conversación puede ser tuya"}
          </h2>
          <p>
            {q
              ? "Prueba otra palabra o limpia los filtros para explorar la comunidad."
              : data.total
                ? "Vuelve al inicio del catálogo para ver las encuestas publicadas."
                : "Todavía no hay encuestas publicadas. Crea una idea y compártela con tu comunidad."}
          </p>
          <Link
            className="button"
            href={q || data.total ? "/encuestas" : "/panel/encuestas/nueva"}
          >
            {q
              ? "Ver todas las encuestas"
              : data.total
                ? "Volver a la primera página"
                : "Crear una encuesta"}
          </Link>
        </section>
      )}
    </>
  );
}

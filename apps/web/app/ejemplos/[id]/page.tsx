import {
  ResultStatistics,
  type DescriptiveStatistics,
} from "../../../components/result-statistics";
import { ExportPanel } from "../../../components/export-panel";
import Link from "next/link";
import { surveyRequest, publicSurvey } from "../../../lib/surveys";
import { SurveyPreview } from "../../../components/survey-preview";
import { RewardSummary } from "../../../components/rewards";
import { CopyExample } from "../../../components/copy-example";
interface ResultQuestion {
  id: string;
  title: string;
  answered: number;
  skipped: number;
  statistics?: DescriptiveStatistics | null;
  average: number | null;
  nps: number | null;
  texts: string[];
  options: { label: string; count: number; percentage: number }[];
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result: { total: number; questions: ResultQuestion[] } =
    await surveyRequest(`/surveys/examples/${encodeURIComponent(id)}/results`);
  const survey = await publicSurvey(id);
  return (
    <>
      <Link className="back-link" href="/ejemplos">
        ← Todos los ejemplos
      </Link>
      <h1>{survey.title.replace("[MUESTRA] ", "")}</h1>
      <p className="notice">
        Demostración pública con datos inventados, sin premios ni pagos reales.
      </p>
      <p>{survey.description}</p>
      <nav className="section-links" aria-label="Secciones del ejemplo">
        <a href="#preguntas">Probar preguntas</a>
        <a href="#resultados">Ver resultados ↓</a>
      </nav>
      <section className="card">
        <h2>Proceso completado</h2>
        <ol>
          <li>Definir el objetivo y preparar cinco preguntas.</li>
          <li>Revisar el formulario en vista previa.</li>
          <li>Publicar con cuenta obligatoria y cupo de cinco respuestas.</li>
          <li>
            Registrar cinco participaciones simuladas; cierre automático por
            cupo.
          </li>
          <li>
            Comprobar distribuciones, promedios y, cuando corresponde, NPS.
          </li>
          {survey.reward && (
            <li>
              {survey.reward.kind === "DRAW"
                ? "Seleccionar dos ganadores de una sola vez y registrar entrega y recepción simuladas."
                : "Registrar cinco pagos simulados y su confirmación de recepción."}
            </li>
          )}
        </ol>
      </section>
      <CopyExample id={id} />
      <h2 id="preguntas">Prueba las preguntas sin guardar respuestas</h2>
      <SurveyPreview survey={survey} />
      {survey.reward && <RewardSummary reward={survey.reward} />}
      <ExportPanel endpoint={`/api/examples/${id}/export`} sample />
      <h2 id="resultados">Resultados simulados · {result.total} respuestas</h2>
      <p>
        Las selecciones múltiples pueden sumar más de 100 %. Este conjunto
        pequeño es ilustrativo y no representa una población real.
      </p>
      {result.questions.map((q) => (
        <section className="card reward-card" key={q.id}>
          <h3>{q.title}</h3>
          <p>
            {q.answered} respondidas · {q.skipped} omitidas
            {q.average !== null ? ` · Promedio: ${q.average}` : ""}
            {q.nps !== null ? ` · NPS: ${q.nps}` : ""}
          </p>
          <ResultStatistics
            statistics={q.statistics}
            options={q.options}
            answered={q.answered}
          />
          {q.options.map((o) => (
            <p key={o.label}>
              {o.label}: {o.count} ({o.percentage} %){" "}
              <meter
                aria-label={o.label}
                min={0}
                max={100}
                value={o.percentage}
              />
            </p>
          ))}
          {q.texts.length > 0 && (
            <ul>
              {q.texts.map((text, i) => (
                <li key={i}>{text}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p>
        En una encuesta propia, el creador y los miembros autorizados pueden
        descargar resúmenes CSV, Excel y PDF desde Resultados.
      </p>
    </>
  );
}

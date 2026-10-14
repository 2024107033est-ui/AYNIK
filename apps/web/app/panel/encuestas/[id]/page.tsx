import Link from "next/link";
import { ownedSurvey } from "../../../../lib/surveys";
import { statusLabels } from "../../../../lib/survey-types";
import { SurveyActions } from "../../../../components/survey-actions";
import { SurveyPreview } from "../../../../components/survey-preview";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const survey = await ownedSurvey((await params).id);
  return (
    <>
      <Link className="back-link" href="/panel">
        ← Mi espacio
      </Link>
      <section className="survey-heading">
        <span className={`badge status-${survey.status.toLowerCase()}`}>
          {statusLabels[survey.status]}
        </span>
        <h1>{survey.title}</h1>
        {survey.description && (
          <p className="survey-description">{survey.description}</p>
        )}
        <div className="actions">
          <Link
            className="button secondary"
            href={`/panel/encuestas/${survey.id}/resultados`}
          >
            Ver resultados
          </Link>
          {survey.status === "DRAFT" && (
            <Link
              className="button secondary"
              href={`/panel/encuestas/${survey.id}/editar`}
            >
              Editar borrador
            </Link>
          )}
          {survey.status !== "DRAFT" && (
            <Link className="button secondary" href={`/encuestas/${survey.id}`}>
              Ver enlace público
            </Link>
          )}
        </div>
        <SurveyActions survey={survey} />
        {survey.status === "DRAFT" && !survey.questions.length && (
          <p className="field-help">
            Añade al menos una pregunta para poder publicar.
          </p>
        )}
      </section>
      <div className="section-heading">
        <h2>Vista de tu encuesta</h2>
        <span>{survey.questions.length} preguntas</span>
      </div>
      <SurveyPreview survey={survey} />
      <p className="notice">
        Comparte el enlace público para recibir respuestas de otras cuentas.
        Solo tú puedes consultar los resultados.
      </p>
    </>
  );
}

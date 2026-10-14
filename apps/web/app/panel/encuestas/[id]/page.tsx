import Link from "next/link";
import { DuplicateSurvey } from "../../../../components/duplicate-survey";
import { SurveySharing } from "../../../../components/team-controls";
import { surveyRequest } from "../../../../lib/surveys";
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
  const { teams } = survey.access?.canManage
    ? await surveyRequest("/teams", true)
    : { teams: [] };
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
          {survey.status === "DRAFT" && survey.access?.canEdit && (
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
        {survey.access?.canManage && <SurveyActions survey={survey} />}
        {survey.status === "DRAFT" && !survey.questions.length && (
          <p className="field-help">
            Añade al menos una pregunta para poder publicar.
          </p>
        )}
      </section>
      {survey.access?.canManage && (
        <SurveySharing
          id={survey.id}
          version={survey.version}
          teamId={survey.teamId}
          teams={teams}
        />
      )}
      <div className="section-heading">
        <h2>Vista de tu encuesta</h2>
        <span>{survey.questions.length} preguntas</span>
      </div>
      <SurveyPreview survey={survey} />
      {survey.access?.canManage && (
        <DuplicateSurvey id={survey.id} version={survey.version} />
      )}
      <p className="notice">
        Comparte el enlace público para recibir respuestas de otras cuentas. El
        creador y el equipo asignado pueden consultar los resultados.
      </p>
    </>
  );
}

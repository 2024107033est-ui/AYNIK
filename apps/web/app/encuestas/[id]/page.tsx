import { RewardSummary } from "../../../components/rewards";
import Link from "next/link";
import { publicSurvey } from "../../../lib/surveys";
import { SurveyPreview } from "../../../components/survey-preview";
import { statusLabels } from "../../../lib/survey-types";
import { currentAccount } from "../../../lib/auth";
import { surveyRequest } from "../../../lib/surveys";
import { ResponseForm } from "../../../components/response-form";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const survey = await publicSurvey((await params).id);
  const account = await currentAccount();
  const participation = account
    ? await surveyRequest(`/surveys/${survey.id}/participation`, true)
    : null;
  return (
    <>
      <Link className="back-link" href="/encuestas">
        ← Explorar encuestas
      </Link>
      <section className="survey-heading">
        <span className={`badge status-${survey.status.toLowerCase()}`}>
          {statusLabels[survey.status]}
        </span>
        <h1>{survey.title}</h1>
        {survey.description && (
          <p className="survey-description">{survey.description}</p>
        )}
        {(survey.status === "CLOSED" ||
          survey.acceptingResponses === false) && (
          <p className="notice">
            Esta encuesta está cerrada. Puedes consultar sus preguntas.
          </p>
        )}
        {participation?.isOwner && (
          <p className="notice">
            Esta es tu encuesta. Puedes{" "}
            <Link href={`/panel/encuestas/${survey.id}/resultados`}>
              consultar sus resultados
            </Link>
            ; el creador no participa como encuestado.
          </p>
        )}
        {participation?.submitted && (
          <section className="card response-success" role="status">
            <h2>Gracias por compartir tu voz</h2>
            <p>
              Tu respuesta quedó registrada. Solo se admite una participación
              por cuenta.
            </p>
          </section>
        )}
        {!account &&
          survey.participationMode !== "PUBLIC" &&
          survey.status === "PUBLISHED" && (
            <p className="notice">
              <Link href="/ingresar">Ingresa</Link> o{" "}
              <Link href="/registrarse">crea una cuenta</Link> para responder.
              Solo se admite una participación por cuenta.
            </p>
          )}
      </section>
      {survey.reward && <RewardSummary reward={survey.reward} />}
      {survey.reward && participation?.submitted && (
        <p>
          <Link href="/panel/recompensas">Consultar mi recompensa</Link>
        </p>
      )}
      {(account || survey.participationMode === "PUBLIC") &&
      !participation?.isOwner &&
      !participation?.submitted &&
      survey.status === "PUBLISHED" &&
      survey.acceptingResponses !== false ? (
        <ResponseForm survey={survey} />
      ) : (
        <SurveyPreview survey={survey} />
      )}
    </>
  );
}

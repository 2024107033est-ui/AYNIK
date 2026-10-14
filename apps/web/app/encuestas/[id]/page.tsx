import Link from "next/link";
import { publicSurvey } from "../../../lib/surveys";
import { SurveyPreview } from "../../../components/survey-preview";
import { statusLabels } from "../../../lib/survey-types";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const survey = await publicSurvey((await params).id);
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
        <p className="notice">
          {survey.status === "CLOSED"
            ? "Esta encuesta está cerrada. Puedes consultar sus preguntas."
            : "Conoce esta encuesta de la comunidad. La recepción de respuestas estará disponible en el siguiente hito."}
        </p>
      </section>
      <SurveyPreview survey={survey} />
    </>
  );
}

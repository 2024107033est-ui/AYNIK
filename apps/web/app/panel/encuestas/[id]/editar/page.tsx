import { redirect } from "next/navigation";
import { ownedSurvey } from "../../../../../lib/surveys";
import { SurveyEditor } from "../../../../../components/survey-editor";
import { Badge } from "@aynik/ui";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const survey = await ownedSurvey((await params).id);
  if (survey.status !== "DRAFT" || !survey.access?.canEdit)
    redirect(`/panel/encuestas/${survey.id}`);
  return (
    <>
      <Badge>Borrador privado</Badge>
      <h1>Dale forma a tu idea.</h1>
      <p>Revisa el contenido antes de compartirlo con tu comunidad.</p>
      <SurveyEditor survey={survey} />
    </>
  );
}

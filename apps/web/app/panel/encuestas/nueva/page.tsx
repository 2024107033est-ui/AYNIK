import { redirect } from "next/navigation";
import { currentAccount } from "../../../../lib/auth";
import { SurveyEditor } from "../../../../components/survey-editor";
import { Badge } from "@aynik/ui";
export default async function Page() {
  if (!(await currentAccount())) redirect("/ingresar");
  return (
    <>
      <Badge>Nueva encuesta</Badge>
      <h1>Una idea. Muchas voces.</h1>
      <p>Crea un borrador privado y dale forma a tu próxima conversación.</p>
      <SurveyEditor />
    </>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "../../../../lib/auth";
import { surveyRequest } from "../../../../lib/surveys";
import {
  TeamControls,
  type TeamData,
} from "../../../../components/team-controls";
import { statusLabels, type SurveyStatus } from "../../../../lib/survey-types";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const account = await currentAccount();
  if (!account) redirect("/ingresar");
  const { team } = (await surveyRequest(
    `/teams/${encodeURIComponent((await params).id)}`,
    true,
  )) as {
    team: TeamData & {
      surveys: Array<{ id: string; title: string; status: SurveyStatus }>;
    };
  };
  return (
    <>
      <Link className="back-link" href="/panel/equipos">
        ← Mis equipos
      </Link>
      <section className="survey-heading">
        <span className="badge">Equipo AYNIK</span>
        <h1>{team.name}</h1>
        <p>
          Lectores consultan encuestas y resultados. Editores también preparan
          borradores. El creador de cada encuesta decide cuándo publicarla.
        </p>
      </section>
      <details className="card role-guide">
        <summary>Permisos del equipo</summary>
        <dl>
          <dt>
            <strong>Propietario del equipo</strong>
          </dt>
          <dd>
            Administra miembros e invitaciones y edita los borradores
            compartidos.
          </dd>
          <dt>
            <strong>Editor</strong>
          </dt>
          <dd>Edita borradores y consulta resultados y exportaciones.</dd>
          <dt>
            <strong>Lector</strong>
          </dt>
          <dd>
            Consulta las encuestas compartidas, resultados y exportaciones.
          </dd>
        </dl>
        <p>
          Solo el creador de cada encuesta puede publicarla, cerrarla,
          duplicarla o cambiar el equipo con el que se comparte. Revocar una
          invitación no elimina a los miembros que ya la aceptaron.
        </p>
      </details>
      <TeamControls team={team} userId={account.id} />
      <section>
        <h2>Encuestas compartidas</h2>
        <p>
          Comparte una encuesta desde su página de gestión, en «Colaboración».
        </p>
        {team.surveys.length ? (
          <ul className="team-list">
            {team.surveys.map((s) => (
              <li className="card" key={s.id}>
                <Link href={`/panel/encuestas/${s.id}`}>{s.title}</Link>
                <span className="badge">{statusLabels[s.status]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card">El equipo aún no tiene encuestas compartidas.</p>
        )}
        {team.surveys.length === 100 && (
          <p>
            Se muestran las 100 más recientes. Consulta el resto desde Mi
            espacio.
          </p>
        )}
      </section>
    </>
  );
}

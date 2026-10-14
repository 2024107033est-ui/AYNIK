import Link from "next/link";
import { surveyRequest } from "../../../lib/surveys";
import { TeamEntry } from "../../../components/team-controls";
export default async function Page() {
  const { teams } = (await surveyRequest("/teams", true)) as {
    teams: Array<{ id: string; name: string; isOwner: boolean }>;
  };
  return (
    <>
      <Link className="back-link" href="/panel">
        ← Mi espacio
      </Link>
      <section className="survey-heading">
        <span className="badge">Colaboración</span>
        <h1>Mis equipos</h1>
        <p>
          Construye encuestas con otras personas y consulta los resultados
          juntos.
        </p>
      </section>
      <div className="panel-grid">
        <TeamEntry />
        <TeamEntry join />
      </div>
      <section>
        <h2>Tus espacios de trabajo</h2>
        {teams.length ? (
          <ul className="team-list">
            {teams.map((t) => (
              <li className="card" key={t.id}>
                <Link href={`/panel/equipos/${t.id}`}>
                  <h3>{t.name}</h3>
                </Link>
                <span className="badge">
                  {t.isOwner ? "Propietario" : "Integrante"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card">Todavía no perteneces a ningún equipo.</p>
        )}
      </section>
    </>
  );
}

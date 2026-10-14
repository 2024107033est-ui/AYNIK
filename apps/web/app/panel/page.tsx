import {
  SurveyFilters,
  readSearch,
  readStatus,
} from "../../components/survey-filters";
import { Card, Badge } from "@aynik/ui";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentAccount } from "../../lib/auth";
import { LogoutButton } from "../../components/logout-button";
import { mySurveys } from "../../lib/surveys";
import { readPage } from "../../lib/survey-types";
import { SurveyCards } from "../../components/survey-list";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
  }>;
}) {
  const account = await currentAccount();
  if (!account) redirect("/ingresar");
  const params = await searchParams;
  const q = readSearch(params.q),
    status = readStatus(params.status);
  const data = await mySurveys(readPage(params.page), q, status);
  return (
    <>
      <section className="panel-heading">
        <div>
          <Badge>Mi espacio</Badge>
          <h1>Hola, {account.name}.</h1>
          <p>Este es tu punto de encuentro para construir con tu comunidad.</p>
        </div>
        <div className="actions">
          <Link className="button" href="/panel/encuestas/nueva">
            + Crear encuesta
          </Link>
          <Link className="button secondary" href="/panel/equipos">
            Mis equipos
          </Link>
          <LogoutButton />
        </div>
      </section>
      <div className="panel-grid">
        <Card title="Tu cuenta">
          <dl className="account-details">
            <dt>Nombre</dt>
            <dd>{account.name}</dd>
            <dt>Correo</dt>
            <dd>{account.email}</dd>
          </dl>
          <span className="badge">
            {account.emailVerifiedAt
              ? "Correo verificado"
              : "Correo por verificar"}
          </span>
          <p>
            <Link className="recovery-link" href="/panel/cuenta">
              Seguridad de mi cuenta →
            </Link>
          </p>
        </Card>
        <Card title="Construye con tu comunidad">
          <div className="empty-state">
            <span aria-hidden="true">✦</span>
            <h3>Las ideas empiezan con una pregunta</h3>
            <p>
              Crea un borrador, prepara tus preguntas y publica tu encuesta para
              compartirla con la comunidad.
            </p>
            <Link className="button secondary" href="/encuestas">
              Explorar la comunidad
            </Link>
          </div>
        </Card>
      </div>
      <section className="my-surveys">
        <div className="section-heading">
          <h2>Mis encuestas y colaboraciones</h2>
          <span>{data.total} en total</span>
        </div>
        <SurveyFilters q={q} status={status} privateList />
        {data.surveys.length ? (
          <SurveyCards data={data} q={q} status={status} privateList />
        ) : (
          <div className="card empty-state">
            <h3>
              {q || status
                ? "No hay encuestas con estos filtros"
                : data.total
                  ? "No hay encuestas en esta página"
                  : "Tu primera encuesta empieza aquí"}
            </h3>
            <p>
              {q || status
                ? "Prueba otra palabra o limpia los filtros para ver tus encuestas."
                : "Los borradores serán privados hasta que decidas publicarlos."}
            </p>
            <Link
              className="button"
              href={
                q || status || data.total ? "/panel" : "/panel/encuestas/nueva"
              }
            >
              {q || status
                ? "Ver todas mis encuestas"
                : data.total
                  ? "Volver a la primera página"
                  : "Crear mi primera encuesta"}
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

import { Card, Badge } from "@aynik/ui";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentAccount } from "../../lib/auth";
import { LogoutButton } from "../../components/logout-button";
export default async function Page() {
  const account = await currentAccount();
  if (!account) redirect("/ingresar");
  return (
    <>
      <section className="panel-heading">
        <div>
          <Badge>Mi espacio</Badge>
          <h1>Hola, {account.name}.</h1>
          <p>Este es tu punto de encuentro para construir con tu comunidad.</p>
        </div>
        <LogoutButton />
      </section>
      <div className="panel-grid">
        <Card title="Tu cuenta">
          <dl className="account-details">
            <dt>Nombre</dt>
            <dd>{account.name}</dd>
            <dt>Correo</dt>
            <dd>{account.email}</dd>
          </dl>
          <span className="badge">Sesión activa</span>
        </Card>
        <Card title="Tu próxima idea">
          <div className="empty-state">
            <span aria-hidden="true">✦</span>
            <h3>Las ideas empiezan con una pregunta</h3>
            <p>
              La creación de encuestas y los equipos serán el siguiente paso de
              AYNIK.
            </p>
            <Link className="button secondary" href="/encuestas">
              Explorar la comunidad
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}

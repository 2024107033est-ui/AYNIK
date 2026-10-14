import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "../../../lib/auth";
import { AccountSecurityForm } from "../../../components/account-security";
export default async function Page() {
  const account = await currentAccount();
  if (!account) redirect("/ingresar");
  return (
    <div className="security-layout">
      <Link className="back-link" href="/panel">
        ← Mi espacio
      </Link>
      <section className="auth-card">
        <span className="badge">Seguridad de la cuenta</span>
        <h1>Cuida tu acceso.</h1>
        <p className="account-email">{account.email}</p>
        {account.emailVerifiedAt ? (
          <p className="notice">Correo verificado.</p>
        ) : (
          <>
            <p>
              Confirma que tienes acceso a este correo. El enlace es válido
              durante 24 horas.
            </p>
            <AccountSecurityForm mode="request-verification" />
          </>
        )}
        <hr />
        <h2>Contraseña</h2>
        <p>
          Solicita un enlace para elegir una nueva contraseña. Al cambiarla se
          cerrarán todas las sesiones anteriores.
        </p>
        <Link className="button secondary" href="/recuperar-contrasena">
          Cambiar mi contraseña
        </Link>
      </section>
    </div>
  );
}

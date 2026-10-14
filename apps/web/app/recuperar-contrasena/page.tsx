import Link from "next/link";
import { AccountSecurityForm } from "../../components/account-security";
export default function Page() {
  return (
    <div className="security-layout">
      <Link className="back-link" href="/ingresar">
        ← Ingresar
      </Link>
      <section className="auth-card">
        <span className="badge">Tu cuenta AYNIK</span>
        <h1>Recupera tu espacio.</h1>
        <p>
          Te enviaremos un enlace para elegir una nueva contraseña si el correo
          pertenece a una cuenta.
        </p>
        <AccountSecurityForm mode="request-reset" />
      </section>
    </div>
  );
}

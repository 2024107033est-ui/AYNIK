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
        <h1>Un nuevo comienzo.</h1>
        <p>Elige una contraseña que puedas recordar y que solo tú conozcas.</p>
        <AccountSecurityForm mode="reset" />
      </section>
    </div>
  );
}

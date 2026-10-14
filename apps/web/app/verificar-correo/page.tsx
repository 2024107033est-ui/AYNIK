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
        <h1>Confirma tu correo.</h1>
        <p>Un paso más para cuidar tu cuenta y tu comunidad.</p>
        <AccountSecurityForm mode="verify" />
      </section>
    </div>
  );
}

import { redirect } from "next/navigation";
import { AuthForm } from "../../components/auth-form";
import { currentAccount } from "../../lib/auth";
export default async function Page() {
  if (await currentAccount()) redirect("/panel");
  return (
    <div className="auth-layout">
      <section className="auth-intro">
        <span className="badge">Volvamos a construir juntos</span>
        <h1>
          Tu comunidad.
          <br />
          <span>Tu espacio.</span>
        </h1>
        <p>Ingresa para empezar a dar forma a las ideas que importan.</p>
        <div className="auth-art" aria-hidden="true">
          <span>A</span>
          <div className="art-circle one" />
          <div className="art-circle two" />
          <div className="art-circle three" />
        </div>
      </section>
      <section className="auth-card">
        <h2>Bienvenido de nuevo</h2>
        <p>Ingresa con tu correo y contraseña.</p>
        <AuthForm mode="login" />
      </section>
    </div>
  );
}

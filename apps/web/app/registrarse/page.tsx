import { redirect } from "next/navigation";
import { AuthForm } from "../../components/auth-form";
import { currentAccount } from "../../lib/auth";
export default async function Page() {
  if (await currentAccount()) redirect("/panel");
  return (
    <div className="auth-layout">
      <section className="auth-intro">
        <span className="badge">Cada voz cuenta</span>
        <h1>
          Las buenas ideas
          <br />
          <span>empiezan contigo.</span>
        </h1>
        <p>
          Crea tu cuenta y da el primer paso hacia una comunidad que escucha y
          decide en equipo.
        </p>
        <div className="auth-art" aria-hidden="true">
          <span>A</span>
          <div className="art-circle one" />
          <div className="art-circle two" />
          <div className="art-circle three" />
        </div>
      </section>
      <section className="auth-card">
        <h2>Únete a AYNIK</h2>
        <p>Un espacio para tu voz y tus ideas.</p>
        <AuthForm mode="register" />
      </section>
    </div>
  );
}

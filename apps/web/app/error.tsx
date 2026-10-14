"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="auth-card">
      <h1>No pudimos conectar</h1>
      <p>
        AYNIK no pudo completar la solicitud. Tu sesión no se ha cerrado.
        Intenta nuevamente en unos momentos.
      </p>
      <button className="button" onClick={reset}>
        Volver a intentar
      </button>
    </section>
  );
}

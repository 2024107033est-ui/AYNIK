import Link from "next/link";
export default function NotFound() {
  return (
    <section className="card empty-state">
      <h1>Este espacio no está disponible</h1>
      <p>
        El enlace puede haber cambiado o este espacio requiere permisos de
        acceso.
      </p>
      <Link className="button" href="/encuestas">
        Explorar encuestas
      </Link>
    </section>
  );
}

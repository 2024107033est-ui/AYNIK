import Link from "next/link";
export default function NotFound() {
  return (
    <section className="card empty-state">
      <h1>Este espacio no está disponible</h1>
      <p>
        La encuesta puede ser privada o el enlace no corresponde a una encuesta
        disponible.
      </p>
      <Link className="button" href="/encuestas">
        Explorar encuestas
      </Link>
    </section>
  );
}

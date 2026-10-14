import Link from "next/link";
import { Badge, Card } from "@aynik/ui";
export default function Home() {
  return (
    <>
      <div className="hero">
        <Badge>Tu voz crea comunidad</Badge>
        <h1>
          Preguntar es el primer paso.
          <br />
          <span>Construir juntos, el siguiente.</span>
        </h1>
        <p>
          Un espacio para escuchar ideas, compartir encuestas y transformar las
          respuestas en decisiones colectivas.
        </p>
        <div className="actions">
          <Link className="button" href="/encuestas">
            Explorar encuestas →
          </Link>
          <Link className="button secondary" href="/registrarse">
            Crear mi cuenta
          </Link>
        </div>
      </div>
      <div className="grid">
        <Card title="Escucha con intención">
          <p>Encuestas claras para entender lo que de verdad importa.</p>
        </Card>
        <Card title="Conecta perspectivas">
          <p>Una comunidad que aporta desde su propia experiencia.</p>
        </Card>
        <Card title="Decide en equipo">
          <p>Respuestas que abren el camino a mejores decisiones.</p>
        </Card>
      </div>
      <section className="notice">
        <h2>Estamos construyendo AYNIK</h2>
        <p>
          Ya puedes crear tu cuenta, preparar preguntas y publicar encuestas. La
          recepción de respuestas y la colaboración serán los próximos pasos.
        </p>
      </section>
    </>
  );
}

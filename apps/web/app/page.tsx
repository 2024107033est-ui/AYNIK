import Link from "next/link";
import { Badge } from "@aynik/ui";
export default function Home() {
  return (
    <>
      <section className="home-hero">
        <div className="home-hero-copy">
          <Badge>Tu voz crea comunidad</Badge>
          <h1>
            Las buenas ideas
            <br />
            empiezan <span>escuchando.</span>
          </h1>
          <p>
            Pregunta, reúne perspectivas y convierte las respuestas en
            decisiones que puedan construir juntos.
          </p>
          <div className="actions">
            <Link className="button" href="/encuestas">
              Explorar encuestas <span aria-hidden="true">↗</span>
            </Link>
            <Link className="button secondary" href="/panel/encuestas/nueva">
              Crear una encuesta
            </Link>
          </div>
          <p className="hero-note">
            Tu comunidad. Tus preguntas. Nuevas posibilidades.
          </p>
        </div>
        <div
          className="hero-art"
          aria-label="Ejemplo ilustrativo de una encuesta colaborativa"
        >
          <div className="art-orbit orbit-a" />
          <div className="art-orbit orbit-b" />
          <div className="sample-poll">
            <div className="sample-top">
              <span className="sample-mark" aria-hidden="true">
                A
              </span>
              <span>Una idea para compartir</span>
              <span className="sample-dot" aria-hidden="true" />
            </div>
            <span className="sample-label">ASÍ EMPIEZA UNA CONVERSACIÓN</span>
            <h2>
              ¿Qué construimos
              <br />
              juntos?
            </h2>
            <div className="sample-answer">
              <span aria-hidden="true">○</span> Más espacios para aprender
            </div>
            <div className="sample-answer selected">
              <span aria-hidden="true">●</span> Nuevas formas de conectar{" "}
              <span aria-hidden="true">✓</span>
            </div>
            <div className="sample-answer">
              <span aria-hidden="true">○</span> Una comunidad que participa
            </div>
            <div className="sample-bottom">
              <span className="sample-avatars" aria-hidden="true">
                <i>A</i>
                <i>B</i>
                <i>C</i>
              </span>
              <span>Cada perspectiva cuenta</span>
            </div>
          </div>
          <span className="art-caption">Un ejemplo de lo que puedes crear</span>
        </div>
      </section>
      <section className="home-process" aria-labelledby="process-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">DE UNA PREGUNTA A UNA DECISIÓN</span>
            <h2 id="process-title">Haz espacio para todas las voces.</h2>
          </div>
        </div>
        <div className="process-grid">
          {[
            {
              n: "01",
              title: "Dale forma a tu pregunta",
              text: "Prepara tu encuesta a tu ritmo, con preguntas de texto o selección. Tu borrador queda privado hasta que lo publiques.",
            },
            {
              n: "02",
              title: "Invita a construir",
              text: "Comparte la encuesta con tu comunidad y prepara las preguntas con tu equipo. Tú decides quién puede editar.",
            },
            {
              n: "03",
              title: "Encuentra lo que importa",
              text: "Reúne respuestas, consulta resultados y lleva un resumen a tu próxima conversación.",
            },
          ].map((step) => (
            <article className="process-card" key={step.n}>
              <span className="step-number">{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="community-banner">
        <div>
          <span className="eyebrow">MEJORES PREGUNTAS, EN EQUIPO</span>
          <h2>
            Tu próxima idea
            <br />
            puede empezar aquí.
          </h2>
          <p>
            Crea tu espacio, invita a otras personas y dale voz a lo que les
            importa.
          </p>
        </div>
        <Link className="button" href="/panel/equipos">
          Construir con mi equipo <span aria-hidden="true">→</span>
        </Link>
      </section>
    </>
  );
}

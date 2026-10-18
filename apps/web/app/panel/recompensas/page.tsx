import { readPage } from "../../../lib/survey-types";
import Link from "next/link";
import { surveyRequest } from "../../../lib/surveys";
import { RewardTracking } from "../../../components/rewards";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const data = await surveyRequest(
    `/rewards?page=${readPage((await searchParams).page)}`,
    true,
  );
  return (
    <>
      <Link href="/panel" className="back-link">
        ← Mi espacio
      </Link>
      <h1>Mis recompensas</h1>
      <p>
        Inscripciones, entregas y reclamaciones. Solo tú y el creador pueden
        consultar el historial de cada compromiso. Los resultados de la encuesta
        no muestran esta información.
      </p>
      <p className="notice">
        AYNIK registra entregas manuales y reclamaciones. No custodia dinero ni
        cuenta todavía con arbitraje o recordatorios por correo. La falta de
        confirmación no equivale a una entrega completada.
      </p>
      <RewardTracking entries={data.entries} />
      <nav aria-label="Páginas de recompensas">
        {data.page > 1 && (
          <Link href={`/panel/recompensas?page=${data.page - 1}`}>
            Anterior
          </Link>
        )}{" "}
        · Página {data.page} de {data.pages} ·{" "}
        {data.page < data.pages && (
          <Link href={`/panel/recompensas?page=${data.page + 1}`}>
            Siguiente
          </Link>
        )}
      </nav>
    </>
  );
}

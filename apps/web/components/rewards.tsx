"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Survey } from "../lib/survey-types";

export interface Reward {
  id: string;
  kind: "DRAW" | "FIXED";
  title: string;
  terms: string;
  slots: number;
  amountMinor: number | null;
  currency: string;
  drawAt: string | null;
  deliveryAt: string;
  drawnAt: string | null;
}
const date = (value: string) =>
  new Date(value).toLocaleString("es-PE", { timeZone: "America/Lima" });
const localDate = (value?: string | null) =>
  value
    ? new Date(
        new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000,
      )
        .toISOString()
        .slice(0, 16)
    : "";
export function RewardSummary({ reward }: { reward: Reward }) {
  return (
    <section className="card reward-card">
      <span className="badge">
        {reward.kind === "DRAW"
          ? "Participa en un sorteo"
          : "Pago ofrecido por el creador"}
      </span>
      <h2>{reward.title}</h2>
      <p>
        {reward.kind === "FIXED"
          ? `${reward.currency} ${((reward.amountMinor ?? 0) / 100).toFixed(2)} por participación inscrita · ${reward.slots} cupos`
          : `${reward.slots} premios; participar no garantiza ganar.`}
      </p>
      <p className="survey-description">{reward.terms}</p>
      {reward.drawAt && <p>Sorteo desde: {date(reward.drawAt)} (Lima)</p>}
      <p>
        <strong>Entrega máxima: {date(reward.deliveryAt)} (Lima)</strong>
      </p>
      <p className="field-help">
        El creador entrega el incentivo directamente. AYNIK registra el
        compromiso; no custodia ni garantiza fondos. La inscripción es
        voluntaria y requiere correo verificado. Las respuestas negativas no
        invalidan la participación.
      </p>
    </section>
  );
}
export function RewardSettings({ survey }: { survey: Survey }) {
  const router = useRouter();
  const [kind, setKind] = useState(survey.reward?.kind ?? "DRAW");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(path: string, data: object) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/rewards/surveys/${survey.id}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "No se pudo guardar.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos conectar.");
    } finally {
      setBusy(false);
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    void send("", {
      version: survey.version,
      kind,
      title: f.get("title"),
      terms: f.get("terms"),
      slots: Number(f.get("slots")),
      amountMinor:
        kind === "FIXED" ? Math.round(Number(f.get("amount")) * 100) : null,
      currency: f.get("currency") ?? "PEN",
      drawAt:
        kind === "DRAW"
          ? new Date(String(f.get("drawAt"))).toISOString()
          : null,
      deliveryAt: new Date(String(f.get("deliveryAt"))).toISOString(),
    });
  }
  return (
    <section className="card reward-card">
      <h2>Incentivos y compromiso de entrega</h2>
      {survey.reward && <RewardSummary reward={survey.reward} />}
      {survey.status === "DRAFT" ? (
        <details>
          <summary>
            {survey.reward ? "Editar condiciones" : "Añadir incentivo opcional"}
          </summary>
          <p>
            Primero guarda la encuesta con cuenta obligatoria, máximo de 10000
            respuestas, fecha de cierre y, para pagos, límite de respuestas. Las
            condiciones se bloquean al publicar. No incluyas cuentas bancarias
            ni datos personales.
          </p>
          <form className="survey-editor" onSubmit={save}>
            <fieldset disabled={busy}>
              <label>
                Modalidad
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as "DRAW" | "FIXED")}
                >
                  <option value="DRAW">Sorteo</option>
                  <option value="FIXED">Pago fijo manual</option>
                </select>
              </label>
              <label>
                Premio o recompensa
                <input
                  name="title"
                  required
                  minLength={3}
                  maxLength={200}
                  defaultValue={survey.reward?.title}
                />
              </label>
              <label>
                Condiciones y forma de entrega
                <textarea
                  name="terms"
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={4}
                  defaultValue={survey.reward?.terms}
                />
              </label>
              <label>
                {kind === "DRAW"
                  ? "Número de premios iguales"
                  : "Pagos disponibles"}
                <input
                  name="slots"
                  type="number"
                  min={1}
                  max={10000}
                  required
                  defaultValue={survey.reward?.slots ?? 5}
                />
              </label>
              {kind === "FIXED" && (
                <>
                  <label>
                    Moneda
                    <select
                      name="currency"
                      defaultValue={survey.reward?.currency ?? "PEN"}
                    >
                      <option>PEN</option>
                      <option>USD</option>
                      <option>EUR</option>
                    </select>
                  </label>
                  <label>
                    Importe por participante
                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      max="1000000"
                      step="0.01"
                      required
                      defaultValue={(survey.reward?.amountMinor ?? 100) / 100}
                    />
                  </label>
                </>
              )}
              {kind === "DRAW" && (
                <label>
                  Fecha prevista del sorteo
                  <input
                    name="drawAt"
                    type="datetime-local"
                    required
                    defaultValue={localDate(survey.reward?.drawAt)}
                  />
                </label>
              )}
              <label>
                Fecha límite de entrega
                <input
                  name="deliveryAt"
                  type="datetime-local"
                  required
                  defaultValue={localDate(survey.reward?.deliveryAt)}
                />
              </label>
              <p className="field-help">
                Introduce fechas en la zona horaria de este dispositivo.
              </p>
              <button className="button" type="submit">
                Guardar compromiso
              </button>
            </fieldset>
          </form>
          {survey.reward && (
            <button
              disabled={busy}
              className="button secondary"
              onClick={() => void send("/remove", { version: survey.version })}
            >
              Quitar incentivo del borrador
            </button>
          )}
        </details>
      ) : (
        <>
          {!survey.reward && <p>Esta encuesta no ofrece incentivos.</p>}
          {survey.reward?.kind === "DRAW" && !survey.reward.drawnAt && (
            <>
              <p>
                Ejecuta el sorteo desde la fecha comprometida. La selección se
                registra una sola vez, entre las inscripciones válidas.
              </p>
              <button
                className="button"
                disabled={busy || new Date(survey.reward.drawAt!) > new Date()}
                onClick={() => void send("/draw", {})}
              >
                Realizar sorteo
              </button>
            </>
          )}
        </>
      )}
      <p>
        <Link href="/panel/recompensas">
          Seguimiento de recompensas y reclamaciones
        </Link>
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  );
}
export interface RewardEntryView {
  id: string;
  state: string;
  overdue: boolean;
  isOwner: boolean;
  isParticipant: boolean;
  campaign: Reward & { survey: { id: string; title: string } };
  events: { id: string; action: string; note: string; createdAt: string }[];
}
const labels: Record<string, string> = {
  WAITING: "Inscrito al sorteo",
  SELECTED: "Pendiente de entrega",
  NOT_SELECTED: "No seleccionado",
  DELIVERED: "Entrega declarada · Pendiente de confirmación del participante",
  CONFIRMED: "Recepción confirmada",
  DISPUTED: "Reclamación abierta",
};
export function RewardTracking({ entries }: { entries: RewardEntryView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function act(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/rewards/entries/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: f.get("action"), note: f.get("note") }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.message);
      setMessage("Movimiento registrado.");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se pudo registrar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {message && <p role="status">{message}</p>}
      {!entries.length && (
        <p>No tienes inscripciones ni entregas pendientes.</p>
      )}
      {entries.map((e) => (
        <section className="card reward-card" key={e.id}>
          <h2>{e.campaign.title}</h2>
          <p>
            <Link
              href={
                e.isOwner
                  ? `/panel/encuestas/${e.campaign.survey.id}`
                  : `/encuestas/${e.campaign.survey.id}`
              }
            >
              {e.campaign.survey.title}
            </Link>
          </p>
          <p>
            {e.isOwner ? "Como creador" : "Como participante"} · Registro{" "}
            {e.id.slice(0, 8)}
          </p>
          <strong>
            {labels[e.state]}
            {e.overdue ? " · Plazo vencido" : ""}
          </strong>
          <p>Entrega máxima: {date(e.campaign.deliveryAt)} (Lima)</p>
          <details>
            <summary>Historial privado</summary>
            {e.events.map((v) => (
              <p key={v.id}>
                {date(v.createdAt)} · {v.note}
              </p>
            ))}
          </details>
          {["SELECTED", "DELIVERED", "DISPUTED"].includes(e.state) && (
            <form
              className="survey-editor"
              onSubmit={(event) => void act(event, e.id)}
            >
              <fieldset disabled={busy}>
                <label>
                  Acción
                  <select name="action">
                    {e.isOwner ? (
                      <option value="DELIVER">
                        Registrar entrega o respuesta a la reclamación
                      </option>
                    ) : (
                      <>
                        <option value="CONFIRM">
                          Confirmar que recibí la recompensa
                        </option>
                        {e.state !== "DISPUTED" && (
                          <option value="DISPUTE">
                            No recibí lo acordado / reclamar
                          </option>
                        )}
                      </>
                    )}
                  </select>
                </label>
                <label>
                  Referencia o comentario privado
                  <textarea
                    name="note"
                    required
                    minLength={3}
                    maxLength={500}
                    placeholder="Referencia de entrega o explicación. No incluyas contraseñas ni datos bancarios."
                  />
                </label>
                <button
                  className="button"
                  disabled={e.isOwner && e.state === "DELIVERED"}
                >
                  Registrar
                </button>
              </fieldset>
            </form>
          )}
        </section>
      ))}
    </>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
async function send(path: string, method: string, body: object) {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message ?? "No se pudo completar la operación.");
  return data;
}
export function TeamEntry({ join = false }: { join?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await send(
        join ? "/api/teams/join" : "/api/teams",
        "POST",
        join ? { code: value.trim() } : { name: value.trim() },
      );
      router.push(`/panel/equipos/${data.team.id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos conectar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card team-form" onSubmit={submit}>
      <h2>{join ? "Unirme con un código" : "Crear un equipo"}</h2>
      <label>
        {join ? "Código de invitación" : "Nombre del equipo"}
        <input
          required
          minLength={join ? 64 : 3}
          maxLength={join ? 64 : 80}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      {join && (
        <p className="field-help">
          Al unirte podrás consultar las encuestas y resultados que el equipo
          comparta contigo.
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? "Un momento…" : join ? "Aceptar y unirme" : "Crear equipo"}
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}
export interface TeamData {
  id: string;
  name: string;
  isOwner: boolean;
  owner: { id: string; name: string };
  members: Array<{
    role: "VIEWER" | "EDITOR";
    user: { id: string; name: string };
  }>;
}
export function TeamControls({
  team,
  userId,
}: {
  team: TeamData;
  userId: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState("VIEWER");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  async function act(
    path: string,
    method: string,
    body: object = {},
    leave = false,
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await send(`/api/teams/${team.id}/${path}`, method, body);
      if (path === "invite") {
        setCode(data.code ?? "");
        setNotice(
          data.code
            ? "Código válido durante 7 días. El anterior ya no funciona."
            : "Invitación revocada.",
        );
      } else {
        setCode("");
        setNotice("Integrantes actualizados.");
      }
      setConfirm(null);
      if (leave) router.push("/panel/equipos");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos conectar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="team-controls">
      <section className="card">
        <h2>Integrantes</h2>
        <p>{team.owner.name} · Propietario</p>
        <ul className="team-members">
          {team.members.map((m) => (
            <li key={m.user.id}>
              <span>
                {m.user.name} · {m.role === "EDITOR" ? "Editor" : "Lector"}
              </span>
              {team.isOwner && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() =>
                    act(`members/${m.user.id}`, "PUT", {
                      role: m.role === "EDITOR" ? "VIEWER" : "EDITOR",
                    })
                  }
                >
                  {m.role === "EDITOR"
                    ? "Cambiar a lector"
                    : "Cambiar a editor"}
                </button>
              )}
              {(team.isOwner || m.user.id === userId) && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setConfirm(m.user.id)}
                >
                  {m.user.id === userId ? "Salir del equipo" : "Retirar"}
                </button>
              )}
            </li>
          ))}
        </ul>
        {confirm && (
          <div className="confirmation">
            <p>
              Esta persona perderá el acceso a las encuestas del equipo que no
              sean suyas. Se invalidará también el código de invitación actual.
            </p>
            <div className="actions">
              <button
                className="button"
                disabled={busy}
                onClick={() =>
                  act(`members/${confirm}`, "DELETE", {}, confirm === userId)
                }
              >
                Confirmar salida
              </button>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirm(null)}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
      {team.isOwner && (
        <section className="card team-form">
          <h2>Invitar al equipo</h2>
          <p>
            Comparte el código solo con quienes quieras incorporar. Cualquier
            cuenta que lo tenga podrá unirse con el rol indicado.
          </p>
          <label>
            Rol de la invitación
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={busy}
            >
              <option value="VIEWER">
                Lector: consultar encuestas y resultados
              </option>
              <option value="EDITOR">Editor: también editar borradores</option>
            </select>
          </label>
          <div className="actions">
            <button
              className="button"
              disabled={busy}
              onClick={() => act("invite", "POST", { role })}
            >
              Generar nuevo código
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => act("invite", "DELETE")}
            >
              Revocar código
            </button>
          </div>
          {code && (
            <label>
              Copia este código. Solo se muestra ahora.
              <textarea
                readOnly
                value={code}
                rows={3}
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
        </section>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}
export function SurveySharing({
  id,
  version,
  teamId,
  teams,
}: {
  id: string;
  version: number;
  teamId?: string | null;
  teams: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [target, setTarget] = useState(teamId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await send(`/api/surveys/${id}/team`, "POST", {
        teamId: target || null,
        version,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos conectar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card team-form" onSubmit={save}>
      <h2>Colaboración</h2>
      <p>
        El equipo podrá consultar esta encuesta y sus resultados, incluidos los
        textos recibidos. Los editores también podrán modificar el borrador. Tú
        conservas el control de publicación y cierre.
      </p>
      <label>
        Compartir con
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          disabled={busy}
        >
          <option value="">Solo yo</option>
          {teamId && !teams.some((t) => t.id === teamId) && (
            <option value={teamId}>
              Equipo asignado (ya no eres integrante)
            </option>
          )}
          {teams
            .filter((t) => !teamId || t.id === teamId)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>
      </label>
      <button
        className="button secondary"
        disabled={busy || target === (teamId ?? "")}
      >
        {busy ? "Guardando…" : "Guardar acceso"}
      </button>
      {teamId && (
        <p className="field-help">
          Para cambiar de equipo, guarda primero «Solo yo».
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}

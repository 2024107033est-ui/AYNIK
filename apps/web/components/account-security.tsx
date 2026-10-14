"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
export function AccountSecurityForm({
  mode,
}: {
  mode: "request-reset" | "reset" | "verify" | "request-verification";
}) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const link = mode === "reset" || mode === "verify";
  useEffect(() => {
    if (link) {
      const value =
        new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      if (/^[a-f0-9]{64}$/.test(value)) setToken(value);
      window.history.replaceState(null, "", window.location.pathname);
    }
    setLoaded(true);
  }, [link]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (mode === "reset" && password !== form.get("confirm")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body =
        mode === "request-reset"
          ? { email: String(form.get("email") ?? "").trim() }
          : mode === "reset"
            ? { token, password }
            : mode === "verify"
              ? { token }
              : {};
      const response = await fetch(`/api/account/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "No pudimos completar la solicitud.");
        return;
      }
      setMessage(data.message);
      setToken("");
      router.refresh();
    } catch {
      setError(
        "No pudimos confirmar la operación. Vuelve a abrir el enlace o solicita uno nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (message)
    return (
      <div className="response-success" role="status">
        <p>{message}</p>
        <Link
          className="button secondary"
          href={
            mode === "verify" || mode === "request-verification"
              ? "/panel/cuenta"
              : "/ingresar"
          }
        >
          {mode === "verify" || mode === "request-verification"
            ? "Volver a mi cuenta"
            : "Volver a ingresar"}
        </Link>
      </div>
    );
  if (link && loaded && !token)
    return (
      <div className="notice">
        <p>
          Abre el enlace completo del correo. Si ya lo utilizaste o caducó,
          solicita uno nuevo.
        </p>
        <Link
          href={mode === "reset" ? "/recuperar-contrasena" : "/panel/cuenta"}
        >
          Solicitar otro enlace
        </Link>
      </div>
    );
  return (
    <form className="auth-form" onSubmit={submit} aria-busy={busy}>
      {mode === "request-reset" && (
        <label>
          Correo electrónico
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            disabled={busy}
          />
        </label>
      )}
      {mode === "reset" && (
        <>
          <label>
            Nueva contraseña
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              disabled={busy}
            />
          </label>
          <p className="field-help">
            Entre 12 y 128 caracteres. Se cerrarán las sesiones anteriores.
          </p>
          <label>
            Repite la nueva contraseña
            <input
              type="password"
              name="confirm"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              disabled={busy}
            />
          </label>
        </>
      )}
      {mode === "verify" && (
        <p>
          Confirma que este correo te pertenece para completar la verificación
          de tu cuenta.
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button" disabled={busy || (link && !token)}>
        {busy
          ? "Un momento…"
          : mode === "request-reset"
            ? "Enviar enlace de recuperación"
            : mode === "reset"
              ? "Guardar nueva contraseña"
              : mode === "verify"
                ? "Confirmar mi correo"
                : "Enviar enlace de verificación"}
      </button>
    </form>
  );
}

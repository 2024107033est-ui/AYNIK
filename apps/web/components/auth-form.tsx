"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AuthForm({ mode }: { mode: "register" | "login" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const register = mode === "register";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    if (register && password !== form.get("confirmPassword")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          register ? { name, email, password } : { email, password },
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "No pudimos completar la solicitud.");
        return;
      }
      router.replace("/panel");
      router.refresh();
    } catch {
      setError("No pudimos conectar. Revisa tu conexión e intenta nuevamente.");
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="auth-form" onSubmit={submit} aria-busy={pending}>
      {register && (
        <label htmlFor="name">
          Tu nombre
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
            placeholder="¿Cómo te llamas?"
            disabled={pending}
          />
        </label>
      )}
      <label htmlFor="email">
        Correo electrónico
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="tu@correo.com"
          disabled={pending}
        />
      </label>
      <label htmlFor="password">
        Contraseña
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          required
          minLength={register ? 12 : 1}
          maxLength={128}
          aria-describedby={register ? "password-help" : undefined}
          disabled={pending}
        />
      </label>
      {register && (
        <>
          <p id="password-help" className="field-help">
            Usa entre 12 y 128 caracteres. Puedes usar una frase fácil de
            recordar.
          </p>
          <label htmlFor="confirmPassword">
            Repite tu contraseña
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              disabled={pending}
            />
          </label>
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" type="submit" disabled={pending}>
        {pending
          ? "Un momento…"
          : register
            ? "Crear mi cuenta"
            : "Ingresar a mi espacio"}
      </button>
      {!register && (
        <Link className="recovery-link" href="/recuperar-contrasena">
          Olvidé mi contraseña
        </Link>
      )}
      <p className="form-switch">
        {register ? "¿Ya tienes una cuenta?" : "¿Es tu primera vez?"}{" "}
        <Link href={register ? "/ingresar" : "/registrarse"}>
          {register ? "Ingresar" : "Crear una cuenta"}
        </Link>
      </p>
    </form>
  );
}

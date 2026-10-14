"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        const data = await response.json();
        setError(data.message);
        return;
      }
      router.replace("/ingresar");
      router.refresh();
    } catch {
      setError("No pudimos cerrar tu sesión. Intenta nuevamente.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <button className="button secondary" onClick={logout} disabled={pending}>
        {pending ? "Cerrando…" : "Cerrar sesión"}
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}

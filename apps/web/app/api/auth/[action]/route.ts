import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiFetch } from "../../../../lib/auth";
import {
  isSameOrigin,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "../../../../lib/auth-policy";

const responseHeaders = { "Cache-Control": "no-store" };
function failure(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: responseHeaders });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  if (!isSameOrigin(request)) return failure("Solicitud no permitida.", 403);
  const { action } = await context.params;
  if (!["register", "login", "logout"].includes(action))
    return failure("Ruta no encontrada.", 404);
  const jar = await cookies();
  try {
    if (action === "logout") {
      const token = jar.get(SESSION_COOKIE)?.value;
      if (token) {
        const upstream = await apiFetch("/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        // Do not claim a session was revoked if the backend is unavailable.
        if (!upstream.ok && upstream.status !== 401)
          return failure(
            "No pudimos cerrar tu sesión. Intenta nuevamente.",
            503,
          );
      }
      const response = NextResponse.json(
        { ok: true },
        { headers: responseHeaders },
      );
      response.cookies.set(SESSION_COOKIE, "", {
        ...sessionCookieOptions(new Date(0).toISOString(), cookieSecure()),
        maxAge: 0,
      });
      return response;
    }

    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return failure("Formato no permitido.", 415);
    const raw = await request.text();
    if (raw.length > 4096)
      return failure("El formulario es demasiado grande.", 413);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return failure("Revisa el formulario.", 400);
    }
    const upstream = await apiFetch(`/auth/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!upstream.ok) {
      if (upstream.status === 429)
        return failure(
          "Demasiados intentos. Espera un minuto y vuelve a intentar.",
          429,
        );
      if (upstream.status >= 500)
        return failure(
          "No pudimos conectar. Intenta nuevamente en unos momentos.",
          503,
        );
      const problem = await upstream.json();
      return failure(
        typeof problem.message === "string"
          ? problem.message
          : "Revisa el formulario.",
        upstream.status,
      );
    }
    const data = await upstream.json();
    // The browser receives the public account only, never the bearer token.
    const response = NextResponse.json(
      { user: data.user },
      { status: action === "register" ? 201 : 200, headers: responseHeaders },
    );
    response.cookies.set(
      SESSION_COOKIE,
      data.token,
      sessionCookieOptions(data.expiresAt, cookieSecure()),
    );
    return response;
  } catch {
    return failure("No pudimos conectar con AYNIK. Intenta nuevamente.", 503);
  }
}

function cookieSecure() {
  return process.env.SESSION_COOKIE_SECURE !== "false";
}

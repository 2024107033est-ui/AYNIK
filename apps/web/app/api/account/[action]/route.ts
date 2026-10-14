import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiFetch } from "../../../../lib/auth";
import {
  isSameOrigin,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "../../../../lib/auth-policy";
const fail = (message: string, status: number) =>
  NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  if (!isSameOrigin(request)) return fail("Solicitud no permitida.", 403);
  const { action } = await context.params;
  if (
    !["request-reset", "request-verification", "reset", "verify"].includes(
      action,
    )
  )
    return fail("Ruta no encontrada.", 404);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (action === "request-verification" && !token)
    return fail("Ingresa para continuar.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Formato no permitido.", 415);
  try {
    const raw = await request.text();
    if (raw.length > 4096) return fail("Formulario demasiado grande.", 413);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail("Revisa el formulario.", 400);
    }
    const upstream = await apiFetch(`/account/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && action === "request-verification"
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
      body: JSON.stringify(body),
    });
    if (upstream.status >= 500)
      return fail(
        "No pudimos completar la solicitud. Intenta nuevamente más tarde.",
        503,
      );
    if (upstream.status === 429)
      return fail(
        "Demasiados intentos. Espera un minuto antes de intentar nuevamente.",
        429,
      );
    const response = NextResponse.json(await upstream.json(), {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
    if (upstream.ok && action === "reset")
      response.cookies.set(SESSION_COOKIE, "", {
        ...sessionCookieOptions(
          new Date(0).toISOString(),
          process.env.SESSION_COOKIE_SECURE !== "false",
        ),
        maxAge: 0,
      });
    return response;
  } catch {
    return fail(
      "No pudimos confirmar la operación. Revisa tu correo o vuelve a intentar.",
      503,
    );
  }
}

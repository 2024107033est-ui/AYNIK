import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiFetch } from "../../../../lib/auth";
import { isSameOrigin, SESSION_COOKIE } from "../../../../lib/auth-policy";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function failure(message: string, status: number) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
async function forward(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  if (!isSameOrigin(request)) return failure("Solicitud no permitida.", 403);
  const parts = (await context.params).path ?? [];
  const valid =
    request.method === "PUT"
      ? parts.length === 1 && uuid.test(parts[0])
      : parts.length === 0 ||
        (parts.length === 2 &&
          uuid.test(parts[0]) &&
          [
            "publish",
            "close",
            "responses",
            "team",
            "duplicate",
            "example-copy",
          ].includes(parts[1]));
  if (!valid) return failure("Ruta no encontrada.", 404);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const guest = !token && parts.length === 2 && parts[1] === "responses";
  if (!token && !guest) return failure("Ingresa para continuar.", 401);
  const cookieName = `aynik-guest-${parts[0]}`;
  const priorGuest = (await cookies()).get(cookieName)?.value;
  const guestToken =
    priorGuest && /^[a-f0-9]{64}$/.test(priorGuest)
      ? priorGuest
      : randomBytes(32).toString("hex");
  if (guest)
    (await cookies()).set(cookieName, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.SESSION_COOKIE_SECURE !== "false",
      path: `/api/surveys/${parts[0]}`,
      maxAge: 31536000,
    });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return failure("Formato no permitido.", 415);
  try {
    const raw = await request.text();
    if (raw.length > 65536)
      return failure("La encuesta es demasiado grande.", 413);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return failure("Revisa los datos de la encuesta.", 400);
    }
    const response = await apiFetch(
      `/surveys${guest ? "/public" : ""}${parts.length ? "/" + parts.join("/") : ""}`,
      {
        method: request.method,
        headers: {
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : { "x-guest-token": guestToken }),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (response.status >= 500)
      return failure(
        "No pudimos confirmar la operación. Revisa el estado antes de volver a intentar.",
        503,
      );
    if (response.status === 429)
      return failure(
        "Demasiadas solicitudes. Espera un minuto e intenta nuevamente.",
        429,
      );
    const data = await response.json();
    return NextResponse.json(data, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return failure(
      "No pudimos confirmar la operación. Revisa el estado antes de volver a intentar.",
      503,
    );
  }
}
export const POST = forward;
export const PUT = forward;

export async function GET(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const parts = (await context.params).path ?? [];
  if (parts.length !== 2 || !uuid.test(parts[0]) || parts[1] !== "export")
    return failure("Ruta no encontrada.", 404);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return failure("Ingresa para continuar.", 401);
  const format = new URL(request.url).searchParams.get("format") ?? "csv";
  if (!["csv", "xlsx", "pdf"].includes(format))
    return failure("Formato no disponible.", 400);
  const mime: Record<string, string> = {
    csv: "text/csv; charset=utf-8",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    pdf: "application/pdf",
  };
  try {
    const upstream = await apiFetch(`/surveys/${parts[0]}/results.${format}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!upstream.ok)
      return failure(
        "No se pudo descargar el resumen.",
        upstream.status >= 500 ? 503 : upstream.status,
      );
    return new Response(await upstream.arrayBuffer(), {
      headers: {
        "Content-Type": mime[format],
        "Content-Disposition": `attachment; filename="aynik-${parts[0]}.${format}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return failure("No pudimos conectar. Intenta nuevamente.", 503);
  }
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiFetch } from "../../../../lib/auth";
import { isSameOrigin, SESSION_COOKIE } from "../../../../lib/auth-policy";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail = (message: string, status: number) =>
  NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
async function forward(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  if (!isSameOrigin(request)) return fail("Solicitud no permitida.", 403);
  const p = (await context.params).path ?? [];
  const invite = p.length === 2 && uuid.test(p[0]) && p[1] === "invite";
  const member =
    p.length === 3 && uuid.test(p[0]) && p[1] === "members" && uuid.test(p[2]);
  const valid =
    request.method === "POST"
      ? p.length === 0 || (p.length === 1 && p[0] === "join") || invite
      : request.method === "PUT"
        ? member
        : member || invite;
  if (!valid) return fail("Ruta no encontrada.", 404);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return fail("Ingresa para continuar.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Formato no permitido.", 415);
  try {
    const raw = await request.text();
    if (raw.length > 2048) return fail("Solicitud demasiado grande.", 413);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail("Revisa los datos.", 400);
    }
    const response = await apiFetch(
      `/teams${p.length ? "/" + p.join("/") : ""}`,
      {
        method: request.method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (response.status >= 500)
      return fail(
        "No pudimos confirmar la operación. Recarga y revisa el estado.",
        503,
      );
    return NextResponse.json(await response.json(), {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail(
      "No pudimos confirmar la operación. Recarga y revisa el estado.",
      503,
    );
  }
}
export const POST = forward;
export const PUT = forward;
export const DELETE = forward;

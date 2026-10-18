import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiFetch } from "../../../../lib/auth";
import { isSameOrigin, SESSION_COOKIE } from "../../../../lib/auth-policy";
export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const fail = (message: string, status: number) =>
    NextResponse.json(
      { message },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (!isSameOrigin(request)) return fail("Solicitud no permitida.", 403);
  const path = (await context.params).path.join("/");
  if (
    !/^(surveys\/[a-f0-9-]{36}(\/(draw|remove))?|entries\/[a-f0-9-]{36})$/i.test(
      path,
    )
  )
    return fail("Ruta no encontrada.", 404);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return fail("Ingresa para continuar.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Formato no permitido.", 415);
  try {
    const body = await request.text();
    if (body.length > 10000) return fail("Solicitud demasiado grande.", 413);
    try {
      JSON.parse(body);
    } catch {
      return fail("Datos no válidos.", 400);
    }
    const response = await apiFetch(`/rewards/${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body,
    });
    if (response.status >= 500)
      return fail(
        "No pudimos confirmar la operación. Revisa el estado antes de repetirla.",
        503,
      );
    return NextResponse.json(await response.json(), {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail(
      "No pudimos conectar. Actualiza para comprobar el estado.",
      503,
    );
  }
}

import { apiFetch } from "../../../../../lib/auth";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const format = new URL(request.url).searchParams.get("format");
  if (
    !/^[a-f0-9-]{36}$/i.test(id) ||
    !format ||
    !["csv", "xlsx", "pdf"].includes(format)
  )
    return new Response("Solicitud no válida", { status: 400 });
  try {
    const r = await apiFetch(`/surveys/examples/${id}/export?format=${format}`);
    if (!r.ok)
      return new Response("Muestra no disponible", {
        status: r.status >= 500 ? 503 : r.status,
      });
    return new Response(await r.arrayBuffer(), {
      headers: {
        "Content-Type":
          r.headers.get("content-type") ?? "application/octet-stream",
        "Content-Disposition": `attachment; filename="aynik-muestra.${format}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No pudimos conectar", { status: 503 });
  }
}

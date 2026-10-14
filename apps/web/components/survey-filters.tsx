import Link from "next/link";
export function SurveyFilters({
  q = "",
  status = "",
  privateList = false,
}: {
  q?: string;
  status?: string;
  privateList?: boolean;
}) {
  const path = privateList ? "/panel" : "/encuestas";
  return (
    <form
      action={path}
      method="get"
      className="survey-filters"
      role="search"
      aria-label="Buscar encuestas"
    >
      <label>
        Buscar encuestas
        <input
          type="search"
          name="q"
          maxLength={100}
          defaultValue={q}
          placeholder="Tema, título o palabra clave"
        />
      </label>
      {privateList && (
        <label>
          Estado
          <select name="status" defaultValue={status}>
            <option value="">Todos los estados</option>
            <option value="DRAFT">Borradores</option>
            <option value="PUBLISHED">Publicadas</option>
            <option value="CLOSED">Cerradas</option>
          </select>
        </label>
      )}
      <button className="button" type="submit">
        Buscar
      </button>
      {(q || status) && (
        <Link className="button secondary" href={path}>
          Limpiar filtros
        </Link>
      )}
    </form>
  );
}
export function readSearch(value: string | string[] | undefined) {
  return typeof value === "string"
    ? value.trim().replaceAll("\u0000", "").slice(0, 100)
    : "";
}
export function readStatus(value: string | string[] | undefined) {
  return typeof value === "string" &&
    ["DRAFT", "PUBLISHED", "CLOSED"].includes(value)
    ? value
    : "";
}

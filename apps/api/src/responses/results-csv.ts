export function csvCell(value: string | number) {
  const text = String(value);
  const safe =
    typeof value === "number" && Number.isFinite(value)
      ? text
      : /^[\s\u0000-\u001f]*[=+@-]/.test(text)
        ? "'" + text
        : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function summaryCsv(data: {
  total: number;
  questions: Array<{
    title: string;
    type: string;
    answered: number;
    skipped: number;
    statistics?: {
      count: number;
      mean: number | null;
      median: number | null;
      min: number | null;
      max: number | null;
      standardDeviation: number | null;
    } | null;
    options: Array<{ label: string; count: number; percentage: number }>;
  }>;
}) {
  const rows: Array<Array<string | number>> = [
    [
      "Pregunta",
      "Tipo",
      "Opción",
      "Respuestas a la pregunta",
      "Omisiones",
      "Selecciones",
      "Porcentaje",
      "Participaciones totales",
      "N válido",
      "Media",
      "Mediana",
      "Mínimo",
      "Máximo",
      "Desviación estándar muestral (n-1)",
    ],
  ];
  for (const q of data.questions) {
    const statistics = q.statistics
      ? [
          q.statistics.count,
          q.statistics.mean ?? "",
          q.statistics.median ?? "",
          q.statistics.min ?? "",
          q.statistics.max ?? "",
          q.statistics.standardDeviation ?? "",
        ]
      : ["", "", "", "", "", ""];
    if (!q.options.length)
      rows.push([
        q.title,
        q.type,
        "Resumen sin textos",
        q.answered,
        q.skipped,
        "",
        "",
        data.total,
        ...statistics,
      ]);
    else
      for (const o of q.options)
        rows.push([
          q.title,
          q.type,
          o.label,
          q.answered,
          q.skipped,
          o.count,
          o.percentage,
          data.total,
          ...statistics,
        ]);
  }
  return (
    "\uFEFF" +
    rows.map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}

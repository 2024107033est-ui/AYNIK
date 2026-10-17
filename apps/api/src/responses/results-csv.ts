export function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function summaryCsv(data: {
  total: number;
  questions: Array<{
    title: string;
    type: string;
    answered: number;
    skipped: number;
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
    ],
  ];
  for (const q of data.questions) {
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
        ]);
  }
  return (
    "\uFEFF" +
    rows.map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}

export interface NumericSummary {
  count: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  standardDeviation: number | null;
}
const format = (value: number) =>
  new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 }).format(value);
export function interpretResult(
  answered: number,
  options: { label: string; count: number }[],
  statistics?: NumericSummary | null,
): string[] {
  if (!answered)
    return ["Todavía no hay respuestas para interpretar esta pregunta."];
  const lines = [
    `La pregunta recibió ${answered} ${answered === 1 ? "respuesta" : "respuestas"}.`,
  ];
  if (options.length) {
    const maximum = Math.max(...options.map((option) => option.count));
    const leaders = options.filter(
      (option) => option.count === maximum && maximum > 0,
    );
    if (leaders.length === 1)
      lines.push(
        `La opción más elegida fue «${leaders[0].label}»: ${maximum} respuestas (${format((maximum / answered) * 100)} % de quienes respondieron).`,
      );
    else if (leaders.length)
      lines.push(
        `Hay un empate entre ${leaders.map((option) => `«${option.label}»`).join(", ")}: cada opción reúne ${maximum} respuestas (${format((maximum / answered) * 100)} %).`,
      );
    if (options.reduce((sum, option) => sum + option.count, 0) > answered)
      lines.push(
        "El total de selecciones supera el de respuestas porque una persona puede elegir varias opciones; no es un error de la tabla.",
      );
  }
  if (
    statistics?.count &&
    statistics.mean !== null &&
    statistics.median !== null &&
    statistics.min !== null &&
    statistics.max !== null
  ) {
    lines.push(
      `En ${statistics.count} valores numéricos válidos, la media es ${format(statistics.mean)} y la mediana es ${format(statistics.median)}. El mínimo es ${format(statistics.min)} y el máximo ${format(statistics.max)}.`,
    );
    if (statistics.count === 1)
      lines.push(
        "Una sola observación no permite calcular la desviación estándar muestral.",
      );
    else if (statistics.standardDeviation === 0)
      lines.push("Todos los valores numéricos recibidos son iguales.");
  }
  return lines;
}

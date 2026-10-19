import { interpretResult } from "../lib/result-interpretation";
export interface DescriptiveStatistics {
  count: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  standardDeviation: number | null;
}
const number = (value: number | null) =>
  value === null
    ? "—"
    : new Intl.NumberFormat("es-PE", { maximumFractionDigits: 4 }).format(
        value,
      );
export function ResultStatistics({
  statistics,
  options,
  answered,
}: {
  statistics?: DescriptiveStatistics | null;
  options: { label: string; count: number; percentage: number }[];
  answered: number;
}) {
  return (
    <div className="statistics-panel">
      {(statistics || options.length > 0) && (
        <aside
          className="result-reading"
          aria-label="Lectura de los resultados"
        >
          <h3>Lectura de los resultados</h3>
          <ul>
            {interpretResult(answered, options, statistics).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="field-help">
            Lectura automática descriptiva. Contrástala con el objetivo, la
            forma de seleccionar participantes y las omisiones. No demuestra
            causas ni diferencias estadísticamente significativas.
          </p>
        </aside>
      )}
      {statistics && (
        <section aria-label="Estadística descriptiva">
          <h3>Estadística descriptiva</h3>
          <dl className="statistics-grid">
            {[
              ["Respuestas válidas", statistics.count],
              ["Media", statistics.mean],
              ["Mediana", statistics.median],
              ["Mínimo", statistics.min],
              ["Máximo", statistics.max],
              ["Desviación estándar muestral", statistics.standardDeviation],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt>{label}</dt>
                <dd>{number(value as number | null)}</dd>
              </div>
            ))}
          </dl>
          <p className="field-help">
            Calculado sobre todas las respuestas numéricas de la pregunta, no
            solo esta página. La desviación estándar muestral usa n − 1 y
            requiere al menos dos respuestas. Los valores se muestran con hasta
            cuatro decimales. En escalas, los cálculos describen sus códigos
            numéricos.
          </p>
        </section>
      )}
      {options.length > 0 && (
        <details className="frequency-details">
          <summary>Tabla de frecuencias</summary>
          <div
            className="table-scroll"
            role="region"
            aria-label="Tabla de frecuencias"
            tabIndex={0}
          >
            <table>
              <caption>
                Base: {answered} personas que respondieron esta pregunta
              </caption>
              <thead>
                <tr>
                  <th scope="col">Respuesta</th>
                  <th scope="col">Frecuencia</th>
                  <th scope="col">Porcentaje</th>
                </tr>
              </thead>
              <tbody>
                {options.map((option) => (
                  <tr key={option.label}>
                    <th scope="row">{option.label}</th>
                    <td>{option.count}</td>
                    <td>
                      {answered
                        ? number((option.count / answered) * 100) + " %"
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="field-help">
            Porcentajes sobre respuestas a esta pregunta; las selecciones
            múltiples pueden sumar más de 100 %. Sin respuestas, el porcentaje
            no está definido.
          </p>
        </details>
      )}
      {(statistics || options.length > 0) && (
        <p className="field-help">
          Estos resultados describen las participaciones recibidas. No implican
          representatividad ni significación estadística.
        </p>
      )}
    </div>
  );
}

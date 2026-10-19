import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import type { ResponseService } from "./response.service";
type Results = Awaited<ReturnType<ResponseService["results"]>>;
export async function summaryExcel(data: Results) {
  const book = new ExcelJS.Workbook();
  book.creator = "AYNIK";
  const overview = book.addWorksheet("Resumen");
  overview.addRows([
    ["Encuesta", data.survey.title],
    ["Participaciones", data.total],
    ["Contenido", "Resumen agregado sin textos ni identidades"],
    ["Generado", new Date().toISOString()],
  ]);
  overview.getColumn(1).width = 24;
  overview.getColumn(2).width = 70;
  const sheet = book.addWorksheet("Preguntas");
  sheet.addRow([
    "Pregunta",
    "Tipo",
    "Respondidas",
    "Omitidas",
    "Opción",
    "Selecciones",
    "Porcentaje",
    "Promedio",
    "NPS",
  ]);
  for (const q of data.questions)
    for (const option of q.options.length ? q.options : [null])
      sheet.addRow([
        q.title,
        q.type,
        q.answered,
        q.skipped,
        option?.label ?? "Sin opciones",
        option?.count ?? null,
        option?.percentage ?? null,
        q.average,
        q.nps,
      ]);
  sheet.columns.forEach((c, i) => {
    c.width = i === 0 ? 55 : i === 1 ? 22 : 16;
  });
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF334155" },
  };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: "A1", to: "I1" };
  sheet.eachRow((row) => {
    row.alignment = { vertical: "top", wrapText: true };
  });
  const statistics = book.addWorksheet("Estadística descriptiva");
  statistics.addRow([
    "Pregunta",
    "N válido",
    "Media",
    "Mediana",
    "Mínimo",
    "Máximo",
    "Desviación estándar muestral (n-1)",
  ]);
  for (const q of data.questions)
    if (q.statistics) {
      const n = q.statistics;
      statistics.addRow([
        q.title,
        n.count,
        n.mean,
        n.median,
        n.min,
        n.max,
        n.standardDeviation,
      ]);
    }
  statistics.getRow(1).font = { bold: true };
  statistics.columns.forEach((column, i) => {
    column.width = i === 0 ? 55 : 22;
    column.alignment = { wrapText: true };
  });
  statistics.views = [{ state: "frozen", ySplit: 1 }];
  statistics.autoFilter = { from: "A1", to: "G1" };
  statistics.getColumn(2).numFmt = "0";
  for (let i = 3; i <= 7; i++) statistics.getColumn(i).numFmt = "0.####";
  overview.addRow([
    "Método",
    "Estadística descriptiva sobre todas las respuestas válidas. Desviación muestral: n-1 (mínimo 2). No implica representatividad ni significación estadística.",
  ]);
  return Buffer.from(await book.xlsx.writeBuffer());
}
export function summaryPdf(data: Results): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      bufferPages: true,
      info: { Title: "Resultados de encuesta", Author: "AYNIK" },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const room = (height: number) => {
      if (doc.y + height > doc.page.height - 60) doc.addPage();
    };
    doc.fontSize(10).fillColor("#475569").text("AYNIK / INFORME DE RESULTADOS");
    doc.moveDown();
    doc.fontSize(22).fillColor("#0f172a").text(data.survey.title);
    doc.moveDown();
    doc
      .fontSize(11)
      .text(`${data.total} participaciones registradas`)
      .text(`Generado: ${new Date().toISOString()}`)
      .text("Resumen agregado. No incluye textos ni identidades.");
    for (const [index, q] of data.questions.entries()) {
      room(
        Math.min(
          690,
          120 +
            q.options.reduce(
              (height, option) =>
                height + doc.heightOfString(option.label, { width: 490 }) + 30,
              0,
            ),
        ),
      );
      doc.moveDown(1.5);
      doc
        .fontSize(14)
        .fillColor("#0f172a")
        .text(`${index + 1}. ${q.title}`);
      doc
        .fontSize(10)
        .fillColor("#475569")
        .text(`${q.answered} respuestas / ${q.skipped} omisiones`);
      if (q.average !== null)
        doc.text(
          `Promedio: ${q.average}${q.type === "NPS" ? " / 10" : " / 5"}`,
        );
      if (q.statistics) {
        const n = q.statistics;
        const format = (value: number | null) =>
          value === null
            ? "No disponible"
            : new Intl.NumberFormat("es-PE", {
                maximumFractionDigits: 4,
              }).format(value);
        room(85);
        doc.text(
          `N válido: ${n.count} / Media: ${format(n.mean)} / Mediana: ${format(n.median)}`,
        );
        doc.text(`Mínimo: ${format(n.min)} / Máximo: ${format(n.max)}`);
        doc.text(
          `Desviación estándar muestral (n-1): ${format(n.standardDeviation)}`,
        );
        doc
          .fontSize(9)
          .text(
            "Describe las respuestas recibidas; no implica representatividad. La desviación requiere al menos dos respuestas.",
          )
          .fontSize(10);
      }
      if (q.nps !== null)
        doc.text(
          `NPS: ${q.nps} (promotores menos detractores, escala -100 a 100)`,
        );
      for (const option of q.options) {
        room(75);
        doc.moveDown(0.5);
        doc.text(`${option.label}: ${option.count} (${option.percentage}%)`);
        const y = doc.y + 3;
        doc.rect(48, y, 490, 6).fill("#e2e8f0");
        if (option.percentage)
          doc.rect(48, y, (490 * option.percentage) / 100, 6).fill("#0d9488");
        doc.fillColor("#475569");
        doc.y = y + 12;
      }
      if (q.options.length) {
        room(35);
        doc
          .fontSize(9)
          .text(
            "Porcentajes sobre quienes respondieron la pregunta. La selección múltiple puede superar el 100%.",
          );
      } else {
        doc.text(
          "Las respuestas individuales se consultan en la aplicación con autorización.",
        );
      }
    }
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc
        .fontSize(9)
        .fillColor("#64748b")
        .text(
          `AYNIK · Resultados privados · Página ${i + 1} de ${range.count}`,
          48,
          doc.page.height - 32,
          { lineBreak: false },
        );
    }
    doc.end();
  });
}

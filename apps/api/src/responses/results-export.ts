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

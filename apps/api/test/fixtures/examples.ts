import { surveySchema } from "../../src/surveys/survey.schema";
const scale = ["1", "2", "3", "4", "5"];
export const examples = [
  {
    key: "universidad",
    title: "Universidad · Hábitos de estudio",
    objective:
      "Explorar recursos y satisfacción con el aprendizaje. Estudiantes ficticios, sin inferencias sobre una población real.",
    questions: [
      {
        title: "¿Qué recurso utilizas principalmente?",
        type: "SINGLE_CHOICE",
        options: ["Biblioteca", "Videos", "Apuntes"],
      },
      {
        title: "¿Qué apoyos utilizas?",
        type: "MULTIPLE_CHOICE",
        options: ["Tutoría", "Grupo de estudio", "Plataforma virtual"],
        maxSelections: 2,
      },
      { title: "¿Cuántas horas estudias por semana?", type: "NUMBER" },
      {
        title: "¿Qué satisfacción tienes con los recursos?",
        type: "SATISFACTION",
        options: scale,
      },
      { title: "¿Qué mejorarías?", type: "TEXT", required: false },
    ],
    rows: [
      ["Biblioteca", ["Tutoría"], "8", "4", "Más horarios"],
      [
        "Videos",
        ["Grupo de estudio", "Plataforma virtual"],
        "6",
        "3",
        "Más ejercicios",
      ],
      ["Apuntes", ["Tutoría", "Plataforma virtual"], "10", "5", ""],
      ["Biblioteca", ["Grupo de estudio"], "12", "4", "Más libros"],
      ["Videos", ["Plataforma virtual"], "5", "4", "Mejor conexión"],
    ],
    average: 4,
    scaleIndex: 3,
    incentive: null,
  },
  {
    key: "instituto",
    title: "Instituto · Evaluación de un taller",
    objective:
      "Evaluar claridad y materiales de un taller ficticio. Incluye un sorteo simulado de dos cuadernos, sin premios reales.",
    questions: [
      {
        title: "¿A qué turno asististe?",
        type: "SINGLE_CHOICE",
        options: ["Mañana", "Tarde"],
      },
      {
        title: "¿Cómo valoras la claridad del taller?",
        type: "RATING",
        options: scale,
      },
      {
        title: "¿Qué materiales te resultaron útiles?",
        type: "MULTIPLE_CHOICE",
        options: ["Guía", "Video", "Práctica"],
        minSelections: 1,
        maxSelections: 2,
      },
      { title: "¿En qué fecha asististe?", type: "DATE" },
      { title: "Propón un próximo tema", type: "SHORT_TEXT", required: false },
    ],
    rows: [
      ["Mañana", "5", ["Guía", "Práctica"], "2026-10-01", "Comunicación"],
      ["Tarde", "4", ["Video"], "2026-10-02", "Liderazgo"],
      ["Mañana", "4", ["Práctica"], "2026-10-01", ""],
      ["Tarde", "3", ["Guía"], "2026-10-02", "Diseño"],
      ["Mañana", "4", ["Video", "Práctica"], "2026-10-01", "Tecnología"],
    ],
    average: 4,
    scaleIndex: 1,
    incentive: "DRAW",
  },
  {
    key: "restaurante",
    title: "Restaurante · Experiencia de atención",
    objective:
      "Identificar mejoras en un restaurante ficticio, con satisfacción y recomendación. Sin incentivo.",
    questions: [
      {
        title: "¿Cómo realizaste tu pedido?",
        type: "SINGLE_CHOICE",
        options: ["En local", "Para llevar"],
      },
      {
        title: "¿Qué satisfacción tienes con la atención?",
        type: "SATISFACTION",
        options: scale,
      },
      {
        title: "¿Qué tan probable es que nos recomiendes?",
        type: "NPS",
        options: Array.from({ length: 11 }, (_, i) => String(i)),
      },
      { title: "¿Cuántos minutos esperaste?", type: "NUMBER" },
      { title: "¿Qué deberíamos mejorar?", type: "TEXT", required: false },
    ],
    rows: [
      ["En local", "5", "10", "10", ""],
      ["Para llevar", "4", "9", "15", "Empaque"],
      ["En local", "3", "8", "20", "Rapidez"],
      ["En local", "2", "6", "30", "Atención"],
      ["Para llevar", "5", "9", "8", "Más opciones"],
    ],
    average: 3.8,
    scaleIndex: 1,
    incentive: null,
  },
  {
    key: "tienda",
    title: "Tienda · Experiencia de compra",
    objective:
      "Conocer canales y dificultades de compra ficticios. Simula un pago manual de PEN 2 por participación inscrita; no ofrece dinero real.",
    questions: [
      {
        title: "¿Dónde compraste?",
        type: "SINGLE_CHOICE",
        options: ["Tienda física", "Página web"],
      },
      {
        title: "¿Qué aspectos influyeron en tu compra?",
        type: "MULTIPLE_CHOICE",
        options: ["Precio", "Calidad", "Entrega"],
        maxSelections: 2,
      },
      { title: "¿Cómo valoras la compra?", type: "RATING", options: scale },
      { title: "¿Cuál fue el importe de tu compra?", type: "NUMBER" },
      {
        title: "¿Qué producto te gustaría encontrar?",
        type: "SHORT_TEXT",
        required: false,
      },
    ],
    rows: [
      ["Página web", ["Precio", "Entrega"], "5", "40", "Libretas"],
      ["Tienda física", ["Calidad"], "4", "25", "Lápices"],
      ["Página web", ["Precio"], "4", "60", ""],
      ["Tienda física", ["Calidad", "Precio"], "3", "35", "Mochilas"],
      ["Página web", ["Entrega"], "4", "50", "Agendas"],
    ],
    average: 4,
    scaleIndex: 2,
    incentive: "FIXED",
  },
  {
    key: "servicios",
    title: "Empresa de servicios · Soporte al cliente",
    objective:
      "Revisar resolución y recomendación en un servicio ficticio. No mide desempeño de empleados reales.",
    questions: [
      {
        title: "¿Por qué canal contactaste?",
        type: "SINGLE_CHOICE",
        options: ["Chat", "Teléfono", "Correo"],
      },
      {
        title: "¿Se resolvió tu solicitud?",
        type: "SINGLE_CHOICE",
        options: ["Sí", "Parcialmente", "No"],
      },
      {
        title: "¿Qué satisfacción tienes con la solución?",
        type: "SATISFACTION",
        options: scale,
      },
      {
        title: "¿Qué tan probable es que nos recomiendes?",
        type: "NPS",
        options: Array.from({ length: 11 }, (_, i) => String(i)),
      },
      { title: "¿Qué podemos mejorar?", type: "TEXT", required: false },
    ],
    rows: [
      ["Chat", "Sí", "5", "10", ""],
      ["Teléfono", "Sí", "4", "9", "Menos espera"],
      ["Correo", "Parcialmente", "3", "7", "Seguimiento"],
      ["Chat", "No", "2", "4", "Respuesta clara"],
      ["Correo", "Sí", "4", "8", "Rapidez"],
    ],
    average: 3.6,
    scaleIndex: 2,
    incentive: null,
  },
];
export function exampleInput(
  example: (typeof examples)[number],
  closesAt: string,
) {
  return surveySchema.parse({
    title: `[MUESTRA] ${example.title}`,
    description: `DATOS SIMULADOS. ${example.objective}`,
    participationMode: "ACCOUNT",
    maxResponses: 5,
    closesAt,
    questions: example.questions,
  });
}
export function exampleAnswers(
  questions: { id?: string; type: string }[],
  row: (string | string[])[],
) {
  return {
    answers: questions.map((q, i) => ({
      questionId: q.id!,
      text: ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(q.type)
        ? String(row[i])
        : "",
      choices: ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(q.type)
        ? []
        : Array.isArray(row[i])
          ? (row[i] as string[])
          : [String(row[i])],
    })),
  };
}

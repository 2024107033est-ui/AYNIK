import type { Question, QuestionType } from "./survey-types";

export interface QuestionTemplate {
  id: string;
  label: string;
  icon: string;
  description: string;
  example: string;
  type: QuestionType;
  options: string[];
}
export const questionTemplates: QuestionTemplate[] = [
  {
    id: "short",
    label: "Texto corto",
    icon: "Aa",
    description: "Respuestas breves de hasta 300 caracteres.",
    example: "¿Qué palabra describe tu experiencia?",
    type: "SHORT_TEXT",
    options: [],
  },
  {
    id: "number",
    label: "Número",
    icon: "#",
    description: "Cantidades y valores numéricos.",
    example: "¿Cuántas veces participaste este mes?",
    type: "NUMBER",
    options: [],
  },
  {
    id: "date",
    label: "Fecha",
    icon: "▦",
    description: "Elige un día del calendario.",
    example: "¿Qué fecha prefieres?",
    type: "DATE",
    options: [],
  },
  {
    id: "rating",
    label: "Estrellas",
    icon: "★",
    description: "Valoraciones de 1 a 5 estrellas.",
    example: "¿Cómo valorarías la atención?",
    type: "RATING",
    options: ["1", "2", "3", "4", "5"],
  },
  {
    id: "nps",
    label: "Recomendación (0–10)",
    icon: "0–10",
    description: "Mide la probabilidad de recomendar.",
    example: "¿Qué tan probable es que nos recomiendes?",
    type: "NPS",
    options: Array.from({ length: 11 }, (_, i) => String(i)),
  },
  {
    id: "satisfaction-numeric",
    label: "Satisfacción (1–5)",
    icon: "1–5",
    description: "Escala con promedio automático.",
    example: "¿Qué tan satisfecho estás con la experiencia?",
    type: "SATISFACTION",
    options: ["1", "2", "3", "4", "5"],
  },
  {
    id: "text",
    label: "Texto libre",
    icon: "Aa",
    description:
      "Para ideas, comentarios y respuestas con sus propias palabras.",
    example: "¿Qué podríamos mejorar?",
    type: "TEXT",
    options: [],
  },
  {
    id: "single",
    label: "Opción única",
    icon: "◉",
    description: "Para elegir una sola alternativa entre varias.",
    example: "¿Qué horario prefieres?",
    type: "SINGLE_CHOICE",
    options: ["Mañana", "Tarde", "Noche"],
  },
  {
    id: "multiple",
    label: "Selección múltiple",
    icon: "☑",
    description: "Para elegir varias alternativas a la vez.",
    example: "¿Qué actividades te interesan?",
    type: "MULTIPLE_CHOICE",
    options: ["Talleres", "Deportes", "Actividades culturales"],
  },
  {
    id: "satisfaction",
    label: "Escala de satisfacción",
    icon: "1–5",
    description:
      "Para evaluar una experiencia, de muy insatisfecho a muy satisfecho.",
    example: "¿Qué tan satisfecho/a estás con la experiencia?",
    type: "SINGLE_CHOICE",
    options: [
      "1 · Muy insatisfecho/a",
      "2 · Insatisfecho/a",
      "3 · Ni satisfecho/a ni insatisfecho/a",
      "4 · Satisfecho/a",
      "5 · Muy satisfecho/a",
    ],
  },
  {
    id: "agreement",
    label: "Escala de acuerdo",
    icon: "≃",
    description: "Para medir el acuerdo con una afirmación en cinco niveles.",
    example: "La información recibida fue clara.",
    type: "SINGLE_CHOICE",
    options: [
      "Totalmente en desacuerdo",
      "En desacuerdo",
      "Ni de acuerdo ni en desacuerdo",
      "De acuerdo",
      "Totalmente de acuerdo",
    ],
  },
  {
    id: "frequency",
    label: "Frecuencia",
    icon: "↻",
    description: "Para saber con qué frecuencia ocurre algo.",
    example: "¿Con qué frecuencia participas en las actividades?",
    type: "SINGLE_CHOICE",
    options: ["Nunca", "Rara vez", "A veces", "A menudo", "Siempre"],
  },
  {
    id: "yes-no",
    label: "Sí / No",
    icon: "✓",
    description: "Para una decisión o confirmación sencilla.",
    example: "¿Participarías en una próxima actividad?",
    type: "SINGLE_CHOICE",
    options: ["Sí", "No"],
  },
];
export const questionGuidance: Record<
  QuestionType,
  { description: string; example: string }
> = {
  SHORT_TEXT: {
    description: "Para una respuesta breve, hasta 300 caracteres.",
    example: "¿Qué palabra describe tu experiencia?",
  },
  NUMBER: {
    description: "Para cantidades; admite decimales.",
    example: "¿Cuántas veces participaste este mes?",
  },
  DATE: {
    description: "Para elegir una fecha del calendario.",
    example: "¿Qué fecha prefieres?",
  },
  RATING: {
    description: "Valoración de 1 a 5 estrellas.",
    example: "¿Cómo valorarías la atención?",
  },
  NPS: {
    description: "De 0 (nada probable) a 10 (muy probable).",
    example: "¿Qué tan probable es que nos recomiendes?",
  },
  SATISFACTION: {
    description: "De 1 (muy insatisfecho) a 5 (muy satisfecho).",
    example: "¿Qué tan satisfecho estás?",
  },
  TEXT: {
    description: "Recomendado para recoger ideas y explicar motivos.",
    example: "¿Qué podríamos mejorar?",
  },
  SINGLE_CHOICE: {
    description:
      "La persona elegirá solo una opción. Úsala para preferencias, escalas o sí/no.",
    example: "¿Qué horario prefieres?",
  },
  MULTIPLE_CHOICE: {
    description:
      "La persona podrá marcar varias opciones. Indica si puede elegir todas las que correspondan.",
    example: "¿Qué actividades te interesan?",
  },
};
export function matchingTemplate(question: Pick<Question, "type" | "options">) {
  return questionTemplates.find(
    (template) =>
      !["text", "single", "multiple"].includes(template.id) &&
      template.type === question.type &&
      template.options.length === question.options.length &&
      template.options.every(
        (option, index) => option === question.options[index],
      ),
  );
}

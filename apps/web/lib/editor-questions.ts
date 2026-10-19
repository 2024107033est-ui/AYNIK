import type { Question } from "./survey-types";
export interface EditorQuestion extends Question {
  key: string;
  optionText: string;
}
export const QUESTION_LIMIT = 20;
export function duplicateQuestion(
  questions: EditorQuestion[],
  key: string,
  newKey: string,
): EditorQuestion[] {
  const index = questions.findIndex((q) => q.key === key);
  if (index < 0 || questions.length >= QUESTION_LIMIT) return questions;
  const { id: _id, ...source } = questions[index];
  const copy = { ...source, key: newKey, options: [...source.options] };
  return [
    ...questions.slice(0, index + 1),
    copy,
    ...questions.slice(index + 1),
  ];
}
export function moveQuestion(
  questions: EditorQuestion[],
  key: string,
  direction: -1 | 1,
): EditorQuestion[] {
  const index = questions.findIndex((q) => q.key === key);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= questions.length) return questions;
  const next = [...questions];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
export const surveyObjectives = {
  general: {
    label: "Todos los tipos",
    hint: "Elige el formato que mejor se ajuste a cada pregunta.",
    templates: [] as string[],
  },
  academic: {
    label: "Aprendizaje e investigación",
    hint: "Combina escalas de acuerdo con preguntas abiertas para comprender las razones. Evita preguntar dos cosas a la vez.",
    templates: ["agreement", "multiple", "text"],
  },
  satisfaction: {
    label: "Satisfacción con un servicio",
    hint: "Mide la satisfacción y añade una pregunta opcional para conocer qué mejorar. Usa siempre el mismo sentido en las escalas.",
    templates: ["satisfaction-numeric", "rating", "text"],
  },
  preferences: {
    label: "Preferencias y necesidades",
    hint: "Usa opción única para una prioridad y selección múltiple para varias necesidades. Ofrece alternativas claras y diferentes.",
    templates: ["single", "multiple", "short"],
  },
  loyalty: {
    label: "Recomendación de una empresa",
    hint: "Combina la escala de recomendación de 0 a 10 con una pregunta abierta sobre el motivo de la valoración.",
    templates: ["nps", "text"],
  },
};
export type SurveyObjective = keyof typeof surveyObjectives;

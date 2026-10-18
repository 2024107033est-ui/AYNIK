export type SurveyStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type QuestionType =
  | "TEXT"
  | "SHORT_TEXT"
  | "NUMBER"
  | "DATE"
  | "RATING"
  | "NPS"
  | "SATISFACTION"
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE";
export interface Question {
  id?: string;
  title: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  position?: number;
  minSelections?: number | null;
  maxSelections?: number | null;
}
export interface Survey {
  reward?: import("../components/rewards").Reward | null;
  participationMode?: "ACCOUNT" | "PUBLIC";
  closesAt?: string | null;
  maxResponses?: number | null;
  responseCount?: number;
  acceptingResponses?: boolean;
  teamId?: string | null;
  access?: { canManage: boolean; canEdit: boolean };
  id: string;
  title: string;
  description: string | null;
  status: SurveyStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
}
export interface SurveySummary extends Omit<Survey, "questions"> {
  _count: { questions: number };
}
export interface SurveyList {
  surveys: SurveySummary[];
  total: number;
  page: number;
  pages: number;
}
export const statusLabels: Record<SurveyStatus, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Publicada",
  CLOSED: "Cerrada",
};
export const questionLabels: Record<QuestionType, string> = {
  TEXT: "Texto largo",
  SHORT_TEXT: "Texto corto",
  NUMBER: "Número",
  DATE: "Fecha",
  RATING: "Estrellas",
  NPS: "Recomendación (0–10)",
  SATISFACTION: "Satisfacción (1–5)",
  SINGLE_CHOICE: "Opción única",
  MULTIPLE_CHOICE: "Selección múltiple",
};
export function readPage(value: string | string[] | undefined): number {
  const number = Number(typeof value === "string" ? value : "1");
  return Number.isInteger(number) && number >= 1 && number <= 10000
    ? number
    : 1;
}

export const isTextQuestion = (type: QuestionType) =>
  ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(type);
export const scaleOptions = (type: QuestionType): string[] =>
  type === "NPS"
    ? Array.from({ length: 11 }, (_, i) => String(i))
    : ["RATING", "SATISFACTION"].includes(type)
      ? ["1", "2", "3", "4", "5"]
      : [];

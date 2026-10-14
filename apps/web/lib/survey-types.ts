export type SurveyStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type QuestionType = "TEXT" | "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
export interface Question {
  id?: string;
  title: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  position?: number;
}
export interface Survey {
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
  TEXT: "Respuesta de texto",
  SINGLE_CHOICE: "Opción única",
  MULTIPLE_CHOICE: "Selección múltiple",
};
export function readPage(value: string | string[] | undefined): number {
  const number = Number(typeof value === "string" ? value : "1");
  return Number.isInteger(number) && number >= 1 && number <= 10000
    ? number
    : 1;
}

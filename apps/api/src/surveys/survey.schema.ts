import { BadRequestException, PipeTransform } from "@nestjs/common";
import { z } from "zod";

export const questionSchema = z
  .strictObject({
    title: z
      .string()
      .trim()
      .min(3, "Cada pregunta necesita un título de al menos 3 caracteres.")
      .max(300)
      .refine(
        (value) => !value.includes("\u0000"),
        "El texto contiene un carácter no válido.",
      ),
    type: z.enum(["TEXT", "SINGLE_CHOICE", "MULTIPLE_CHOICE"]),
    required: z.boolean().default(true),
    options: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(120)
          .refine(
            (value) => !value.includes("\u0000"),
            "El texto contiene un carácter no válido.",
          ),
      )
      .max(10)
      .default([]),
  })
  .superRefine((question, context) => {
    if (question.type === "TEXT" && question.options.length)
      context.addIssue({
        code: "custom",
        message: "Las preguntas de texto no llevan opciones.",
      });
    if (question.type !== "TEXT" && question.options.length < 2)
      context.addIssue({
        code: "custom",
        message: "Añade al menos 2 opciones de respuesta.",
      });
    if (
      new Set(question.options.map((option) => option.toLowerCase())).size !==
      question.options.length
    )
      context.addIssue({
        code: "custom",
        message: "Las opciones de una pregunta no pueden repetirse.",
      });
  });
export const surveySchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(3, "El título debe tener al menos 3 caracteres.")
    .max(200)
    .refine(
      (value) => !value.includes("\u0000"),
      "El texto contiene un carácter no válido.",
    ),
  description: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (value) => !value.includes("\u0000"),
      "El texto contiene un carácter no válido.",
    )
    .default(""),
  questions: z.array(questionSchema).max(20).default([]),
});
export const updateSurveySchema = surveySchema.extend({
  version: z.number().int().positive(),
});
export const transitionSchema = z.strictObject({
  version: z.number().int().positive(),
});
export const pageSchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
export const publicListSchema = pageSchema.extend({
  q: z
    .string()
    .trim()
    .max(100)
    .refine((v) => !v.includes("\u0000"))
    .default(""),
});
export const privateListSchema = publicListSchema.extend({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).optional(),
});
export type SurveyInput = z.infer<typeof surveySchema>;
export type SurveyUpdate = z.infer<typeof updateSurveySchema>;

export class SurveyPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}
  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success)
      throw new BadRequestException(
        result.error.issues.map((issue) => issue.message).join(" "),
      );
    return result.data;
  }
}

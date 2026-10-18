import { z } from "zod";
export const responseSchema = z.strictObject({
  rewardConsent: z.boolean().optional(),
  answers: z
    .array(
      z.strictObject({
        questionId: z.string().uuid(),
        text: z
          .string()
          .trim()
          .max(2000)
          .refine(
            (value) => !value.includes("\u0000"),
            "La respuesta contiene un carácter no válido.",
          )
          .default(""),
        choices: z.array(z.string().max(120)).max(10).default([]),
      }),
    )
    .max(20),
});
export type ResponseInput = z.infer<typeof responseSchema>;

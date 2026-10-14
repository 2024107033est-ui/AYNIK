import { z } from "zod";
export const teamSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .refine((v) => !v.includes("\u0000")),
});
export const roleSchema = z.strictObject({
  role: z.enum(["VIEWER", "EDITOR"]),
});
export const joinSchema = z.strictObject({
  code: z.string().regex(/^[a-f0-9]{64}$/),
});
export const shareSchema = z.strictObject({
  teamId: z.uuid().nullable(),
  version: z.number().int().positive(),
});

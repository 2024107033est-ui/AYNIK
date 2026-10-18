import { z } from "zod";

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(3)
    .max(max)
    .refine((v) => !v.includes("\u0000"));
export const rewardSchema = z
  .strictObject({
    version: z.number().int().positive(),
    kind: z.enum(["FIXED", "DRAW"]),
    title: text(200),
    terms: text(2000),
    slots: z.number().int().min(1).max(10000),
    amountMinor: z
      .number()
      .int()
      .min(1)
      .max(100000000)
      .nullable()
      .default(null),
    currency: z.enum(["PEN", "USD", "EUR"]).default("PEN"),
    drawAt: z.string().datetime({ offset: true }).nullable().default(null),
    deliveryAt: z.string().datetime({ offset: true }),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "FIXED" && (!v.amountMinor || v.drawAt))
      ctx.addIssue({
        code: "custom",
        message: "El pago necesita importe y no lleva fecha de sorteo.",
      });
    if (
      v.kind === "DRAW" &&
      (!v.drawAt ||
        v.amountMinor !== null ||
        new Date(v.drawAt) >= new Date(v.deliveryAt))
    )
      ctx.addIssue({
        code: "custom",
        message:
          "El sorteo necesita una fecha anterior a la entrega y no lleva importe por participante.",
      });
  });
export type RewardInput = z.infer<typeof rewardSchema>;
export const rewardActionSchema = z.strictObject({
  action: z.enum(["DELIVER", "CONFIRM", "DISPUTE"]),
  note: text(500),
});

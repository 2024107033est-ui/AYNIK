import { BadRequestException, PipeTransform } from "@nestjs/common";
import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email("Introduce un correo válido.");
const password = z
  .string()
  .min(12, "Usa al menos 12 caracteres.")
  .max(128, "Usa como máximo 128 caracteres.");
export const registerSchema = z.strictObject({
  name: z.string().trim().min(2, "Escribe tu nombre.").max(80),
  email,
  password,
});
export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
});
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export class AuthBodyPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}
  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success)
      throw new BadRequestException(
        "Revisa tu nombre, correo y contraseña. La contraseña de registro debe tener entre 12 y 128 caracteres.",
      );
    return result.data;
  }
}
